/* 生成 PWA 图标：企业蓝镜面 + 人像 + 对话气泡（SVG 矢量 → puppeteer 栅格化 PNG） */
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const GLYPH = `
  <ellipse cx="256" cy="232" rx="120" ry="150" fill="#ffffff"/>
  <ellipse cx="256" cy="232" rx="102" ry="132" fill="#e8f1ff"/>
  <circle cx="256" cy="196" r="40" fill="#1677ff"/>
  <path d="M 190 306 Q 256 244 322 306 L 322 330 Q 256 356 190 330 Z" fill="#1677ff"/>
  <rect x="244" y="382" width="24" height="38" rx="8" fill="#ffffff"/>
  <ellipse cx="256" cy="430" rx="66" ry="15" fill="#ffffff"/>
  <g>
    <rect x="330" y="88" width="112" height="76" rx="22" fill="#faad14"/>
    <path d="M 358 160 L 350 184 L 380 162 Z" fill="#faad14"/>
    <circle cx="362" cy="126" r="8" fill="#ffffff"/>
    <circle cx="386" cy="126" r="8" fill="#ffffff"/>
    <circle cx="410" cy="126" r="8" fill="#ffffff"/>
  </g>`;
const svg = (size, maskable) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#1677ff"/><stop offset="1" stop-color="#0958d9"/>
  </linearGradient></defs>
  ${maskable
    ? `<rect width="512" height="512" fill="url(#g)"/><g transform="translate(256 256) scale(0.72) translate(-256 -256)">${GLYPH}</g>`
    : `<rect width="512" height="512" rx="112" fill="url(#g)"/>${GLYPH}`}
</svg>`;

const browser = await puppeteer.launch({
  executablePath: (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'),
  headless: 'new', args: ['--no-sandbox']
});
fs.mkdirSync('icons', { recursive: true });
const jobs = [
  ['icons/icon-512.png', 512, false],
  ['icons/icon-192.png', 192, false],
  ['icons/icon-180.png', 180, false],
  ['icons/icon-maskable-512.png', 512, true]
];
for (const [file, size, maskable] of jobs) {
  const p = await browser.newPage();
  await p.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
  await p.setContent(`<body style="margin:0">${svg(size, maskable)}</body>`);
  const el = await p.$('svg');
  await el.screenshot({ path: file });
  await p.close();
  console.log('icon', file, fs.statSync(file).size, 'bytes');
}
await browser.close();
console.log('ICONS OK');