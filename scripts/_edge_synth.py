"""Edge 神经音色 + 情感风格合成（mstts:express-as），输出 mp3 字节。
复用 edge_tts 的 v2 DRM 与 WSS 常量；SSML 自行构造以注入 style/styledegree。
用法：python _edge_synth.py <voice> <out.mp3> [text] [style] [degree] [rate%] [pitchHz]
"""
import asyncio
import ssl
import sys
import uuid
from datetime import datetime, timezone
from xml.sax.saxutils import escape

import aiohttp
import certifi
from edge_tts.constants import SEC_MS_GEC_VERSION, WSS_HEADERS, WSS_URL
from edge_tts.drm import DRM

_SSL = ssl.create_default_context(cafile=certifi.where())


def _ts():
    return datetime.now(timezone.utc).strftime("%a %b %d %Y %H:%M:%S GMT+0000 (Coordinated Universal Time)")


def _cid():
    return uuid.uuid4().hex


def mk_ssml(voice, text, style=None, degree=1.4, rate="+0%", pitch="+0Hz", volume=None, raw=False):
    text = text if raw else escape(text)
    vol = f' volume="{volume}"' if volume else ""
    inner = f'<prosody rate="{rate}" pitch="{pitch}"{vol}>{text}</prosody>'
    if style:
        inner = f'<mstts:express-as style="{style}" styledegree="{degree}">{inner}</mstts:express-as>'
    return (
        '<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" '
        'xmlns:mstts="http://www.w3.org/2001/mstts" xml:lang="zh-CN">'
        f'<voice name="{voice}">{inner}</voice></speak>'
    )


async def synth(voice, text, style=None, degree=1.4, rate="+0%", pitch="+0Hz", retries=3, volume=None, raw=False):
    last = None
    for attempt in range(retries):
        try:
            # 硬超时：端点偶发挂住连接不发 turn.end，90s 封顶后按失败重试，避免整炉卡死
            return await asyncio.wait_for(_synth_once(voice, text, style, degree, rate, pitch, volume, raw), timeout=90)
        except Exception as e:  # noqa: BLE001
            last = e
            msg = str(e)
            if "403" in msg:
                DRM.adj_clock_skew_seconds(0)
            await asyncio.sleep(1.2 * (attempt + 1))
    raise last


async def _synth_once(voice, text, style, degree, rate, pitch, volume=None, raw=False):
    chunks = []
    got = False
    url = (
        f"{WSS_URL}&ConnectionId={_cid()}"
        f"&Sec-MS-GEC={DRM.generate_sec_ms_gec()}"
        f"&Sec-MS-GEC-Version={SEC_MS_GEC_VERSION}"
    )
    async with aiohttp.ClientSession(trust_env=True) as session, session.ws_connect(
        url, compress=15, headers=DRM.headers_with_muid(WSS_HEADERS), ssl=_SSL, heartbeat=30
    ) as ws:
        await ws.send_str(
            f"X-Timestamp:{_ts()}\r\nContent-Type:application/json; charset=utf-8\r\n"
            "Path:speech.config\r\n\r\n"
            '{"context":{"synthesis":{"audio":{"metadataoptions":{'
            '"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"false"},'
            '"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}\r\n'
        )
        ssml = mk_ssml(voice, text, style, degree, rate, pitch, volume, raw)
        await ws.send_str(
            f"X-Timestamp:{_ts()}\r\nContent-Type:application/ssml+xml\r\n"
            f"X-RequestId:{_cid()}\r\nPath:ssml\r\n\r\n{ssml}"
        )
        async for msg in ws:
            if msg.type == aiohttp.WSMsgType.TEXT:
                data = msg.data.encode("utf-8")
                hl = data.find(b"\r\n\r\n")
                head = data[:hl]
                if b"Path:turn.end" in head:
                    break
            elif msg.type == aiohttp.WSMsgType.BINARY:
                b = msg.data
                if len(b) < 2:
                    continue
                n = int.from_bytes(b[:2], "big")
                body = b[2 + n:]
                if body:
                    chunks.append(body)
                    got = True
            elif msg.type in (aiohttp.WSMsgType.ERROR, aiohttp.WSMsgType.CLOSED):
                break
    if not got:
        raise RuntimeError("NoAudioReceived")
    return b"".join(chunks)


async def _main():
    voice = sys.argv[1]
    out = sys.argv[2]
    text = sys.argv[3] if len(sys.argv) > 3 else "你好，欢迎参加今天的模拟面试，请先做一个简短的自我介绍。"
    style = sys.argv[4] if len(sys.argv) > 4 and sys.argv[4] != "-" else None
    degree = float(sys.argv[5]) if len(sys.argv) > 5 else 1.4
    rate = sys.argv[6] if len(sys.argv) > 6 else "+0%"
    pitch = sys.argv[7] if len(sys.argv) > 7 else "+0Hz"
    buf = await synth(voice, text, style, degree, rate, pitch)
    with open(out, "wb") as f:
        f.write(buf)
    print("EDGE OK", voice, style, len(buf), "bytes ->", out)


if __name__ == "__main__":
    asyncio.run(_main())