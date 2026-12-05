import { readFileSync, writeFileSync } from 'fs';
const html = readFileSync('index.html', 'utf8');
const key = s => { let h = 5381; for (let i = 0; i < s.length; i++) { h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; } return h.toString(36); };
const items = [];
const add = (text, kind) => { if (text && !items.some(i => i.text === text)) items.push({ key: key(text), text, kind }); };
const bankStart = html.indexOf('const BANK =');
const bankEnd = html.indexOf(']};', bankStart);
const bank = html.slice(bankStart, bankEnd);
for (const m of bank.matchAll(/\bq:"([^"]+)"/g)) add(m[1], 'q');
for (const m of bank.matchAll(/\bfu:"([^"]+)"/g)) add(m[1], 'fu');
for (const m of bank.matchAll(/\bfuBiz:"([^"]+)"/g)) add(m[1], 'biz');
for (const m of bank.matchAll(/\bback:"([^"]+)"/g)) add(m[1], 'back');
for (const m of html.matchAll(/greet:"([^"]+)"/g)) add(m[1], 'greet');
add((html.match(/const VP_SAMPLE="([^"]+)"/) || [])[1], 'sample');
/* 简历深挖口播语料（RESUME_SPOKEN 全量） */
const rsStart = html.indexOf('const RESUME_SPOKEN=[');
const rsEnd = html.indexOf('];', rsStart);
if (rsStart >= 0) for (const m of html.slice(rsStart, rsEnd).matchAll(/"([^"]+)"/g)) add(m[1], 'resume');
/* JD 缺口追问口播语料（JD_SPOKEN 全量） */
const jdStart = html.indexOf('const JD_SPOKEN=[');
const jdEnd = html.indexOf('];', jdStart);
if (jdStart >= 0) for (const m of html.slice(jdStart, jdEnd).matchAll(/"([^"]+)"/g)) add(m[1], 'jd');
/* 正式流程口播：自我介绍 / 过渡 / 反问 / 答复 / 结束 */
const block = (name, end) => { const s = html.indexOf('const ' + name); return s >= 0 ? html.slice(s, html.indexOf(end, s)) : ''; };
for (const m of block('INTRO_Q={', '};').matchAll(/:"([^"]+)"/g)) add(m[1], 'intro');
for (const m of block('FLOW_TRANS={', '};').matchAll(/:"([^"]+)"/g)) add(m[1], 'trans');
add((html.match(/const REVERSE_Q="([^"]+)"/) || [])[1], 'reverse');
for (const m of block('REVERSE_ANSWERS=[', '];').matchAll(/a:"([^"]+)"/g)) add(m[1], 'answer');
for (const m of block('REVERSE_FALLBACK=[', '];').matchAll(/"([^"]+)"/g)) add(m[1], 'answer');
for (const m of block('CLOSING={', '};').matchAll(/:"([^"]+)"/g)) add(m[1], 'closing');
for (const m of block('INTERRUPT={', '};').matchAll(/:"([^"]+)"/g)) add(m[1], 'interrupt');
for (const m of block('TIMEOUT_LINE={', '};').matchAll(/:"([^"]+)"/g)) add(m[1], 'timeout');
for (const m of block('SKIP_LINE={', '};').matchAll(/:"([^"]+)"/g)) add(m[1], 'skip');
/* 反馈帧：按得分档标注情感（hi 明亮 / mid 平稳 / low 安抚） */
const fb = block('FEEDBACK={', '\n};');
for (const ctx of ['main', 'tech', 'biz', 'hr']) {
  const re = new RegExp(ctx + ':\\{hi:\\[([^\\]]*)\\],\\s*mid:\\[([^\\]]*)\\],\\s*low:\\[([^\\]]*)\\]', 'g');
  for (const m of fb.matchAll(re)) {
    for (const [gi, kind] of [[1, 'fb-hi'], [2, 'fb-mid'], [3, 'fb-low']])
      for (const s of m[gi].matchAll(/"([^"]+)"/g)) add(s[1], kind);
  }
}
writeFileSync('.shots/corpus.json', JSON.stringify(items, null, 1), 'utf8');
const kinds = {};
items.forEach(i => kinds[i.kind] = (kinds[i.kind] || 0) + 1);
console.log('corpus', items.length, JSON.stringify(kinds));