"""情感语音离线烘焙：Edge 神经音色 × 语句情感 prosody × 呼吸停顿 → voices/{pack}/{key}.mp3
运行：python _bake_edge.py [--smoke] [--force]
断点续跑：已存在且 >800B 的文件跳过；中性回退层 = 晓晓副本。
"""
import asyncio
import json
import os
import re
import shutil
import sys
import time

from _edge_synth import synth

SMOKE = "--smoke" in sys.argv
FORCE = "--force" in sys.argv
PERSISTENT = "--persistent" in sys.argv
DEBUG = "--debug" in sys.argv

VOICES = [
    ("xiaoxiao", "zh-CN-XiaoxiaoNeural", 0, 0),
    ("xiaoyi", "zh-CN-XiaoyiNeural", 4, 0),
    ("xiaochen", "zh-CN-XiaoxuanNeural", -2, 0),
    ("xiaorui", "zh-CN-shaanxi-XiaoniNeural", 3, 0),
    ("yunxi", "zh-CN-YunxiNeural", 2, 0),
    ("yunyang", "zh-CN-YunyangNeural", -2, 0),
    ("yunjian", "zh-CN-YunjianNeural", -4, 0),
    ("yunze", "zh-CN-YunjianNeural", -14, -6),
    ("yunxia", "zh-CN-YunxiaNeural", 6, 0),
    ("xiaobei", "zh-CN-liaoning-XiaobeiNeural", 3, 0),
]
# kind -> (rate%, pitchHz, volume%)
EMOTION = {
    "greet": (-5, 1, 8), "intro": (-3, 0, 4), "trans": (-2, 1, 6), "sample": (-4, 1, 6),
    "q": (0, 0, 0), "fu": (4, -1, 2), "biz": (2, 2, 4), "back": (0, -1, 0), "resume": (0, 0, 2), "jd": (1, 0, 2),
    "reverse": (-2, 2, 6), "answer": (-3, 1, 6), "closing": (-6, 1, 8),
    "fb-hi": (5, 3, 10), "fb-mid": (0, 0, 0), "fb-low": (-7, -2, -4),
    "interrupt": (6, -2, 6), "timeout": (-8, -2, -4), "skip": (-4, -1, 0),
}


def breathe(text):
    """消费端点不支持 <break>；神经引擎自带语句换气，情感由 prosody 承担"""
    from xml.sax.saxutils import escape
    return escape(text)


def argval(name, default):
    if name in sys.argv:
        return type(default)(sys.argv[sys.argv.index(name) + 1])
    return default


# NoAudioReceived 主因是端点音色不可用（见 VOICES 实测名录）；偶发空音频/挂连接用保守节奏+硬超时防御
CONC = argval("--conc", 1)
GAP = argval("--gap", 1.0)          # 两次请求最小间隔（秒）
COOL_EVERY = argval("--cool", 60)   # 每成功 N 条主动冷却
COOL_SECS = argval("--cool-secs", 12.0)
FAIL_COOL = argval("--fail-cool", 10.0)
ATTEMPTS = argval("--attempts", 3)
BREAK_SECS = argval("--break-secs", 180.0)

_gate = {"last": 0.0, "ok": 0, "consec": 0, "breaks": 0, "ok_at_break": 0}


async def throttle():
    """全局速率闸门 + 周期性冷却，避免触发端点限流"""
    loop = asyncio.get_event_loop()
    wait = GAP - (loop.time() - _gate["last"])
    if wait > 0:
        await asyncio.sleep(wait)
    _gate["last"] = loop.time()


async def bake_one(sem, pack, src, offset, vpo, item, stats):
    dst = os.path.join("voices", pack, item["key"] + ".mp3")
    if not FORCE and os.path.exists(dst) and os.path.getsize(dst) > 800:
        stats["skip"] += 1
        if DEBUG: print("skip", pack, item["key"], flush=True)
        return
    if DEBUG: print("start", pack, item["key"], item["kind"], flush=True)
    r, p, v = EMOTION.get(item["kind"], (0, 0, 0))
    rate = f"{r + offset:+d}%"
    pitch = f"{p + vpo:+d}Hz"
    volume = f"{v:+d}%"
    async with sem:
        for attempt in range(ATTEMPTS):
            try:
                await throttle()
                buf = await synth(src, breathe(item["text"]), rate=rate, pitch=pitch, volume=volume, raw=True, retries=1)
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                with open(dst, "wb") as f:
                    f.write(buf)
                stats["ok"] += 1
                stats["bytes"] += len(buf)
                _gate["consec"] = 0
                print("ok", pack, item["key"], item["kind"], len(buf), flush=True)
                _gate["ok"] += 1
                if COOL_EVERY and _gate["ok"] % COOL_EVERY == 0:
                    print(f"cooldown {_gate['ok']} ok", flush=True)
                    await asyncio.sleep(COOL_SECS)
                return
            except Exception as e:  # noqa: BLE001
                if attempt == ATTEMPTS - 1:
                    stats["fail"].append(f"{pack}/{item['key']}: {e}")
                    print("FAIL", pack, item["key"], item["kind"], repr(e), flush=True)
                else:
                    print("retry", pack, item["key"], attempt, repr(e), flush=True)
                    _gate["consec"] += 1
                    if _gate["consec"] >= 4:
                        _gate["consec"] = 0
                        _gate["breaks"] += 1
                        print("throttle-break", _gate["breaks"], flush=True)
                        if not PERSISTENT and _gate["breaks"] >= 3 and stats["ok"] == _gate["ok_at_break"]:
                            print("ABORT throttled pack", flush=True)
                            os._exit(3)
                        _gate["ok_at_break"] = stats["ok"]
                        await asyncio.sleep(BREAK_SECS)
                    else:
                        await asyncio.sleep(FAIL_COOL + 3 * attempt)


async def main():
    corpus = json.load(open(".shots/corpus.json", encoding="utf-8"))
    limit = 0
    only = None
    for i, a in enumerate(sys.argv):
        if a == "--limit":
            limit = int(sys.argv[i + 1])
        if a == "--only":
            only = sys.argv[i + 1]
    if limit:
        corpus = corpus[:limit]
    if SMOKE:
        corpus = corpus[:3]
        voices = VOICES[:2]
    elif only:
        voices = [v for v in VOICES if v[0] == only]
    else:
        voices = VOICES
    # 开场探针：端点限流时直接让出，避免整包空转浪费配额
    if not SMOKE and not PERSISTENT:
        probe_ok = False
        for i in range(2):
            try:
                await synth(voices[0][1], "你好，我们开始今天的模拟面试。", rate="+0%", pitch="+0Hz", retries=1)
                probe_ok = True
                break
            except Exception as e:  # noqa: BLE001
                print("probe fail", i, repr(e), flush=True)
                await asyncio.sleep(120)
        if not probe_ok:
            print("PACK DEFER endpoint throttled", flush=True)
            sys.exit(3)
    sem = asyncio.Semaphore(CONC)
    stats = {"ok": 0, "skip": 0, "bytes": 0, "fail": []}
    t0 = time.time()
    tasks = [bake_one(sem, pack, src, off, vpo, it, stats) for pack, src, off, vpo in voices for it in corpus]
    done = 0
    for fut in asyncio.as_completed(tasks):
        await fut
        done += 1
        if done % 50 == 0:
            print(f"progress {done}/{len(tasks)} ok={stats['ok']} skip={stats['skip']} fail={len(stats['fail'])} {time.time()-t0:.0f}s", flush=True)
    # 中性回退层 = 晓晓副本（仅全量烘焙时）
    if not SMOKE and not only and not limit:
        n = 0
        for it in corpus:
            srcf = os.path.join("voices", "xiaoxiao", it["key"] + ".mp3")
            dstf = os.path.join("voices", it["key"] + ".mp3")
            if os.path.exists(srcf):
                shutil.copyfile(srcf, dstf)
                n += 1
        keys = {it["key"]: 1 for it in corpus}
        with open("voices/manifest.js", "w", encoding="utf-8") as f:
            f.write("window.VOICE_ASSETS=" + json.dumps(keys) + ";\n")
        print("neutral copied", n)
        # v17 根因修复：manifest 是唯一事实源，必须回写 index.html 内联清单，否则页面/探针按旧键误报口播缺失
        rc = os.system("node _sync_assets.mjs")
        if rc != 0:
            print("SYNC FAILED rc=", rc)
            sys.exit(1)
    print(f"BAKED ok={stats['ok']} skip={stats['skip']} fail={len(stats['fail'])} {stats['bytes']/1048576:.2f}MB {time.time()-t0:.0f}s")
    if stats["fail"]:
        print("FAILURES:")
        for f in stats["fail"][:40]:
            print(" ", f)
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())