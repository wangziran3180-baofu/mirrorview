# 面镜 MirrorView

**带数字人面试官的模拟面试练习软件** —— 面向求职者的离线优先单文件 Web 应用。上传简历，选一位数字人面试官，来一场贴着你的真实项目问的模拟面试；答完拿到七维语义评分、相对评级和可回溯的复盘报告。

> 当前版本：v37-10 · 单文件 SPA（`index.html` ≈ 1.8MB）· PWA 离线可用 · **简历数据不出本机**

## 📸 界面预览

| 工作台（桌面） | 面试题库 | 移动端 |
|---|---|---|
| ![工作台](docs/screenshots/dashboard-desktop.png) | ![题库](docs/screenshots/bank-desktop.png) | ![移动端](docs/screenshots/dashboard-mobile.png) |

## ✨ 功能亮点

- **4 位数字人面试官**：林岚（亲和引导型）、沈严（严格压力型）、顾衡（资深技术型）、苏玥（资深业务型），各有独立人设、开场白与追问风格
- **10 款情感语音包**：Edge 神经音色离线烘焙，按语句情感注入 prosody（高兴/严肃/鼓励…），整场一个声音，读项目名不换声
- **5 条练习轨道**：Agent 开发 / 全栈开发 / AI 应用开发（RAG）/ AI 算法工程师 / HR 面
- **1072 题题库**：含 42 道「真实案例」题（公开面经考点提炼，出处链接可见）；跨场去重 + 侧重点轮换
- **简历 × JD 匹配引擎**：PDF / Word / 图片扫描件（本地 OCR）解析简历；语义匹配（jieba 分词 + OpenCC 繁简归一 + MiniLM 向量，全部本地推理）；逐字证据可回溯，反幻觉护栏
- **简历锚定出题**：有简历时所有计分题锚定你的真实项目，逐题举原文依据；无简历才抽题库，绝不虚构经历
- **正式面试流程**：自我介绍 → 项目深挖 → 双层追问链（技术 + 业务洞察）→ 反问环节 → 结束致辞；支持语音作答
- **七维语义评分**：按实质而非字面/字数计分，同义近义讲透应命中，堆砌封顶；评级为同岗位同级候选人相对位置（优秀/良好/中等/待提升），思考链可见
- **求职全流程**：八阶段台账 + 单岗决策 + 反馈回流；简历优化模块；个性化学习路径；每日职场情报
- **PWA**：可安装、离线可用、版本自动更新

## 🚀 快速开始

需要 [Git LFS](https://git-lfs.com/)（语义模型 118MB 走 LFS 分发）：

```bash
git lfs install
git clone https://github.com/wangziran3180-baofu/mirrorview.git
cd mirrorview

# 任选一个静态服务器（必须走 HTTP，不要直接双击 file:// 打开）
npx serve .                 # 或 python -m http.server 8000
```

浏览器打开 `http://localhost:3000`（serve 默认端口）或 `http://localhost:8000`。

> 未安装 Git LFS 时克隆到的模型文件是指针文本：除「深度语义」开关外的全部功能照常可用。

### 关于语音资产（voices/，约 1.4GB，不在仓库内）

烘焙语音体积过大不进 git。**缺语音文件时应用自动降级为浏览器 TTS**（`speechSynthesis`），功能完整，只是没有情感音色差异。要恢复 10 款情感语音包，本地烘焙：

```bash
pip install edge-tts aiohttp certifi
npm install
node scripts/_extract_corpus.mjs     # 从 index.html 抽取全部口播语句 → .shots/corpus.json
python scripts/_bake_edge.py         # Edge 神经音色 × 情感 prosody → voices/{pack}/{key}.mp3（支持断点续跑）
```

烘焙需要网络（调用 Edge TTS 服务），全量约数小时；`--smoke` 可先小批量验证。

## 🧪 测试

```bash
npm install
node test.mjs        # 全量回归（需要本机 Chrome；可用 CHROME_PATH 环境变量指定路径）
node visual.mjs      # 视觉验证截图 → .shots/
```

语音文件级断言在 `voices/` 不存在时自动跳过（其余断言照常执行）。

## 📁 目录结构

```
index.html            # 应用本体（单文件 SPA：界面/引擎/题库/语料清单）
sw.js                 # Service Worker（壳预缓存 + 音频按需 cache-first）
manifest.webmanifest  # PWA 清单
icons/                # PWA 图标
libs/                 # 第三方运行时（pdf.js/mammoth/Tesseract/jieba/OpenCC/transformers.js/ONNX 模型）
vendor/               # 设计令牌与动效组件（含各自许可）
fixtures/             # 合成测试简历/JD（非真实个人数据）
scripts/              # 构建/烘焙/图标/夹具管线
test.mjs visual.mjs   # 回归与视觉验证
```

## 🔒 隐私设计

- 简历解析、OCR、语义向量推理**全部在浏览器本地完成**，不上传任何服务器
- 真实简历数据永不进入仓库与部署产物（`resumes/` 在 .gitignore 中排除）
- 练习记录存浏览器本地存储，可导出独立 HTML 复盘报告

## 📄 许可

原创代码 [MIT](LICENSE)。第三方组件保留各自许可，详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)（其中 React Bits 组件附带 Commons Clause 条件）。

## ⚠️ 免责声明

面镜是**练习辅助工具**：评分与评级为本地语义估算，不构成对真实面试结果或 offer 的承诺。题库「真实案例」为公开面经的考点提炼与再命题，出处见题目内链接。