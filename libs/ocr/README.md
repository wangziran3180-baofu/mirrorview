# 本地 OCR 引擎（按需懒加载）

面镜 v23 的图片 / 扫描件识别使用 Tesseract.js，全部资产本地化部署于本目录，识别在浏览器本机完成，**不上传任何文件**。仅在 http/https 语境（在线版 / 本地服务）启用；file:// 双击离线版受浏览器 Worker/fetch 限制，会诚实提示改用在线版或粘贴文本。

## 组件与许可

| 文件 | 来源 | 许可 |
| --- | --- | --- |
| `tesseract.min.js` / `worker.min.js` | tesseract.js v5.1.1（https://github.com/naptha/tesseract.js） | Apache-2.0 |
| `tesseract-core*.wasm.js` / `tesseract-core*.wasm` | tesseract.js-core v5.1.0（https://github.com/naptha/tesseract.js-core） | Apache-2.0 |
| `lang/chi_sim.traineddata.gz` | tessdata_fast 简体中文（tesseract-ocr/tessdata_fast，gzip 1.72MB） | Apache-2.0 |
| `lang/eng.traineddata.gz` | tessdata_fast 英文（tesseract-ocr/tessdata_fast，gzip 1.96MB） | Apache-2.0 |

许可证文本见 `TESSERACT_LICENSE.txt`、`CORE_LICENSE.txt`。Tesseract 引擎本体版权归 Google 及贡献者，Apache-2.0。

## v32.1 卡顿治理（2026-11-25）

- 语言包由 tessdata 4.0.0 标准版（gz 合计 31.1MB）换为 tessdata_fast（gz 合计 3.68MB，约 1/8.4）：公网隧道/弱移动网首载从数分钟降到数秒；旧标准版归档于 `.shots/ocr_legacy/`（不部署）。
- 主线程预下载语言包并流式上报字节进度（`ocrPrefetchLang`），写入浏览器 HTTP 缓存；Worker 随后以 ETag/304 复用缓存 body，不重复传输。
- 停滞 watchdog：`OCR_STALL_MS`（默认 45s）内无字节/无 logger 事件即 abort；预下载自动重试一次，Worker 级超时清理迟到 Worker，`ocrRecognize` 对 Worker 级超时再自动重试一次；最终失败给出可操作错误（检查网络重试 / 改粘贴文本），绝不无限等待。
- 进度浮层分段真实进度：引擎 0–10 / 语言包 10–90（字节驱动）/ 准备 90–95 / 识别 95–100；同阶段单调不回退（多页识别不回跳）。

## 加载路径

`createWorker('chi_sim+eng', 1, { workerPath, corePath, langPath })` 全部指向本目录的绝对 URL（基于 `document.baseURI` 解析），主线程与 Worker 内 `importScripts`/`fetch` 解析一致。引擎与语言包按需加载，不进入 Service Worker 应用壳预缓存；首次使用后由静态缓存策略缓存以便离线复用。

## 隐私

OCR 仅处理用户主动上传的图片 / 扫描件，识别结果与简历一样只保存在本机浏览器 localStorage，不写入 dist 之外的任何持久层，不随公网部署携带任何用户简历数据。