import puppeteer from 'puppeteer-core';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __HERE = path.dirname(fileURLToPath(import.meta.url)).replace(/\/g, '/');
const FILE = 'file:///' + __HERE + '/index.html';
const SHOTS = __HERE + '/.shots/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'), headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const errs = [];
async function pg(w, h) {
  const p = await browser.newPage();
  await p.setViewport({ width: w, height: h });
  await p.evaluateOnNewDocument(() => { window.__simScale = 0.3; });
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(FILE, { waitUntil: 'networkidle0' });
  return p;
}
const d = await pg(1440, 900);
await d.waitForSelector('#statCards .stat');
await d.screenshot({ path: SHOTS + '01-dashboard.png', fullPage: true });
await d.click('[data-nav="setup"]');
await sleep(400);
await d.screenshot({ path: SHOTS + '02-setup.png', fullPage: true });
/* 桌面：简历导入面板 */
await d.click('#resumeDemo');
await sleep(500);
const dRs = await d.evaluate(() => {
  const r = s => document.querySelector(s).getBoundingClientRect();
  const projs = [...document.querySelectorAll('#resumePanel .rs-proj')].map(x => x.getBoundingClientRect());
  const btns = [...document.querySelectorAll('.rs-btns .btn')].map(x => x.getBoundingClientRect());
  return {
    projs: projs.length,
    projOverflow: projs.some(x => x.right > window.innerWidth + 1 || x.left < -1),
    btnOverflow: btns.some(x => x.right > window.innerWidth + 1),
    panelW: Math.round(r('#resumePanel').width),
    docOverflow: document.documentElement.scrollWidth - window.innerWidth
  };
});
console.log('desktop resume panel', JSON.stringify(dRs));
await d.screenshot({ path: SHOTS + '02b-setup-resume.png', fullPage: true });
await d.click('[data-nav="records"]');
await sleep(400);
await d.screenshot({ path: SHOTS + '07-records.png', fullPage: true });

/* 桌面面试间：技术追问 → 业务追问 → 报告 */
await d.click('[data-nav="setup"]');
await d.evaluate(() => { document.querySelector('#setupRoles [data-role="appdev"]').click(); document.querySelector('#setupPersonas [data-p="shen"]').click(); document.querySelector('#vpGrid [data-vp="yunyang"]').click(); });
await d.click('#soundBtn');
await d.evaluate(() => { Math.random = () => 0.2; });
await d.click('#startInterview');
await d.waitForFunction(() => state.session && state.session.phase === 'answering', { timeout: 40000 });
await d.screenshot({ path: SHOTS + '03-interview.png' });
/* 首环节自我介绍：v21 开场也锚定简历并可能带语义缺口追问，先消化追问帧再进入核心题截图 */
await d.type('#answerInput', '自我介绍：三年大模型应用开发经验，负责 RAG 知识库与智能体编排项目，把零结果率从 18% 降到 7%，希望深耕 Agent 方向。', { delay: 1 });
await d.click('#submitAnswer');
for (let g = 0; g < 6; g++) {
  await d.waitForFunction(() => state.session && state.session.phase === 'answering', { timeout: 40000 });
  const st = await d.evaluate(() => ({ stage: state.session.questions[state.session.idx].stage }));
  if (st.stage !== 'intro') break;
  await d.type('#answerInput', '补充：我在该项目里负责召回与重排链路，先用日志复现再看 Recall@K，最后用拒答与转人工兜底并回归验证。', { delay: 1 });
  await d.click('#submitAnswer');
}
await d.waitForFunction(() => state.session && state.session.phase === 'answering' && state.session.questions[state.session.idx].stage !== 'intro', { timeout: 40000 });
await d.screenshot({ path: SHOTS + '03b-interview-core.png' });
/* fs0 答案按当前题 kw/pts/bizKw 生成，确保实质达标(≥50)触发业务切口 fs2（题库扩充后抽题随角色变化，固定通用答案会离题低分） */
const coreAns = await d.evaluate(() => {
  const q = state.session.questions[state.session.idx];
  const kw = q.kw || [], pts = q.pts || [], biz = q.bizKw || [];
  return `首先从原理层面，${kw.slice(0, 3).join('、')}是关键，我把「${pts[0] || ''}」落地，核心指标提升约30%。其次工程上「${pts[1] || ''}」，结合${kw.slice(3, 6).join('、')}做约束下的权衡，P95延迟与token成本都测算过。最后业务上围绕${biz.join('、')}，「${pts[2] || ''}」，灰度与回滚兜底，用真实数据回归验证。综上是原理、权衡与业务验收的闭环。`;
});
await d.type('#answerInput', coreAns, { delay: 1 });
await d.click('#submitAnswer');
await d.waitForFunction(() => state.session && state.session.followStage === 1 && state.session.phase === 'answering', { timeout: 40000 });
await sleep(400);
await d.screenshot({ path: SHOTS + '05-followup.png' });
await d.type('#answerInput', '补充：例如在真实客服场景里，我会先用日志复现并看 Recall@K 判断召回，其次验证 rerank 排序与权限过滤，最后用拒答与转人工兜底，并以投诉率、忠实度指标回归验证，结果符合预期。', { delay: 1 });
await d.click('#submitAnswer');
await d.waitForFunction(() => state.session && state.session.followStage === 2 && state.session.phase === 'answering', { timeout: 40000 });
await sleep(400);
await d.screenshot({ path: SHOTS + '05b-biz-followup.png' });
await d.evaluate(() => finishInterview(true));
await d.waitForSelector('#view-report.active');
await sleep(1600);
await d.screenshot({ path: SHOTS + '06-report.png', fullPage: true });

const m = await pg(390, 844);
await m.waitForSelector('#statCards .stat');
await m.screenshot({ path: SHOTS + '09-mobile-dashboard.png', fullPage: true });
const barGeo = await m.evaluate(() => {
  const bar = document.querySelector('.topbar');
  const navH = [...document.querySelectorAll('.nav button')].map(b => b.getBoundingClientRect().height);
  return { barOverflow: bar.scrollWidth - window.innerWidth, navH, docOverflow: document.documentElement.scrollWidth - window.innerWidth };
});
console.log('mobile topbar', JSON.stringify(barGeo));
await m.click('[data-nav="setup"]');
await sleep(400);
const vpGeo = await m.evaluate(() => {
  const cards = [...document.querySelectorAll('#vpGrid .vp-card')].map(c => c.getBoundingClientRect());
  return {
    cards: cards.length,
    cardOverflow: cards.some(r => r.right > window.innerWidth + 1 || r.left < -1),
    gridW: document.querySelector('#vpGrid').getBoundingClientRect().width,
    docOverflow: document.documentElement.scrollWidth - window.innerWidth
  };
});
console.log('mobile vp grid', JSON.stringify(vpGeo));
await m.screenshot({ path: SHOTS + '09b-mobile-setup.png', fullPage: true });
/* 移动端：简历导入 + 简历锚点几何 */
await m.click('#resumeDemo');
await sleep(500);
const mRs = await m.evaluate(() => {
  const btns = [...document.querySelectorAll('.rs-btns .btn')].map(x => x.getBoundingClientRect());
  const projs = [...document.querySelectorAll('#resumePanel .rs-proj')].map(x => x.getBoundingClientRect());
  const chips = [...document.querySelectorAll('#resumePanel .rs-chips i')].map(x => x.getBoundingClientRect());
  return {
    btnRows: new Set(btns.map(b => Math.round(b.top))).size,
    btnOverflow: btns.some(b => b.right > window.innerWidth + 1 || b.left < -1),
    projOverflow: projs.some(b => b.right > window.innerWidth + 1 || b.left < -1),
    chipOverflow: chips.some(b => b.right > window.innerWidth + 1),
    docOverflow: document.documentElement.scrollWidth - window.innerWidth
  };
});
console.log('mobile resume panel', JSON.stringify(mRs));
await m.screenshot({ path: SHOTS + '09c-mobile-resume.png', fullPage: true });
await m.evaluate(() => { document.querySelector('#swFollow').click(); });
await m.click('#soundBtn');
await m.click('#startInterview');
await m.waitForFunction(() => state.session && state.session.phase === 'answering', { timeout: 40000 });
/* 自我介绍作答后进入简历深挖首题，再量几何 */
await m.type('#answerInput', '自我介绍：三年大模型应用开发经验，负责 RAG 知识库项目，把零结果率从 18% 降到 7%。', { delay: 1 });
await m.click('#submitAnswer');
await m.waitForFunction(() => state.session && state.session.phase === 'answering' && state.session.questions[state.session.idx].stage !== 'intro', { timeout: 40000 });
const geo = await m.evaluate(() => {
  const r = s => document.querySelector(s).getBoundingClientRect();
  const c1 = r('.hud-chip.c1'), c2 = r('.hud-chip.c2');
  const tops = ['#micBtn', '#submitAnswer', '#hintBtn', '#skipBtn'].map(s => Math.round(r(s).top));
  const vl = r('#vpLive'), np = r('.nameplate');
  return {
    hudOverlap: c1.right > c2.left,
    stagesInside: r('#qStages').right <= window.innerWidth + 1,
    stageChip: document.querySelector('#stageChip').textContent,
    controlTops: tops,
    vpLiveInside: vl.right <= np.right + 1 && vl.width > 40,
    sceneW: Math.round(r('#qScene').width),
    resumeShown: document.querySelector('#qResume').classList.contains('show'),
    resumeW: Math.round(r('#qResume').width),
    resumeInside: r('#qResume').right <= window.innerWidth + 1,
    resumeAboveScene: r('#qResume').bottom <= r('#qScene').top + 1,
    docOverflow: document.documentElement.scrollWidth - window.innerWidth,
    barOverflow: document.querySelector('.topbar').scrollWidth - window.innerWidth
  };
});
console.log('mobile room geometry', JSON.stringify(geo));
await m.screenshot({ path: SHOTS + '10-mobile-interview.png', fullPage: true });
await m.evaluate(() => finishInterview(true));
await m.waitForSelector('#view-report.active');
await sleep(1500);
await m.screenshot({ path: SHOTS + '12-mobile-report.png', fullPage: true });
console.log('ERRORS:', errs.length ? errs : 'none');
await browser.close();