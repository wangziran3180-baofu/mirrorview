import puppeteer from 'puppeteer-core';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __HERE = path.dirname(fileURLToPath(import.meta.url)).replace(/\/g, '/');
const FILE = 'file:///' + __HERE + '/index.html';
const SHOTS = __HERE + '/.shots/';
const errors = [];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log('[TEST]', ...a);
const check = (name, cond) => { if (!cond) { errors.push('ASSERT: ' + name); console.log('[ASSERT FAIL]', name); } };

const browser = await puppeteer.launch({
  executablePath: (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'),
  headless: 'new',
  args: ['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required', '--font-render-hinting=none']
});

async function newPage(w, h) {
  const p = await browser.newPage();
  await p.setViewport({ width: w, height: h });
  await p.evaluateOnNewDocument(() => { window.__simScale = 0.3; });
  p.on('pageerror', e => { errors.push('PAGEERROR: ' + e.message); console.log('[PAGEERROR]', e.message, e.stack ? e.stack.split(String.fromCharCode(10))[1] : ''); });
  p.on('console', m => { if (m.type() === 'error') { errors.push('CONSOLE: ' + m.text()); console.log('[CONSOLE]', m.text()); } });
  return p;
}
const view = p => p.evaluate(() => state.view);
async function waitAnswering(p, timeout = 40000) {
  await p.waitForFunction(() => state.view === 'report' || (state.session && state.session.phase === 'answering'), { timeout });
}
const ANSWER = '首先从原理层面：注意力的 KV Cache 决定显存与带宽，因此 GQA 分组是质量与成本的权衡。其次工程上我用混合检索与 rerank 提升 Recall@K，并设置置信度阈值拒答来治理幻觉。最后落到业务：我测算了 token 成本与 P95 延迟，设计灰度与回滚兜底，用 golden set 验证忠实度与投诉率达标。综上，关键在于原理、权衡与业务验收的闭环。';
const FU_ANSWER = '补充：例如在真实客服场景里，我会先用日志复现并看 Recall@K 判断召回，其次验证 rerank 排序与权限过滤，最后用拒答与转人工兜底，并以投诉率、忠实度指标回归验证，结果符合预期。';
/* fs0 核心题答案按当前题 kw/pts/bizKw 生成，确保实质达标(≥50)触发业务切口 fs2；
   题库扩到 408 后抽题随角色/历史变化，固定通用答案会离题低分（v11 反堆砌闸门正确拦截），故改为题目感知 */
async function coreAnswer(pg) {
  return pg.evaluate(() => {
    const q = state.session.questions[state.session.idx];
    const kw = q.kw || [], pts = q.pts || [], biz = q.bizKw || [];
    return `首先从原理层面，${kw.slice(0, 3).join('、')}是关键，我把「${pts[0] || ''}」落地，核心指标提升约30%。其次工程上「${pts[1] || ''}」，结合${kw.slice(3, 6).join('、')}做约束下的权衡，P95延迟与token成本都测算过。最后业务上围绕${biz.join('、')}，「${pts[2] || ''}」，灰度与回滚兜底，用真实数据回归验证。综上是原理、权衡与业务验收的闭环。`;
  });
}

/* ============ 桌面端完整流程 ============ */
const p = await newPage(1440, 900);
await p.goto(FILE, { waitUntil: 'networkidle0' });
await p.waitForSelector('#statCards .stat');
const dash = await p.evaluate(() => ({
  stats: document.querySelectorAll('#statCards .stat').length,
  roles: document.querySelectorAll('#roleGrid .role-card').length,
  recent: document.querySelectorAll('#recentList .mini-rec').length,
  trend: !!document.querySelector('#trendSvg path'),
  records: state.records.length,
  roleKeys: Object.keys(ROLES).join(','),
  packs: VOICE_PACKS.length,
  bankSizes: Object.fromEntries(Object.entries(BANK).map(([k, v]) => [k, v.length])),
  overflow: document.documentElement.scrollWidth - window.innerWidth
}));
log('dashboard', JSON.stringify(dash));
check('five roles', dash.roles === 5 && dash.roleKeys === 'agent,fullstack,appdev,algo,hr');
check('ten voice packs', dash.packs === 10);
await p.screenshot({ path: SHOTS + '01-dashboard.png', fullPage: true });

/* 设置页：切换岗位/面试官/选项 */
await p.click('[data-nav="setup"]');
await p.waitForSelector('#view-setup.active');
await p.evaluate(() => { document.querySelector('#setupRoles [data-role="appdev"]').click(); });
await p.evaluate(() => { document.querySelector('#setupPersonas [data-p="gu"]').click(); });
/* v12：4 人格（新增资深业务型 苏玥 su，bizFirst 业务优先追问链）静态配套校验 */
const personaInfo = await p.evaluate(() => ({
  cards: document.querySelectorAll('#setupPersonas .pick').length,
  keys: Object.keys(PERSONAS).join(','),
  suBizFirst: PERSONAS.su && PERSONAS.su.bizFirst === true,
  suTag: PERSONAS.su && PERSONAS.su.tag,
  suFeedback: ['main', 'tech', 'biz', 'hr'].every(c => FEEDBACK.su[c] && ['hi', 'mid', 'low'].every(b => FEEDBACK.su[c][b].length === 2)),
  suBanks: !!(CLOSING.su && INTERRUPT.su && TIMEOUT_LINE.su && SKIP_LINE.su && PERSONAS.su.greet)
}));
log('personas', JSON.stringify(personaInfo));
check('four personas + su bizFirst banks', personaInfo.cards === 4 && personaInfo.keys === 'lin,shen,gu,su' && personaInfo.suBizFirst && personaInfo.suTag === '资深业务型' && personaInfo.suFeedback && personaInfo.suBanks);
/* 语音包：选择 + 试听往返 */
const vpInfo = await p.evaluate(() => ({
  cards: document.querySelectorAll('#vpGrid .vp-card').length,
  note: document.querySelector('#vpNote').textContent.slice(0, 60)
}));
await p.evaluate(() => { document.querySelector('#vpGrid [data-vp="yunxi"]').click(); });
await p.evaluate(() => { document.querySelector('#vpGrid [data-play="yunxi"]').click(); });
await sleep(400);
const vpPlaying = await p.evaluate(() => document.querySelector('#vpGrid [data-play="yunxi"]').classList.contains('playing'));
await p.evaluate(() => { document.querySelector('#vpGrid [data-play="yunxi"]').click(); });
await sleep(200);
const vpStopped = await p.evaluate(() => ({ playing: document.querySelector('#vpGrid [data-play="yunxi"]').classList.contains('playing'), vpack: state.setup.vpack }));
log('voicepack', JSON.stringify({ ...vpInfo, vpPlaying, vpStopped }));
await p.evaluate(() => { document.querySelector('#segLevel [data-v="3"]').click(); });
await p.evaluate(() => { document.querySelector('#segCount [data-v="4"]').click(); });
/* 业务追问开关往返 */
await p.click('#swBiz');
const bizOff = await p.evaluate(() => ({ biz: state.setup.biz, cls: document.querySelector('#swBiz').classList.contains('on') }));
await p.click('#swBiz');
const bizOn = await p.evaluate(() => ({ biz: state.setup.biz, cls: document.querySelector('#swBiz').classList.contains('on') }));
const setupState = await p.evaluate(() => ({ ...state.setup, sum: document.querySelectorAll('#sumRows .sum-row').length }));
log('setup', JSON.stringify(setupState), 'bizToggle', JSON.stringify({ bizOff, bizOn }));
await p.screenshot({ path: SHOTS + '02-setup.png', fullPage: true });

/* 静音（走模拟语音路径，确定性时序）+ 固定随机数使技术追问必然发生 */
await p.click('#soundBtn');
await p.evaluate(() => { Math.random = () => 0.2; });
await p.click('#startInterview');
await p.waitForSelector('#view-interview.active');
const personaApplied = await p.evaluate(() => ({
  name: document.querySelector('#avName').textContent,
  glasses: document.querySelector('#avGlasses').style.display !== 'none',
  maleHair: document.querySelector('#hairMale').style.display !== 'none',
  longHair: document.querySelector('#hairLong').style.display === 'none',
  particles: document.querySelectorAll('#particles span').length
}));
log('persona', JSON.stringify(personaApplied));
try { await waitAnswering(p); } catch (e) {
  console.log('STALL DIAG', JSON.stringify(await p.evaluate(() => ({
    phase: state.session && state.session.phase, view: state.view, speaking,
    particles: document.querySelectorAll('#particles span').length, wave: !!waveRAF,
    sub: document.querySelector('#subText').textContent.slice(0, 30),
    status: document.querySelector('#statusText').textContent,
    sound: state.sound, voice: state.setup.voice,
    talkTimer: !!talkTimer, sessActive: state.session && state.session.active
  }))));
  throw e;
}
await p.screenshot({ path: SHOTS + '03-interview.png' });
const roomInit = await p.evaluate(() => ({
  stageChip: document.querySelector('#stageChip').textContent,
  stages: [...document.querySelectorAll('#qStages .st')].map(s => s.textContent),
  qTag: document.querySelector('#qTag').textContent,
  qText: document.querySelector('#qText').textContent.slice(0, 24),
  vpOpts: document.querySelectorAll('#vpLive option').length,
  vpVal: document.querySelector('#vpLive').value,
  vpName: document.querySelector('#vpLiveName').textContent
}));
log('room init', JSON.stringify(roomInit));
check('intro opens interview', roomInit.stageChip === '自我介绍' && roomInit.qTag === '自我介绍' && roomInit.qText.includes('自我介绍'));
check('flow stepper steps', roomInit.stages.length === 3 && roomInit.stages[0].includes('自我介绍') && roomInit.stages[2].includes('候选人反问'));
check('vpLive 10 options', roomInit.vpOpts === 10 && roomInit.vpVal === 'yunxi');
await p.select('#vpLive', 'yunyang');
const vpSwitch = await p.evaluate(() => ({ vp: state.session.vp, setup: state.setup.vpack, name: document.querySelector('#vpLiveName').textContent }));
log('vp live switch', JSON.stringify(vpSwitch));
check('vp live switch applied', vpSwitch.vp === 'yunyang' && vpSwitch.setup === 'yunyang');

/* 实时分析 */
await p.click('#answerInput');
await p.type('#answerInput', ANSWER, { delay: 2 });
const live = await p.evaluate(() => ({
  wc: document.querySelector('#wordCount').textContent,
  hits: document.querySelectorAll('#kwChips .kw.hit').length,
  guide: document.querySelectorAll('#kwChips .kw.guide').length,
  struct: document.querySelector('#structVal').textContent
}));
log('liveAnalysis', JSON.stringify(live));
check('v11 作答期隐藏精确关键词', live.hits === 0 && live.guide >= 1);
await p.screenshot({ path: SHOTS + '04-answering.png' });

/* 提示按钮 */
await p.click('#hintBtn');
const hintShown = await p.evaluate(() => document.querySelector('#hintBox').classList.contains('show'));
log('hintShown', hintShown);

/* 主循环：技术追问 → 业务追问 双层链 */
let shotTech = false, shotBiz = false, sawTech = false, sawBiz = false, sawCore = false;
await p.click('#submitAnswer');
for (let guard = 0; guard < 24; guard++) {
  await waitAnswering(p);
  if (await view(p) === 'report') break;
  const info = await p.evaluate(() => ({ idx: state.session.idx, stage: state.session.followStage, total: state.session.questions.length, ps: state.session.questions[state.session.idx].stage }));
  if (!sawCore && (info.ps === 'resume' || info.ps === 'tech')) {
    sawCore = true;
    const core = await p.evaluate(() => ({ scene: document.querySelector('#qScene').classList.contains('show'), sceneTxt: document.querySelector('#qScene').textContent.slice(0, 40), layer: document.querySelector('#qLayer').classList.contains('show'), layerTxt: document.querySelector('#qLayer').textContent, chip: document.querySelector('#stageChip').textContent }));
    log('core init', JSON.stringify(core));
    check('scene anchor shown', core.scene && core.sceneTxt.includes('场景'));
    check('L layer badge', core.layer && /^L[1-6]/.test(core.layerTxt));
  }
  if (info.stage === 1) {
    sawTech = true;
    const fu = await p.evaluate(() => ({ kind: document.querySelector('#qFollowKind').textContent, show: document.querySelector('#qFollow').classList.contains('show'), txt: document.querySelector('#qFollowText').textContent.slice(0, 24) }));
    log('tech follow', JSON.stringify(fu));
    check('tech follow label', fu.kind.startsWith('追问·技术') && fu.show);
    if (!shotTech) { await p.screenshot({ path: SHOTS + '05-followup.png' }); shotTech = true; }
    await p.type('#answerInput', FU_ANSWER, { delay: 2 });
    await p.click('#submitAnswer');
  } else if (info.stage === 2) {
    sawBiz = true;
    const fu = await p.evaluate(() => ({
      kind: document.querySelector('#qFollowKind').textContent,
      bizCls: document.querySelector('#qFollow').classList.contains('biz'),
      txt: document.querySelector('#qFollowText').textContent.slice(0, 24),
      chips: [...document.querySelectorAll('#kwChips .kw')].map(c => c.textContent.slice(0, 14)),
      hits: document.querySelectorAll('#kwChips .kw.hit').length,
      expect: state.session.questions[state.session.idx].bizKw
    }));
    log('biz follow', JSON.stringify(fu));
    check('biz follow label', fu.kind.startsWith('业务追问') && fu.bizCls);
    check('v11 业务追问隐藏精确关键词', fu.hits === 0);
    if (!shotBiz) { await p.screenshot({ path: SHOTS + '05b-biz-followup.png' }); shotBiz = true; }
    await p.type('#answerInput', FU_ANSWER, { delay: 2 });
    await p.click('#submitAnswer');
  } else if (info.idx === info.total - 1) {
    /* 末环节=候选人反问：测试超时自动提交 → 面试官答问 → 结束致辞 */
    const rev = await p.evaluate(() => ({ chip: document.querySelector('#stageChip').textContent, ph: document.querySelector('#answerInput').placeholder.slice(0, 12), note: document.querySelector('#roomNote').textContent.slice(0, 10) }));
    log('reverse stage', JSON.stringify(rev));
    check('reverse stage UI', rev.chip === '候选人反问' && rev.ph.includes('想问面试官') && rev.note.includes('反问环节'));
    await p.type('#answerInput', '想了解一下团队目前的技术栈和新人导师机制，以及这个岗位对什么业务指标负责？', { delay: 2 });
    await p.evaluate(() => { state.session.remain = 2; });
    log('waiting for timeout auto-submit...');
    await p.waitForFunction(() => state.view === 'report' || (state.session && state.session.phase !== 'answering'), { timeout: 15000 });
    const toastTxt = await p.evaluate(() => document.querySelector('.toast .tm') ? document.querySelector('.toast .tm').textContent : '');
    log('timeout toast:', toastTxt);
  } else {
    await p.type('#answerInput', await coreAnswer(p), { delay: 2 });
    await p.click('#submitAnswer');
  }
  await sleep(350);
}
log('follow chain seen', JSON.stringify({ sawTech, sawBiz }));
await p.waitForSelector('#view-report.active', { timeout: 60000 });
await sleep(1600);
const report = await p.evaluate(() => ({
  score: document.querySelector('#repScore').textContent,
  grade: document.querySelector('#repGrade').textContent,
  placement: document.querySelector('#repPlacement').textContent,
  radarPoly: !!document.querySelector('#radarSvg polygon[fill="url(#rg)"]'),
  radarLabels: document.querySelectorAll('#radarSvg text').length,
  dimRows: document.querySelectorAll('#dimRows .dim-row').length,
  bizDim: state.records[0].dims.biz,
  follows: state.records[0].items.reduce((a, i) => a + (i.follows || []).length, 0),
  bizFollows: state.records[0].items.reduce((a, i) => a + (i.follows || []).filter(f => f.kind === 'biz').length, 0),
  qaItems: document.querySelectorAll('#qaList .qa-item').length,
  good: document.querySelectorAll('#repGood li').length,
  bad: document.querySelectorAll('#repBad li').length,
  records: state.records.length,
  verdict: document.querySelector('#repVerdict').textContent.slice(0, 60),
  overflow: document.documentElement.scrollWidth - window.innerWidth
}));
log('report', JSON.stringify(report));
check('v11 评级中文非ABCD', /[\u4e00-\u9fa5]/.test(report.grade) && !/^[ABCD]$/.test(report.grade));
check('v11 相对位置+常模估算', report.placement.includes('相对同岗位') && report.placement.includes('常模估算'));
check('7 dim rows', report.dimRows === 7);
check('radar 14 labels', report.radarLabels === 14);
check('follow chain complete', sawTech && sawBiz && report.bizFollows > 0);
const flowInfo = await p.evaluate(() => ({
  flow: state.records[0].flow, total: state.records[0].total, flowTotal: state.records[0].flowTotal,
  firstStage: state.records[0].items[0].stage, lastStage: state.records[0].items[state.records[0].items.length - 1].stage,
  revAnswer: (state.records[0].items[state.records[0].items.length - 1].interviewerAnswer || '').slice(0, 20),
  noScoreBadge: !!document.querySelector('#qaList .qa-item:last-child .qs.noscore'),
  stageChips: document.querySelectorAll('#qaList .qstage').length,
  qaItems: document.querySelectorAll('#qaList .qa-item').length
}));
log('flow report', JSON.stringify(flowInfo));
check('formal flow recorded', !!flowInfo.flow && flowInfo.flow.length === 3 && flowInfo.firstStage === 'intro' && flowInfo.lastStage === 'reverse' && flowInfo.flowTotal === 6 && flowInfo.total === 5);
check('reverse answered by interviewer', flowInfo.revAnswer.length > 5 && flowInfo.noScoreBadge);
check('report stage chips', flowInfo.stageChips === flowInfo.qaItems && flowInfo.qaItems === 6);
const repTagsTxt = await p.evaluate(() => document.querySelector('#repTags').textContent);
check('report voice tag', repTagsTxt.includes('音色'));
await p.screenshot({ path: SHOTS + '06-report.png', fullPage: true });

/* 逐题复盘展开（含追问块；首项为自我介绍，第二项起为核心题） */
await p.click('#qaList .qa-item:nth-child(2) .qa-head');
const qaOpen = await p.evaluate(() => ({
  open: document.querySelector('#qaList .qa-item:nth-child(2)').classList.contains('open'),
  followSecs: document.querySelectorAll('#qaList .qa-item.open .qa-sec').length
}));
log('qa accordion', JSON.stringify(qaOpen));
const qaScene = await p.evaluate(() => document.querySelector('#qaList .qa-item.open').textContent.includes('场景锚点'));
check('qa scene anchor section', qaOpen.open && qaScene);

/* 导出（v11：自包含 HTML，双击可打开；校验下载名与 MIME，不真正落盘） */
const expInfo = await p.evaluate(() => {
  let dl = null, type = null; const oc = URL.createObjectURL;
  URL.createObjectURL = b => { type = b.type; return oc.call(URL, b); };
  const ck = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { dl = this.download; };
  exportReport(); URL.createObjectURL = oc; HTMLAnchorElement.prototype.click = ck;
  return { dl, type };
});
log('export', JSON.stringify(expInfo));
check('v11 导出HTML可打开', /\.html$/.test(expInfo.dl || '') && /text\/html/.test(expInfo.type || ''));

/* ============ 记录管理 ============ */
await p.click('[data-nav="records"]');
await p.waitForSelector('#view-records.active');
const recCount0 = await p.evaluate(() => document.querySelectorAll('#recList .rec-row').length);
await p.type('#recSearch', 'RAG', { delay: 10 });
await sleep(200);
const searchN = await p.evaluate(() => document.querySelectorAll('#recList .rec-row').length);
await p.evaluate(() => { document.querySelector('#recSearch').value = ''; state.recQuery = ''; renderRecords(); });
await p.select('#recFilter', 'appdev');
await sleep(150);
const filterN = await p.evaluate(() => document.querySelectorAll('#recList .rec-row').length);
await p.select('#recFilter', '');
await p.select('#recSort', 'high');
await sleep(150);
const sortedScores = await p.evaluate(() => [...document.querySelectorAll('#recList .rec-row .sc')].map(e => +e.textContent));
const sortOk = sortedScores.every((v, i) => i === 0 || sortedScores[i - 1] >= v);
log('records', JSON.stringify({ recCount0, searchN, filterN, sortedScores, sortOk }));
await p.screenshot({ path: SHOTS + '07-records.png', fullPage: true });

/* 抽屉 */
await p.click('#recList .rec-row .act-view');
await p.waitForSelector('#drawer.show');
await sleep(450);
const drawerOk = await p.evaluate(() => document.querySelectorAll('#drawerBody .d-dim').length);
log('drawer dims:', drawerOk);
await p.screenshot({ path: SHOTS + '08-drawer.png' });
await p.click('#drawerClose');
await sleep(450);

/* 删除 + 撤销 */
await p.click('#recList .rec-row .act-del');
await sleep(300);
const afterDel = await p.evaluate(() => state.records.length);
await p.click('.toast .undo');
await sleep(300);
const afterUndo = await p.evaluate(() => state.records.length);
log('delete/undo', JSON.stringify({ recCount0, afterDel, afterUndo }));

/* ============ 移动端 + 仅业务追问 + 提前结束 + 不限时 ============ */
const m = await newPage(390, 844);
await m.goto(FILE, { waitUntil: 'networkidle0' });
await m.waitForSelector('#statCards .stat');
const mOverflow = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
await m.screenshot({ path: SHOTS + '09-mobile-dashboard.png', fullPage: true });
await m.click('[data-nav="setup"]');
await m.evaluate(() => { document.querySelector('#segTime [data-v="0"]').click(); document.querySelector('#swFollow').click(); });
await m.click('#soundBtn');
await m.click('#startInterview');
await waitAnswering(m, 40000);
const mRoom = await m.evaluate(() => ({
  overflow: document.documentElement.scrollWidth - window.innerWidth,
  timer: document.querySelector('#timerVal').textContent,
  stageH: document.querySelector('#stage').offsetHeight,
  submitVisible: (() => { const r = document.querySelector('#submitAnswer').getBoundingClientRect(); return r.width > 0; })()
}));
log('mobile room', JSON.stringify(mRoom));
await m.screenshot({ path: SHOTS + '10-mobile-interview.png', fullPage: true });
/* 不限时计时应递增 */
await sleep(2200);
const mTimer2 = await m.evaluate(() => document.querySelector('#timerVal').textContent);
log('unlimited timer ticks:', mRoom.timer, '->', mTimer2);
/* 技术追问关闭时，业务追问仍应触发（首环节自我介绍先作答） */
await m.type('#answerInput', ANSWER, { delay: 2 });
await m.click('#submitAnswer');
await waitAnswering(m, 40000);
await m.type('#answerInput', await coreAnswer(m), { delay: 2 });
await m.click('#submitAnswer');
await m.waitForFunction(() => state.view === 'report' || (state.session && state.session.followStage === 2), { timeout: 30000 });
const mBiz = await m.evaluate(() => ({ stage: state.session && state.session.followStage, kind: document.querySelector('#qFollowKind').textContent }));
log('mobile biz-only chain', JSON.stringify(mBiz));
check('mobile biz-only label', mBiz.stage === 2 && mBiz.kind.startsWith('业务追问'));
await m.screenshot({ path: SHOTS + '10b-mobile-biz-followup.png', fullPage: true });
/* 导航离开 → 确认弹窗 → 提前结束生成报告 */
await m.click('[data-nav="dashboard"]');
await m.waitForSelector('#modal.show');
await m.screenshot({ path: SHOTS + '11-mobile-modal.png' });
await m.click('#modalOk');
await m.waitForFunction(() => state.view === 'dashboard' || state.view === 'report', { timeout: 20000 });
const mReport = await m.evaluate(() => ({
  view: state.view,
  early: state.records[0].early,
  score: state.records[0].score,
  sessionCleared: state.session === null,
  overflow: document.documentElement.scrollWidth - window.innerWidth
}));
log('mobile early-end', JSON.stringify(mReport));
await m.screenshot({ path: SHOTS + '12-mobile-after-end.png', fullPage: true });

/* 重复进入面试间，确认无重复循环/监听器 */
await m.evaluate(() => { Object.assign(state.setup, { count: 4, time: 120, follow: false, biz: false }); });
await m.click('[data-nav="setup"]');
await m.click('#startInterview');
await waitAnswering(m, 40000);
const loops = await m.evaluate(() => ({ wave: !!waveRAF, blink: !!blinkTO, hud: !!hudIV, timer: !!(state.session && state.session.timerIV) }));
log('second run loops', JSON.stringify(loops));
await m.evaluate(() => finishInterview(true));
await m.waitForSelector('#view-report.active');
log('second run finished ok');

/* ============ HR 综合面试轨道 ============ */
const HR_ANSWER = '我的背景是计算机专业，主线一直围绕大模型应用项目，成果上把客服一次解决率量化提升了十二个点，与这个岗位非常匹配。离职原因客观：业务收缩，我更看重成长空间与团队氛围，希望稳定深耕三年，规划是先独当一面再带小团队。我的动机很明确：认可贵司业务方向，愿意长期投入。协作上我习惯先对齐目标再摆证据，尊重决策并全力执行，事后复盘沉淀机制，对结果负责。缺点是有时过于追求细节，我正用优先级取舍和复盘改进行动来改进，同事评价我抗压、可靠、重视团队价值。';
const HR_FU = '补充一下：我离开是因为成长空间受限，而非团队问题；未来三年规划与岗位路径一致，看重稳定与动机匹配，遇到分歧先沟通对齐、用证据复盘，对结果负责，也会持续自省改进，珍惜团队协作的价值。';
const h = await newPage(1280, 800);
await h.goto(FILE, { waitUntil: 'networkidle0' });
await h.waitForSelector('#statCards .stat');
await h.click('[data-nav="setup"]');
await h.waitForSelector('#view-setup.active #setupRoles [data-role="hr"]');
await h.evaluate(() => {
  document.querySelector('#setupRoles [data-role="hr"]').click();
  document.querySelector('#segCount [data-v="4"]').click();
  document.querySelector('#segTime [data-v="0"]').click();
});
await h.click('#soundBtn');
await h.evaluate(() => { Math.random = () => 0.2; });
await h.click('#startInterview');
await waitAnswering(h, 40000);
const hrRoom = await h.evaluate(() => ({
  role: state.session.role,
  sceneHidden: !document.querySelector('#qScene').classList.contains('show'),
  layerHidden: !document.querySelector('#qLayer').classList.contains('show'),
  roleLb: document.querySelector('#qRoleLb').textContent
}));
log('hr room', JSON.stringify(hrRoom));
check('hr no scene anchor', hrRoom.role === 'hr' && hrRoom.sceneHidden && hrRoom.layerHidden);
let hrBizKind = '';
await h.type('#answerInput', HR_ANSWER, { delay: 2 });
await h.click('#submitAnswer');
for (let guard = 0; guard < 24; guard++) {
  await waitAnswering(h);
  if (await view(h) === 'report') break;
  const st = await h.evaluate(() => state.session.followStage);
  if (st === 2) hrBizKind = await h.evaluate(() => document.querySelector('#qFollowKind').textContent);
  await h.type('#answerInput', st === 0 ? HR_ANSWER : HR_FU, { delay: 2 });
  await h.click('#submitAnswer');
  await sleep(350);
}
await h.waitForSelector('#view-report.active', { timeout: 60000 });
await sleep(1200);
const hrReport = await h.evaluate(() => ({
  role: state.records[0].role,
  dimTxt: document.querySelector('#dimRows').textContent,
  verdict: document.querySelector('#repVerdict').textContent.slice(0, 40)
}));
log('hr report', JSON.stringify(hrReport), 'bizKind:', hrBizKind);
check('hr biz label 综合追问', hrBizKind.startsWith('综合追问'));
check('hr dim 动机稳定', hrReport.role === 'hr' && hrReport.dimTxt.includes('动机稳定'));
await h.screenshot({ path: SHOTS + '13-hr-report.png', fullPage: true });

/* ============ AI 算法工程师轨道（v9 新增） ============ */
const a = await newPage(1280, 800);
await a.goto(FILE, { waitUntil: 'networkidle0' });
await a.waitForSelector('#statCards .stat');
/* 抽题契约 + 校招题池向上借档修复（REA 追踪 lv 过滤后运行时验证） */
const algoPick = await a.evaluate(() => {
  Object.assign(state.setup, { useResume: false });
  const l1 = pickQuestions('algo', 1, 5);
  const l2 = pickQuestions('algo', 2, 6);
  const l3 = pickQuestions('algo', 3, 6);
  const agentL1 = pickQuestions('agent', 1, 5);
  const hrL1 = pickQuestions('hr', 1, 4);
  const contract = qs => ({
    n: qs.length,
    oneMark: qs.every(q => (q.q.match(/？/g) || []).length <= 1),
    bizShort: qs.every(q => !q.fuBiz || q.fuBiz.length <= 20),
    backNoMark: qs.every(q => !q.back || !q.back.includes('？')),
    fields: qs.every(q => q.kw.length >= 3 && q.pts.length >= 3 && q.fu && q.fuBiz),
    scene5: qs.filter(q => q.scene).every(q => q.scene.split('｜').length === 5),
    focus: qs.every(q => !!q.focus),
    baked: qs.every(q => VOICE_ASSETS[txtKey(q.q)] && VOICE_ASSETS[txtKey(q.fu)] && VOICE_ASSETS[txtKey(q.fuBiz)] && (!q.back || VOICE_ASSETS[txtKey(q.back)]))
  });
  return {
    l1: contract(l1), l2: contract(l2), l3: contract(l3),
    l1n: l1.length, agentL1n: agentL1.length, hrL1n: hrL1.length,
    l1lv: l1.every(q => q.lv <= 2), l2deep: l2.some(q => (q.L || 0) >= 5), l3deep: l3.some(q => (q.L || 0) >= 5),
    l2focusDiv: new Set(l2.map(q => q.focus)).size >= 4,
    introBaked: !!VOICE_ASSETS[txtKey(INTRO_Q.algo)],
    focusAligned: Object.entries(BANK).every(([r, arr]) => arr.length === BANK_FOCUS[r].length),
    filterOpt: !!document.querySelector('#recFilter option[value="algo"]'),
    roleCards: document.querySelectorAll('#roleGrid .role-card').length
  };
});
log('algo pick', JSON.stringify(algoPick));
check('algo level1 full count (borrow fix)', algoPick.l1n === 5 && algoPick.agentL1n === 5 && algoPick.hrL1n === 4);
check('algo level1 borrows <=lv2', algoPick.l1lv);
check('algo contracts', algoPick.l1.oneMark && algoPick.l2.oneMark && algoPick.l3.oneMark && algoPick.l2.bizShort && algoPick.l3.fields && algoPick.l2.scene5 && algoPick.l3.focus);
check('algo deep layers', algoPick.l2deep && algoPick.l3deep);
check('algo focus diversity', algoPick.l2focusDiv);
check('algo lines baked', algoPick.l1.baked && algoPick.l2.baked && algoPick.l3.baked && algoPick.introBaked);
check('focus arrays aligned', algoPick.focusAligned);
check('algo filter option + 5 cards', algoPick.filterOpt && algoPick.roleCards === 5);
/* 完整面试流程：algo 轨 + 沈严压力型 */
await a.click('[data-nav="setup"]');
await a.waitForSelector('#view-setup.active #setupRoles [data-role="algo"]');
await a.evaluate(() => {
  document.querySelector('#setupRoles [data-role="algo"]').click();
  document.querySelector('#setupPersonas [data-p="shen"]').click();
  document.querySelector('#segLevel [data-v="2"]').click();
  document.querySelector('#segCount [data-v="4"]').click();
  document.querySelector('#segTime [data-v="0"]').click();
});
await a.click('#soundBtn');
await a.evaluate(() => { Math.random = () => 0.2; });
await a.click('#startInterview');
await waitAnswering(a, 40000);
const algoRoom = await a.evaluate(() => ({
  role: state.session.role,
  roleLb: document.querySelector('#qRoleLb').textContent,
  intro: document.querySelector('#qText').textContent.slice(0, 20)
}));
log('algo room', JSON.stringify(algoRoom));
check('algo intro + label', algoRoom.role === 'algo' && algoRoom.roleLb.includes('AI算法') && algoRoom.intro.includes('自我介绍'));
const ALGO_ANSWER = '首先从原理层面：LoRA 冻结主干、用 BA 低秩旁路近似权重更新，B 初始化为零保证起点无扰动，rank 与 alpha 决定容量。其次工程上我用 QLoRA 4bit 量化把 7B 微调塞进单卡，配合梯度检查点与 ZeRO-2 控制显存，profiler 实测校验显存账。最后落到业务：微调后任务准确率提升六个百分点且通用能力遗忘评测达标，单卡成本下降，灰度上线带回归集验证。综上，关键在于机制、资源约束与业务验收的闭环。';
let aTech = false, aBiz = false, aScene = false, aLayer = false;
await a.type('#answerInput', ALGO_ANSWER, { delay: 2 });
await a.click('#submitAnswer');
for (let guard = 0; guard < 24; guard++) {
  await waitAnswering(a);
  if (await view(a) === 'report') break;
  const st = await a.evaluate(() => ({ stage: state.session.followStage, ps: state.session.questions[state.session.idx].stage, scene: document.querySelector('#qScene').classList.contains('show'), layer: document.querySelector('#qLayer').textContent, kind: document.querySelector('#qFollowKind').textContent }));
  if (st.ps === 'tech' && st.scene) aScene = true;
  if (st.ps === 'tech' && /^L[1-6]/.test(st.layer)) aLayer = true;
  if (st.stage === 1) aTech = st.kind.startsWith('追问·技术');
  if (st.stage === 2) aBiz = st.kind.startsWith('业务追问');
  await a.type('#answerInput', st.stage === 0 ? await coreAnswer(a) : FU_ANSWER, { delay: 2 });
  await a.click('#submitAnswer');
  await sleep(350);
}
await a.waitForSelector('#view-report.active', { timeout: 60000 });
await sleep(1200);
const algoReport = await a.evaluate(() => ({
  role: state.records[0].role,
  dimRows: document.querySelectorAll('#dimRows .dim-row').length,
  bizDim: state.records[0].dims.biz,
  tags: document.querySelector('#repTags').textContent,
  overflow: document.documentElement.scrollWidth - window.innerWidth
}));
log('algo report', JSON.stringify(algoReport), 'tech:', aTech, 'biz:', aBiz);
check('algo scene + layer anchors', aScene && aLayer);
check('algo follow chain', aTech && aBiz);
check('algo report 7 dims + biz', algoReport.role === 'algo' && algoReport.dimRows === 7 && algoReport.bizDim != null && algoReport.overflow === 0);
await a.screenshot({ path: SHOTS + '13b-algo-report.png', fullPage: true });
await a.close();

/* ============ 离线音色资产：每款语音包独立音频 ============ */
import { readdirSync, existsSync } from 'fs';
const ROOT = __HERE + '/';
const assetKeys = await p.evaluate(() => Object.keys(VOICE_ASSETS));
check('asset manifest >= 356', assetKeys.length >= 356);
const spokenCoverage = await p.evaluate(() => {
  const lines = [];
  const push = x => { if (typeof x === 'string') lines.push(x); };
  Object.values(INTRO_Q).forEach(push); Object.values(FLOW_TRANS).forEach(push);
  Object.values(CLOSING).forEach(push); Object.values(INTERRUPT).forEach(push);
  Object.values(TIMEOUT_LINE).forEach(push); Object.values(SKIP_LINE).forEach(push);
  push(REVERSE_Q); push(VP_SAMPLE);
  REVERSE_ANSWERS.forEach(a => push(a.a)); REVERSE_FALLBACK.forEach(push);
  Object.values(FEEDBACK).forEach(byCtx => Object.values(byCtx).forEach(byBand => Object.values(byBand).forEach(arr => arr.forEach(push))));
  Object.values(BANK).forEach(arr => arr.forEach(q => { push(q.q); push(q.fu); push(q.fuBiz); push(q.back); }));
  RESUME_SPOKEN.forEach(push);
  JD_SPOKEN.forEach(push);
  Object.values(PERSONAS).forEach(x => push(x.greet));
  const miss = lines.filter(t => !VOICE_ASSETS[txtKey(t)]);
  return { n: lines.length, miss: miss.slice(0, 5), missN: miss.length };
});
log('spoken coverage', JSON.stringify(spokenCoverage));
check('every spoken line baked', spokenCoverage.missN === 0 && spokenCoverage.n >= 100);
if (existsSync(ROOT + 'voices')) {
const packDirs = await p.evaluate(() => VOICE_PACKS.map(v => v.id));
let assetCoverage = true;
for (const id of packDirs) {
  const dir = ROOT + 'voices/' + id;
  if (!existsSync(dir)) { assetCoverage = false; continue; }
  const files = new Set(readdirSync(dir).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)));
  if (assetKeys.some(k => !files.has(k))) assetCoverage = false;
}
check('every pack has all baked assets', assetCoverage);
const neutralFiles = new Set(readdirSync(ROOT + 'voices').filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)));
check('neutral fallback covers all assets', assetKeys.every(k => neutralFiles.has(k)));
const vpage = await newPage(1280, 860);
await vpage.goto(FILE, { waitUntil: 'networkidle0' });
await vpage.waitForSelector('#statCards .stat');
await vpage.click('[data-nav="setup"]');
await vpage.waitForSelector('#vpGrid .vp-card');
const timbres = [];
for (const id of ['xiaoxiao', 'yunze', 'yunxia']) {
  await vpage.evaluate(v => { document.querySelector(`#vpGrid .vp-card[data-vp="${v}"]`).scrollIntoView({ block: 'center' }); document.querySelector(`#vpGrid [data-play="${v}"]`).click(); }, id);
  await vpage.waitForFunction(() => assetAudio && !assetAudio.paused && assetAudio.currentTime > 0, { timeout: 10000 }).catch(() => {});
  await sleep(300);
  const s = await vpage.evaluate(() => ({ mode: window.__speakMode, src: window.__speakSrc, rate: assetAudio ? assetAudio.playbackRate : null, pp: assetAudio ? assetAudio.preservesPitch : null, playing: assetAudio ? !assetAudio.paused : false, t: assetAudio ? assetAudio.currentTime : 0 }));
  timbres.push({ id, ...s });
  await vpage.evaluate(() => { const b = document.querySelector('#vpGrid .vp-play.playing'); if (b) b.click(); });
  await sleep(200);
}
log('voice assets', JSON.stringify(timbres));
check('preview uses baked asset', timbres.every(t => t.mode === 'asset' && t.playing && t.t > 0));
check('preview per-pack path', timbres.every((t, i) => t.src.startsWith('voices/' + ['xiaoxiao', 'yunze', 'yunxia'][i] + '/') && t.src.endsWith('.mp3')));
check('varispeed off for baked packs', timbres.every(t => t.rate === 1 && t.pp === false));
check('pack audio paths distinct', new Set(timbres.map(t => t.src.split('/')[1])).size === 3);
} else { log('voice asset file checks skipped: voices/ not present (run scripts/_bake_packs.mjs to bake)'); }
await vpage.screenshot({ path: SHOTS + '14-voice-assets.png', fullPage: true });
/* 情感语音：面试全程（提问/反馈/过渡）必须命中烘焙情感资产，不得回退机械本地引擎 */
await vpage.evaluate(() => { document.querySelector('#vpGrid [data-vp="yunxi"]').click(); Math.random = () => 0.2; });
await vpage.click('#startInterview');
await vpage.waitForFunction(() => state.session && state.session.phase === 'answering', { timeout: 40000 });
await vpage.type('#answerInput', '自我介绍：三年大模型应用开发经验，负责 RAG 知识库项目，把零结果率从 18% 降到 7%，希望深耕 Agent 方向。', { delay: 1 });
await vpage.click('#submitAnswer');
const emoSamples = await vpage.evaluate(async () => {
  const out = [];
  const t0 = Date.now();
  while (Date.now() - t0 < 10000) {
    out.push({ m: window.__speakMode, s: window.__speakSrc });
    await new Promise(r => setTimeout(r, 120));
  }
  return out;
});
const emoSrcs = [...new Set(emoSamples.map(x => x.s).filter(Boolean))];
log('emotion speech', JSON.stringify({ modes: [...new Set(emoSamples.map(x => x.m))], srcs: emoSrcs.length, first: emoSrcs[0] }));
check('interview speech all baked emotion assets', emoSamples.every(x => x.m === 'asset') && emoSrcs.length >= 2);
check('emotion assets use selected pack', emoSrcs.every(s => s.startsWith('voices/yunxi/')));
await vpage.evaluate(() => { if (state.session) state.session.active = false; stopSpeak(); });
await vpage.close();

/* ============ 简历导入 + 简历深挖面试 ============ */
const r = await newPage(1440, 900);
await r.goto(FILE, { waitUntil: 'networkidle0' });
await r.waitForSelector('#statCards .stat');
await r.click('[data-nav="setup"]');
await r.waitForSelector('#resumeDemo');
await r.click('#resumeDemo');
await sleep(400);
const rs = await r.evaluate(() => ({
  name: state.resume && state.resume.name,
  projects: state.resume ? state.resume.projects.map(p => ({ t: p.title, cat: p.cat, tech: p.tech.length, m: p.metrics.length })) : [],
  skills: state.resume ? state.resume.skills.length : 0,
  scene: state.resume && state.resume.scene,
  ls: !!localStorage.getItem('mirrorview_resume_v1'),
  panel: document.querySelectorAll('#resumePanel .rs-proj').length,
  sumTxt: document.querySelector('#sumRows').textContent,
  swOn: document.querySelector('#swResume').classList.contains('on'),
  useResume: state.setup.useResume
}));
log('resume parsed', JSON.stringify(rs));
check('resume name parsed', rs.name === '陈嘉言');
check('resume two projects', rs.projects.length === 2 && rs.projects.every(x => x.tech > 0));
check('resume metrics parsed', rs.projects.some(x => x.m > 0));
check('resume cats detected', rs.projects.some(x => x.cat === 'rag') && rs.projects.some(x => x.cat === 'agent'));
check('resume scene five elements', (rs.scene || '').split('｜').length === 5);
check('resume stored locally', rs.ls && rs.panel === 2 && rs.swOn && rs.useResume);
check('summary has resume row', rs.sumTxt.includes('简历') && rs.sumTxt.includes('陈嘉言'));
/* 解析鲁棒性：无「项目名称」标签 + Markdown 标题 + 日期后缀 */
const messy = await r.evaluate(() => {
  const t = ['李雷', '5 年工作经验 · 本科 · 清华大学', '技能：RAG、vLLM、LangChain、Docker', '### 智能客服系统（2023.01-2024.05）', '负责召回与重排，零结果率从 20% 降到 9%，P95 延迟 800ms', '### 报表取数助手', 'Text2SQL 生成查询，准确率 87%'].join(String.fromCharCode(10));
  const x = parseResume(t);
  return x ? { name: x.name, n: x.projects.length, titles: x.projects.map(p => p.title), years: x.years, edu: x.edu, metrics: x.projects.map(p => p.metrics.length) } : null;
});
log('messy resume', JSON.stringify(messy));
check('messy resume parsed', messy && messy.name === '李雷' && messy.n === 2 && messy.years === 5 && messy.edu === '本科');
check('messy titles cleaned', messy && messy.titles.every(t => !/[（(]/.test(t) && t.length <= 20));
/* 简历深挖抽题契约 */
const rsPick = await r.evaluate(() => {
  Object.assign(state.setup, { role: 'appdev', persona: 'gu', level: 2, count: 6, time: 0, follow: true, biz: true });
  const qs = pickQuestions('appdev', 2, 6);
  return {
    n: qs.length,
    resumeN: qs.filter(q => q.tag === '简历深挖').length,
    firstTags: qs.slice(0, 4).map(q => q.tag),
    deep: qs.some(q => (q.L || 0) >= 5),
    truth: qs.some(q => q.q.includes('指标是怎么统计')),
    oneMark: qs.every(q => (q.q.match(/？/g) || []).length <= 1),
    bizShort: qs.every(q => !q.fuBiz || q.fuBiz.length <= 20),
    backNoMark: qs.every(q => !q.back || !q.back.includes('？')),
    allFields: qs.every(q => q.kw.length >= 3 && q.pts.length >= 3 && q.fu && q.fuBiz && q.back),
    rsFields: qs.filter(q => q.tag === '简历深挖').every(q => q.scene && q.resume && q.resume.title && q.resume.tech.length),
    named: qs.filter(q => q.tag === '简历深挖').every(q => q.q.includes('「' + q.resume.title + '」')),
    focusDiv: new Set(qs.map(q => q.focus)).size >= 5,
    /* v21：简历场次全量锚定真实项目 + 每题简历原文依据 + 整场统一音色（parts 仅作口播分段留档，不再拼接换声） */
    evOk: qs.every(q => q.ev && q.ev.src === 'resume' && q.ev.quote && q.ev.quote.length > 8 && q.ev.project === q.resume.title),
    partsOk: qs.every(q => q.parts && q.parts.length === 3 && q.parts[1] === q.resume.title),
    fuBaked: qs.every(q => VOICE_ASSETS[txtKey(q.fu)] && VOICE_ASSETS[txtKey(q.fuBiz)])
  };
});
log('resume pick', JSON.stringify(rsPick));
check('resume-first picking', rsPick.n === 6 && rsPick.resumeN === 6 && rsPick.firstTags.every(t => t === '简历深挖'));
check('resume deep + truth', rsPick.deep && rsPick.truth);
check('resume prompt contracts', rsPick.oneMark && rsPick.bizShort && rsPick.backNoMark && rsPick.allFields && rsPick.rsFields);
check('resume questions name project', rsPick.named);
check('session focus diversity', rsPick.focusDiv);
check('v21 每题举简历原文依据', rsPick.evOk);
check('v21 整场统一口播分段', rsPick.partsOk && rsPick.fuBaked);
/* 进入面试间 */
await r.click('#soundBtn');
await r.evaluate(() => { Math.random = () => 0.2; });
await r.evaluate(() => { document.querySelector('#setupRoles [data-role="appdev"]').click(); document.querySelector('#segCount [data-v="6"]').click(); document.querySelector('#segTime [data-v="0"]').click(); });
await r.click('#startInterview');
await waitAnswering(r, 40000);
/* 首环节为自我介绍：作答后先消化其追问帧，进入简历深挖首题再断言锚点 */
await r.type('#answerInput', '我叫陈嘉言，三年大模型应用开发经验，负责过 RAG 知识库与智能体编排项目，亮点是把零结果率从 18% 降到 7%，希望继续深耕 Agent 方向。', { delay: 2 });
await r.click('#submitAnswer');
for (let g = 0; g < 6; g++) {
  await waitAnswering(r, 40000);
  const st = await r.evaluate(() => ({ idx: state.session.idx, stage: state.session.followStage }));
  if (st.idx >= 1 && st.stage === 0) break;
  await r.type('#answerInput', FU_ANSWER, { delay: 2 });
  await r.click('#submitAnswer');
}
const rsRoom = await r.evaluate(() => ({
  sessResume: state.session.resume && state.session.resume.name,
  tag: document.querySelector('#qTag').textContent,
  resumeShown: document.querySelector('#qResume').classList.contains('show'),
  resumeTxt: document.querySelector('#qResume').textContent,
  sceneShown: document.querySelector('#qScene').classList.contains('show'),
  layer: document.querySelector('#qLayer').textContent,
  qTxt: document.querySelector('#qText').textContent,
  focusChip: document.querySelector('#qFocus').textContent,
  focusShown: document.querySelector('#qFocus').style.display !== 'none',
  parts: (state.session.questions[state.session.idx].parts || []).length,
  /* v21：简历题的场景锚点取自简历本身（项目名｜类别｜技术栈｜指标），不套题库虚构场景；整场统一音色整句读 */
  stage: state.session.questions[state.session.idx].stage,
  sceneTxt: document.querySelector('#qScene').textContent,
  resumeTitle: (state.session.questions[state.session.idx].resume || {}).title || "",
  evShow: document.querySelector('#qEvidence').classList.contains('show'),
  evTxt: document.querySelector('#qEvidence').textContent,
  ttsOnly: !!state.session.ttsOnly
}));
log('resume room', JSON.stringify(rsRoom));
check('session carries resume', rsRoom.sessResume === '陈嘉言');
check('resume anchor on card', rsRoom.tag === '简历深挖' && rsRoom.resumeShown && rsRoom.resumeTxt.includes('【简历】') && rsRoom.resumeTxt.includes('技术栈'));
check('v21 简历题场景取自简历+举原文依据', rsRoom.stage === 'resume' && rsRoom.sceneShown && rsRoom.sceneTxt.includes(rsRoom.resumeTitle) && rsRoom.evShow && rsRoom.evTxt.includes('简历原文') && rsRoom.evTxt.includes('出处') && rsRoom.evTxt.length > 40);
check('v21 简历题点名项目+整句统一口播', rsRoom.qTxt.includes('「') && rsRoom.qTxt.includes(rsRoom.resumeTitle) && rsRoom.ttsOnly);
check('focus chip visible', rsRoom.focusShown && rsRoom.focusChip.startsWith('侧重 · '));
await r.screenshot({ path: SHOTS + '15-resume-interview.png', fullPage: true });
let rsTech = false, rsBiz = false, rsBack = false;
await r.type('#answerInput', ANSWER, { delay: 2 });
await r.click('#submitAnswer');
for (let guard = 0; guard < 34; guard++) {
  await waitAnswering(r);
  if (await view(r) === 'report') break;
  const st = await r.evaluate(() => ({ stage: state.session.followStage, kind: document.querySelector('#qFollowKind').textContent, txt: document.querySelector('#qFollowText').textContent, sub: document.querySelector('#subText').textContent }));
  if (st.stage === 1) rsTech = st.kind.startsWith('追问·技术') || st.kind.startsWith('追问·语义缺口');
  if (st.stage === 2) { rsBiz = st.kind.startsWith('业务追问'); if (st.txt.length <= 20) rsBack = true; }
  await r.type('#answerInput', st.stage === 0 ? await coreAnswer(r) : FU_ANSWER, { delay: 2 });
  await r.click('#submitAnswer');
  await sleep(320);
}
await r.waitForSelector('#view-report.active', { timeout: 90000 });
await sleep(1200);
const rsReport = await r.evaluate(() => {
  const rec = state.records[0];
  const ri = rec.items.findIndex(i => i.meta && i.meta.resume && i.tag === '简历深挖');
  const rEl = document.querySelectorAll('#qaList .qa-item')[ri];
  if (rEl) rEl.classList.add('open');
  return {
    resume: rec.resume && rec.resume.name,
    tags: document.querySelector('#repTags').textContent,
    metaResume: ri >= 0,
    qaTxt: rEl ? rEl.textContent : '',
    dimRows: document.querySelectorAll('#dimRows .dim-row').length,
    resumeItems: rec.items.filter(i => i.tag === '简历深挖').length,
    focusRep: rEl ? !!rEl.querySelector('.qfocus') : false
  };
});
log('resume report', JSON.stringify({ ...rsReport, qaTxt: rsReport.qaTxt.slice(0, 90) }), 'tech:', rsTech, 'biz:', rsBiz);
check('resume follow chain', rsTech && rsBiz && rsBack);
check('report resume tag', rsReport.tags.includes('简历') && rsReport.resume === '陈嘉言');
check('report resume anchor', rsReport.metaResume && rsReport.qaTxt.includes('简历锚点') && rsReport.qaTxt.includes('场景锚点'));
check('report resume items', rsReport.resumeItems === 6 && rsReport.dimRows === 7);
check('report focus chip', rsReport.focusRep && rsReport.qaTxt.includes('侧重 · '));
await r.screenshot({ path: SHOTS + '16-resume-report.png', fullPage: true });
/* 记录检索 + 抽屉 */
await r.click('[data-nav="records"]');
await r.waitForSelector('#recList .rec-row');
await r.type('#recSearch', '陈嘉言', { delay: 10 });
await sleep(400);
const rsRec = await r.evaluate(() => ({ n: document.querySelectorAll('#recList .rec-row').length }));
await r.click('#recList .rec-row .act-view');
await sleep(400);
const rsDrawer = await r.evaluate(() => document.querySelector('#drawerBody').textContent);
log('resume records', JSON.stringify(rsRec), 'drawer has resume:', rsDrawer.includes('简历'));
check('records searchable by resume', rsRec.n >= 1);
check('drawer shows resume', rsDrawer.includes('简历') && rsDrawer.includes('陈嘉言'));
await r.screenshot({ path: SHOTS + '17-resume-drawer.png' });
await r.evaluate(() => closeDrawer());
/* HR 轨 + 简历 */
await r.click('[data-nav="setup"]');
await r.waitForSelector('#setupRoles [data-role="hr"]');
await r.evaluate(() => { document.querySelector('#setupRoles [data-role="hr"]').click(); document.querySelector('#segCount [data-v="4"]').click(); });
const hrRs = await r.evaluate(() => {
  const qs = pickQuestions('hr', 2, 4);
  const rs = qs.filter(q => q.tag === '简历深挖');
  return {
    resumeN: rs.length, noLayer: rs.every(q => q.L === null && q.scene === null),
    /* v21：HR 经历题同样全量锚定真实项目 + 简历原文依据 + 单问号 + 三段统一口播 */
    named: rs.every(q => q.resume && q.q.includes('「' + q.resume.title + '」')),
    evOk: rs.every(q => q.ev && q.ev.src === 'resume' && q.ev.quote && q.ev.project === q.resume.title),
    partsOk: rs.every(q => q.parts && q.parts.length === 3 && q.parts[1] === q.resume.title),
    oneMark: rs.every(q => (q.q.match(/？/g) || []).length === 1),
    fuBaked: qs.every(q => VOICE_ASSETS[txtKey(q.fu)] && VOICE_ASSETS[txtKey(q.fuBiz)])
  };
});
log('hr resume pick', JSON.stringify(hrRs));
check('hr resume 全量锚定+依据', hrRs.resumeN === 4 && hrRs.noLayer && hrRs.named && hrRs.evOk && hrRs.partsOk && hrRs.oneMark && hrRs.fuBaked);
/* 本机简历库：懒加载 + 按人分组 + 选取导入 */
await r.evaluate(() => document.querySelector('#resumeLibBtn').click());
await r.waitForFunction(() => document.querySelector('#resumeLibWrap').style.display === 'flex', { timeout: 30000 });
const libPick = await r.evaluate(() => {
  const sel = document.querySelector('#resumeLib');
  const entries = (window.RESUME_LIBRARY || []).filter(e => e.text);
  const opt = sel.querySelectorAll('option')[1];
  sel.value = opt.value; sel.dispatchEvent(new Event('change'));
  return { entries: entries.length, options: sel.querySelectorAll('option').length - 1, groups: sel.querySelectorAll('optgroup').length, applied: !!state.resume, useResume: state.setup.useResume };
});
log('resume library', JSON.stringify(libPick));
check('library lazy load + groups', libPick.entries >= 250 && libPick.options === libPick.entries && libPick.groups >= 40);
check('library pick applies resume', libPick.applied && libPick.useResume);
/* 清除简历 → 回到标准题库 */
await r.click('#resumeClear');
await sleep(300);
const cleared = await r.evaluate(() => ({
  resume: state.resume, ls: localStorage.getItem('mirrorview_resume_v1'),
  sumTxt: document.querySelector('#sumRows').textContent,
  swDisabled: document.querySelector('#swResume').classList.contains('disabled'),
  qs: pickQuestions('appdev', 2, 4).every(q => q.tag !== '简历深挖')
}));
log('resume cleared', JSON.stringify(cleared));
check('resume cleared locally', cleared.resume === null && cleared.ls === null && cleared.swDisabled && cleared.qs);
check('summary shows no resume', cleared.sumTxt.includes('未导入'));
/* 粘贴文本通道 */
await r.click('#resumePasteBtn');
await r.waitForSelector('#resumePasteWrap.show');
await r.evaluate(() => {
  document.querySelector('#resumeText').value = ['王小明', '技能：RAG、Milvus、FastAPI', '项目经历', '企业知识库问答系统', '负责切分与召回，采纳率提升 22%'].join(String.fromCharCode(10));
});
await r.click('#resumeParse');
await sleep(400);
const pasted = await r.evaluate(() => ({ name: state.resume && state.resume.name, n: state.resume ? state.resume.projects.length : 0, wrapHidden: !document.querySelector('#resumePasteWrap').classList.contains('show') }));
log('paste channel', JSON.stringify(pasted));
check('paste import works', pasted.name === '王小明' && pasted.n >= 1 && pasted.wrapHidden);
await r.screenshot({ path: SHOTS + '18-resume-paste.png', fullPage: true });
/* 空/过短内容防御 */
const short = await r.evaluate(() => { const before = state.resume.name; document.querySelector('#resumeText').value = '太短'; applyResume('太短', 'x'); return { unchanged: state.resume.name === before, toast: document.querySelector('.toast-wrap').textContent.includes('没解析到') }; });
check('short resume rejected', short.unchanged && short.toast);
/* PDF / Word 上传解析（本地 libs，file:// 离线） */
const accept = await r.evaluate(() => document.querySelector('#resumeFile').accept);
check('accept includes pdf/docx', accept.includes('.pdf') && accept.includes('.docx'));
const upInput = await r.$('#resumeFile');
await upInput.uploadFile(ROOT + 'fixtures/resume.pdf');
await sleep(2500);
const pdfRs = await r.evaluate(() => ({ name: state.resume && state.resume.name, n: state.resume ? state.resume.projects.length : 0, m: state.resume ? state.resume.projects.reduce((a, p) => a + p.metrics.length, 0) : 0, ls: !!localStorage.getItem(RESUME_LS) }));
log('pdf upload', JSON.stringify(pdfRs));
check('pdf upload parsed', pdfRs.name === '周雨桐' && pdfRs.n === 2 && pdfRs.m >= 2 && pdfRs.ls);
await r.evaluate(() => document.querySelector('#resumePanel').scrollIntoView({ block: 'center' }));
await sleep(300);
await r.screenshot({ path: SHOTS + '19-resume-pdf.png' });
await upInput.uploadFile(ROOT + 'fixtures/resume.docx');
await sleep(1800);
const docxRs = await r.evaluate(() => ({ name: state.resume && state.resume.name, n: state.resume ? state.resume.projects.length : 0, cats: state.resume ? state.resume.projects.map(p => p.cat) : [] }));
log('docx upload', JSON.stringify(docxRs));
check('docx upload parsed', docxRs.name === '何俊杰' && docxRs.n === 2);
await r.screenshot({ path: SHOTS + '20-resume-docx.png' });
await upInput.uploadFile(ROOT + 'fixtures/legacy.doc');
await sleep(600);
const docReject = await r.evaluate(() => ({ name: state.resume.name, toast: document.querySelector('.toast-wrap').textContent.includes('另存为') }));
check('legacy .doc rejected with guidance', docReject.name === '何俊杰' && docReject.toast);

log('ERRORS:', errors.length ? JSON.stringify(errors, null, 1) : 'none');
await browser.close();
process.exit(errors.length ? 1 : 0);