# 第三方组件与许可声明 / Third-Party Notices

面镜 MirrorView 的原创代码以 MIT 许可发布（见 LICENSE）。以下第三方组件随仓库分发或作为构建工具使用，各自保留原许可。

## 一、随仓库分发的运行时组件（libs/ 与 vendor/）

| 组件 | 许可 | 版权方 | 用途 | 许可文件 |
|---|---|---|---|---|
| pdf.js | Apache-2.0 | Mozilla Foundation | PDF 简历解析 | `libs/LICENSE-pdfjs.txt` |
| mammoth.js | BSD-2-Clause | Michael Williamson | Word(.docx) 简历解析 | `libs/LICENSE-mammoth.txt` |
| Tesseract.js | Apache-2.0 | Tesseract.js contributors | 图片/扫描件 OCR | `libs/ocr/TESSERACT_LICENSE.txt` |
| Tesseract core (wasm) | Apache-2.0 | Tesseract OCR contributors | OCR 引擎内核 | `libs/ocr/CORE_LICENSE.txt` |
| jieba 分词词典 | MIT | Sun Junyi (2013) | 中文分词 | `libs/seg/LICENSE-jieba.txt` |
| OpenCC 繁简词典 | Apache-2.0 | BYVoid / OpenCC contributors | 繁简归一 | `libs/opencc/LICENSE-OpenCC.txt` |
| opencc-js | MIT | nk2028 Project (2020-2021) | 词典 JSON 分发格式 | `libs/opencc/LICENSE-opencc-js.txt` |
| transformers.js | Apache-2.0 | Hugging Face | 浏览器端向量推理运行时 | `libs/transformers/LICENSE` |
| paraphrase-multilingual-MiniLM-L12-v2 (ONNX) | Apache-2.0 | sentence-transformers 原创；Xenova ONNX 转换 | 深度语义向量模型（Git LFS） | `libs/models/paraphrase-multilingual-MiniLM-L12-v2/README.md` |
| ONNX Runtime Web (wasm) | MIT | Microsoft Corporation | 模型推理后端 | `libs/ort/LICENSE-ort.txt` |
| React Bits（AnimatedList / CountUp 移植） | MIT + Commons Clause | React Bits contributors | 界面动效组件（原生移植，保留声明） | `vendor/react-bits/LICENSE.md` |
| Ant Design（设计令牌） | MIT | Ant Design contributors | 企业级设计令牌参考 | `vendor/ant-design/LICENSE` |
| Arco Design（设计令牌） | MIT | Arco Design contributors | 设计令牌参考 | `vendor/arco-design/LICENSE` |
| Carbon（设计令牌） | Apache-2.0 | IBM | 设计令牌参考 | `vendor/carbon/LICENSE` |
| Primer CSS（设计令牌） | MIT | GitHub | 设计令牌参考 | `vendor/primer-css/LICENSE` |

**Commons Clause 提示**：React Bits 组件附带 Commons Clause 条件——不得将该组件本身作为商业产品单独销售（"Sell"）。面镜作为整体练习软件使用这些组件不受影响，但再分发时请保留该条件。

## 二、机制参考（仅借鉴思路，未复制代码）

以下开源项目对本产品的功能设计有启发，仓库中**不包含**它们的代码：

- **PaddleOCR**（Apache-2.0）：OCR 管线与进度治理机制
- **JadeAI**（Apache-2.0）：简历优化模块机制（代码内已注明出处）
- **AIHawk**（MIT）：求职自动化机制（未嵌入自动投递/表单填写功能）
- **ai-job-search**（MIT）、**MLflow**（Apache-2.0）：简历评测与评测体系机制
- **JustHireMe**（AGPL-3.0）、**open-resume**（AGPL-3.0）：仅机制参考，全部为原创实现，未复制任何代码
- **career-ops / job-search-pilot**：求职全流程六原则（证据先于表达、按岗位组织、硬条件一票否决、申请前先审核、结果回流校准、不替用户执行敏感动作）

## 三、构建/测试工具（不随仓库分发，使用者自行安装）

| 工具 | 许可 | 用途 |
|---|---|---|
| edge-tts | GPL-3.0 | 情感语音离线烘焙（`pip install edge-tts`；仓库脚本仅 import 调用，未包含其代码） |
| @breezystack/lamejs / lamejs | LGPL-3.0 | 烘焙管线 MP3 编码（npm 安装） |
| JSZip | MIT / GPLv3 双许可 | 构建脚本压缩 |
| puppeteer-core | Apache-2.0 | 回归测试与视觉验证 |

## 四、内容来源

- 题库「真实案例」批次（42 题）来自公开面经检索摘要的考点提炼，题目内标注出处链接；未搬运受保护原文整段。
- 情感语音资产由 Edge 神经音色离线合成（烘焙脚本见 `scripts/`），音频为生成产物。