/* 构建在线试用版 dist/（供零账号 cloudflared 隧道从磁盘服务）：
   - v14：在线版与本地版功能对齐——部署全量 10 款情感音色（隧道无 Worker ZIP 上限，音频按需 cache-first，首屏仅 index.html）
   - 注入 window.__ONLINE=true 并移除「本机简历库」等仅本机 affordance（resumes/ 隐私不部署，公网不应出现坏按钮）
   - 排除 resumes/（259 份真实简历 PII，仅本地）与基础回退音色（中性层仅本地兜底）
   - 附带 PWA 文件（manifest/sw/icons）与 libs */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const PACKS = ['xiaobei', 'xiaochen', 'xiaorui', 'xiaoxiao', 'xiaoyi', 'yunjian', 'yunxi', 'yunxia', 'yunyang', 'yunze'];

let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const must = (cond, msg) => { if (!cond) { console.error('[BUILD FAIL]', msg); process.exit(1); } };

must(html.includes('const VOICE_PACKS=['), 'VOICE_PACKS anchor');
html = html.replace('const VOICE_PACKS=[', 'window.__ONLINE=true;\nconst VOICE_PACKS_ALL=[');
must(html.includes('const VP_SAMPLE='), 'VP_SAMPLE anchor');
html = html.replace('const VP_SAMPLE=',
  `/* 在线版：全量 10 款情感音色，与本地版功能对齐 */\nconst VOICE_PACKS=VOICE_PACKS_ALL.filter(v=>${JSON.stringify(PACKS)}.includes(v.id));\nconst VP_SAMPLE=`);
must(html.includes('<p class="vp-note" id="vpNote"></p>'), 'vpNote anchor');
html = html.replace('<p class="vp-note" id="vpNote"></p>',
  '<p class="vp-note" id="vpNote"></p>\n        <p class="vp-note">在线版与本地版功能一致（10 款情感音色全量）· 简历与面试记录仅存本机浏览器，不上传云端 · 「本机简历库」为本地专属，在线版请上传 / 粘贴简历</p>');

/* 移除仅本机 affordance：本机简历库按钮 + 下拉块 + 提示语中的本机简历库字样（在线不部署 resumes/） */
html = html.replace('<button class="btn btn-ghost btn-sm" id="resumeLibBtn">📚 本机简历库</button>\n            ', '');
html = html.replace('          <div class="rs-lib" id="resumeLibWrap">\n            <select id="resumeLib" aria-label="本机简历库"></select>\n            <span class="rs-lib-note" id="resumeLibNote">仅存本机 · resumes/library.js</span>\n          </div>\n', '');
html = html.replace('，或从「本机简历库」直接选取（已扫描解析本机全部简历）', '');
must(!html.includes('id="resumeLibBtn"'), 'local resume-lib button removed online');
must(!html.includes('id="resumeLibWrap"'), 'local resume-lib wrap removed online');
must(html.includes('window.__ONLINE=true'), 'online flag injected');
must(!html.includes('resumes/files'), 'no resume file refs');
/* v25.1 版本收敛守卫：页面内置期望版本必须与 sw.js VERSION 一致，否则外部访问者会看到版本漂移 */
const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const swVer = (swSrc.match(/const VERSION = "([^"]+)"/) || [])[1];
const appVer = (html.match(/const APP_SW_VER="([^"]+)"/) || [])[1];
must(swVer && appVer && swVer === appVer, `APP_SW_VER(${appVer}) must equal sw.js VERSION(${swVer})`);

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
fs.writeFileSync(path.join(DIST, 'index.html'), html);
for (const f of ['manifest.webmanifest', 'sw.js']) fs.copyFileSync(path.join(ROOT, f), path.join(DIST, f));
fs.cpSync(path.join(ROOT, 'icons'), path.join(DIST, 'icons'), { recursive: true });
fs.cpSync(path.join(ROOT, 'libs'), path.join(DIST, 'libs'), { recursive: true });
/* v14：仅复制清单内 1691 条语料 × 10 音色，剔除历史孤儿文件。交付走零账号 cloudflared 隧道（路线一），
   _serve_dist.mjs 从磁盘按请求流式服务，无平台 Worker 的 50MiB ZIP 产物上限；
   移动端首屏仅 index.html（~660KB），音频由 SW 按需 cache-first，故 10 音色全量语料可保留（功能对齐本地）。 */
const mfSrc = fs.readFileSync(path.join(ROOT, 'voices', 'manifest.js'), 'utf8');
const assetKeys = Object.keys(JSON.parse(mfSrc.slice(mfSrc.indexOf('{'), mfSrc.lastIndexOf('}') + 1)));
for (const p of PACKS) {
  const dst = path.join(DIST, 'voices', p);
  fs.mkdirSync(dst, { recursive: true });
  for (const k of assetKeys) {
    const src = path.join(ROOT, 'voices', p, k + '.mp3');
    if (!fs.existsSync(src)) { console.error('[BUILD FAIL] missing asset', p, k); process.exit(1); }
    fs.copyFileSync(src, path.join(dst, k + '.mp3'));
  }
}

let files = 0, bytes = 0;
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) walk(f);
    else { files++; bytes += fs.statSync(f).size; }
  }
})(DIST);
console.log(`DIST OK: ${files} files, ${(bytes / 1048576).toFixed(1)} MiB raw`);
/* 隧道从磁盘按请求服务，无 Worker ZIP 上限；护栏仅作 runaway 膨胀守卫。
   v14 十音色 1691 键 ~565MiB / 16920 文件；v17 题库扩至 ~980 题 → 语料 ~3700 键 ×10 音色 ~1.2GiB / ~37100 文件，
   故护栏上调至 2000MiB / 60000 文件（本机磁盘 159G 空闲实测充足）。
   首屏只下 index.html，音频按需缓存，总体积不影响移动首次加载。 */
must(bytes < 2000 * 1048576, 'dist under 2000MiB raw runaway guard (tunnel serves from disk, no Worker ZIP cap)');
must(files < 60000, 'file count under runaway guard');