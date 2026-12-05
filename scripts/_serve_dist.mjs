/* 常驻本地静态服务：dist/ → 127.0.0.1:4173（供 cloudflared 隧道映射）
   v21.1：隧道把源站字节原样扛到 Cloudflare 边缘，1.29MB 单文件每次请求都走一遍本机上行 →
   ① 文本资产 gzip（按 mtime 缓存压缩结果，Accept-Encoding 协商）；
   ② ETag/If-None-Match → 304，回访几乎零传输；
   ③ 音频/图标 immutable 长缓存，html/sw/manifest no-cache 保证发版即生效。
   隐私口径不变：dist 之外一律 404。 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
const DIST = path.resolve('dist');
const PORT = 4173;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.svg': 'image/svg+xml', '.css': 'text/css; charset=utf-8', '.wasm': 'application/wasm', '.gz': 'application/gzip' };
const TEXT = new Set(['.html', '.js', '.mjs', '.json', '.webmanifest', '.svg', '.css']);
const gzCache = new Map(); /* file -> {mtimeMs, size, buf} */
function gzipFor(f, st) {
  const hit = gzCache.get(f);
  if (hit && hit.mtimeMs === st.mtimeMs && hit.size === st.size) return hit.buf;
  const buf = zlib.gzipSync(fs.readFileSync(f), { level: 6 });
  gzCache.set(f, { mtimeMs: st.mtimeMs, size: st.size, buf });
  if (gzCache.size > 64) gzCache.delete(gzCache.keys().next().value);
  return buf;
}
http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = path.join(DIST, u === '/' ? 'index.html' : u);
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  const st = fs.statSync(f);
  const ext = path.extname(f);
  const etag = `"${st.mtimeMs.toString(36)}-${st.size.toString(36)}"`;
  const cache = (ext === '.mp3' || ext === '.png' || ext === '.svg') ? 'public, max-age=31536000, immutable' : 'no-cache';
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, { ETag: etag, 'Cache-Control': cache }); res.end(); return; }
  const head = { 'Content-Type': MIME[ext] || 'application/octet-stream', ETag: etag, 'Cache-Control': cache, Vary: 'Accept-Encoding', 'Accept-Ranges': 'bytes' };
  /* v37.1：Range 分块支持（模型资产断点续传）；Range 响应不做 gzip（偏移按原始字节计） */
  const range = String(req.headers.range || '');
  const rm = range.match(/^bytes=(\d*)-(\d*)$/);
  if (rm && (rm[1] || rm[2])) {
    let start = rm[1] ? parseInt(rm[1], 10) : Math.max(0, st.size - parseInt(rm[2], 10));
    let end = rm[1] && rm[2] ? parseInt(rm[2], 10) : st.size - 1;
    if (isNaN(start) || isNaN(end) || start > end || start >= st.size) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); res.end(); return; }
    end = Math.min(end, st.size - 1);
    res.writeHead(206, { ...head, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(f, { start, end }).pipe(res);
    return;
  }
  const ae = String(req.headers['accept-encoding'] || '');
  if (TEXT.has(ext) && /\bgzip\b/.test(ae)) {
    const buf = gzipFor(f, st);
    res.writeHead(200, { ...head, 'Content-Encoding': 'gzip', 'Content-Length': buf.length });
    res.end(req.method === 'HEAD' ? undefined : buf);
    return;
  }
  res.writeHead(200, { ...head, 'Content-Length': st.size });
  if (req.method === 'HEAD') { res.end(); return; }
  fs.createReadStream(f).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log('SERVE dist on http://127.0.0.1:' + PORT + ' (gzip+304+immutable)'));