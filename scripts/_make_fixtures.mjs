/* 生成简历上传测试夹具：fixtures/resume.pdf（Chrome 打印）、fixtures/resume.docx（最小 OOXML）、fixtures/legacy.doc
   运行：node _make_fixtures.mjs */
import puppeteer from 'puppeteer-core';
import { writeFileSync, mkdirSync } from 'fs';
import JSZip from 'jszip';
mkdirSync('fixtures', { recursive: true });
const pdfLines = [
  '姓名：周雨桐',
  '4 年工作经验 · 本科 · 南京邮电大学',
  '求职意向：AI 大模型应用开发工程师',
  '技能清单',
  'RAG / Milvus / LangChain / FastAPI / vLLM / Prompt 工程 / 幻觉治理',
  '项目经历',
  '项目名称：校园教务知识问答助手',
  '负责检索与生成链路：混合检索 + rerank，切分策略按标题层级；',
  '零结果率从 22% 降到 9%，采纳率提升 18%。',
  '项目名称：教务报表取数 Agent',
  'Text2SQL + 权限隔离，函数调用失败重试上限 2 次；',
  '取数准确率 96%，人工复核率下降 31%。'
];
const html = '<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:"Microsoft YaHei",sans-serif;font-size:12px;line-height:1.8;margin:48px}div{margin:0}</style></head><body>'
  + pdfLines.map(l => '<div>' + l + '</div>').join('') + '</body></html>';
const browser = await puppeteer.launch({ executablePath: (process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'), headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setContent(html, { waitUntil: 'load' });
await page.pdf({ path: 'fixtures/resume.pdf', format: 'A4', printBackground: false });
/* v37.4：JD 上传探针夹具（PDF 版岗位描述，走与简历相同的解析组件下载链路） */
const jdLines = [
  '岗位名称：AI 大模型应用开发工程师',
  '岗位职责',
  '1. 负责 RAG 检索增强链路的设计与落地，优化切分与召回策略；',
  '2. 负责 Agent 工具调用编排与失败兜底机制建设；',
  '3. 跟踪推理服务性能，推动延迟与成本优化。',
  '任职要求',
  '1. 本科及以上学历，3 年以上后端或算法工程经验；',
  '2. 必须熟悉 RAG 与 Milvus 向量库，精通 Python；',
  '3. 熟悉 LangChain / FastAPI / vLLM 者优先。'
];
const jdHtml = '<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:"Microsoft YaHei",sans-serif;font-size:12px;line-height:1.8;margin:48px}div{margin:0}</style></head><body>'
  + jdLines.map(l => '<div>' + l + '</div>').join('') + '</body></html>';
await page.setContent(jdHtml, { waitUntil: 'load' });
await page.pdf({ path: 'fixtures/jd.pdf', format: 'A4', printBackground: false });
await browser.close();
const docxLines = [
  '姓名：何俊杰',
  '硕士 · 5 年开发经验 · 合肥工业大学',
  '专业技能',
  'Agent / LangChain / Redis / Docker / Kubernetes / vLLM / 监控告警',
  '项目经历',
  '项目名称：售后工单智能体平台',
  '规划-工具调用-观察循环，工具失败兜底与人工接管；',
  '误操作率 0.4%，一次解决率提升 26%。',
  '项目名称：推理服务网关',
  'vLLM 部署 + KV Cache 复用，灰度与回滚；',
  'P95 延迟 800 ms，Token 成本下降 35%。'
];
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const zip = new JSZip();
zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
zip.folder('_rels').file('.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
zip.folder('word').file('document.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'
  + docxLines.map(l => '<w:p><w:r><w:t xml:space="preserve">' + esc(l) + '</w:t></w:r></w:p>').join('')
  + '<w:sectPr/></w:body></w:document>');
writeFileSync('fixtures/resume.docx', await zip.generateAsync({ type: 'nodebuffer' }));
writeFileSync('fixtures/legacy.doc', 'legacy binary placeholder');
console.log('fixtures ok: resume.pdf / resume.docx / legacy.doc');