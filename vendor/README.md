# vendor/ — 许可证干净的设计参考拉取（v16 企业克制风格）

> 拉取日期：**2026-11-19**
> 用途：面镜 MirrorView v16 视觉升级（Ant Design / 北森式中国 HR 控制台风格）的**令牌数值与构图比例参考**。
> 风格红线：不做极光渐变、粒子、聚光灯描边、3D 倾斜、磁吸按钮、渐变文字、玻璃拟态。

---

## 0. 重要声明（务必阅读）

**本目录仅作设计参考，不随 dist 部署，不对外分发组件本身。**

- 本目录内所有文件均为第三方开源仓库的**只读参考副本**，用于提炼令牌数值（颜色 / 圆角 / 字号 / 间距 / 控件高度）与构图比例（按钮内边距、徽章行高、表格行密度、列表项节奏）。
- 我们**不**把这些仓库的运行时（React / SCSS 编译链 / GSAP / motion）引入产品；面镜是单文件离线 vanilla-JS/CSS SPA，只把**数值与模式**手工移植进自有令牌层。
- 本目录**不**进入构建产物（dist），**不**作为可复用组件包 / 效果包对外销售或再分发。
- 各仓库 LICENSE 已逐字保留在其子目录中，版权归原作者。移植时保留相应版权与许可声明。

---

## 1. 连通性路由（实测）

| 路由 | 结果 |
|---|---|
| 直连 `https://raw.githubusercontent.com/...` | **超时失败**（curl 28，20s 无响应） |
| 镜像 `https://gh-proxy.com/` + 完整 raw URL | **成功（HTTP 200）** —— 所有源码 / LICENSE 下载均走此镜像 |
| 直连 `https://api.github.com/...`（tree / contents 发现路径） | **成功（HTTP 200）** —— 路径发现走直连 API |

- 大仓库的 `git/trees/HEAD?recursive=1` 递归树体积过大（~0.8–1MB），直连 40s 超时只拿到**部分 JSON**；改用**按目录的 `contents` API**（小载荷、秒回）逐层定位真实路径，未猜测 URL。
- GitHub 未认证 API 限额 60 次/小时；本次约用 38 次，剩余约 22 次，未触顶。
- 仅访问公开 raw / API，未绕过任何鉴权或付费墙。
- 下表中「原始 URL」为规范地址；实际下载 = `https://gh-proxy.com/` + 该原始 URL。

---

## 2. 来源清单表

| 来源仓库 | 许可证（已逐字核验） | 拉取日期 | 子目录 | 文件数 / 字节 |
|---|---|---|---|---|
| github.com/primer/css | **MIT**（Copyright 2021 GitHub Inc.） | 2026-11-19 | `primer-css/` | 7 / 21,712 B |
| github.com/DavidHDev/react-bits | **MIT + Commons Clause v1.0**（Copyright 2026 David Haz） | 2026-11-19 | `react-bits/` | 5 / 54,165 B |
| github.com/ant-design/ant-design | **MIT**（Copyright 2015-present Ant UED） | 2026-11-19 | `ant-design/` | 7 / 14,200 B |
| github.com/arco-design/arco-design | **MIT**（Copyright 2021 Bytedance, Inc.） | 2026-11-19 | `arco-design/` | 4 / 38,402 B |
| github.com/carbon-design-system/carbon | **Apache-2.0**（Copyright IBM Corp.） | 2026-11-19 | `carbon/` | 4 / 23,022 B |
| **合计** | — | — | 5 个子目录 | **27 文件 / 151,501 B（≈148 KB，远低于 400KB 上限）** |

### 2.1 逐文件原始 URL 与采纳模式

#### primer/css（分支 `main`）— 框架无关 vanilla CSS，按钮/徽章/表格/令牌的最佳直接参考
| 本地文件 | 原始 URL | 采纳了什么 |
|---|---|---|
| `LICENSE` | https://raw.githubusercontent.com/primer/css/main/LICENSE | MIT 全文保留 |
| `button.scss` | https://raw.githubusercontent.com/primer/css/main/src/buttons/button.scss | 按钮高度/内边距/字号/圆角/过渡曲线（见 §4.6） |
| `label-mixins.scss` | https://raw.githubusercontent.com/primer/css/main/src/labels/mixins.scss | 标签/徽章内边距+行高+胶囊圆角（见 §4.7） |
| `tables.scss` | https://raw.githubusercontent.com/primer/css/main/src/markdown/tables.scss | 表格行密度/边框/斑马纹/等宽数字（见 §4.8） |
| `variables-layout.scss` | https://raw.githubusercontent.com/primer/css/main/src/support/variables/layout.scss | 间距刻度 + 尺寸刻度 + 断点（见 §4.4/§4.10） |
| `variables-typography.scss` | https://raw.githubusercontent.com/primer/css/main/src/support/variables/typography.scss | 字号/字重/行高/字体栈（见 §4.3） |
| `variables-misc.scss` | https://raw.githubusercontent.com/primer/css/main/src/support/variables/misc.scss | 边框宽度 + 圆角刻度（见 §4.2） |

> 注：`src/labels/index.scss` 仅为 `@import` 汇总，真实数值在 `mixins.scss`，故拉取后者。`src/table-object/` 已标记 Deprecated 且只是 `display:table` 布局助手，无行内边距数值，故改用 `markdown/tables.scss` 作为表格行参考。

#### DavidHDev/react-bits（分支 `main`）— 只借「克制动效的参数与数学」，不借运行时
| 本地文件 | 原始 URL | 采纳了什么 |
|---|---|---|
| `LICENSE.md` | https://raw.githubusercontent.com/DavidHDev/react-bits/main/LICENSE.md | MIT + Commons Clause 全文保留（限制见 §3） |
| `CountUp.jsx` | https://raw.githubusercontent.com/DavidHDev/react-bits/main/src/content/TextAnimations/CountUp/CountUp.jsx | 数字滚动：默认 2s、easeOut 曲线、逐位 stagger 0.07、odometer 槽高 1.2em（见 §4.11） |
| `FadeContent.jsx` | https://raw.githubusercontent.com/DavidHDev/react-bits/main/src/content/Animations/FadeContent/FadeContent.jsx | 入场淡入：默认 1s、power2.out、IO threshold 0.1、初始 opacity 0（见 §4.11） |
| `AnimatedList.jsx` | https://raw.githubusercontent.com/DavidHDev/react-bits/main/src/content/Components/AnimatedList/AnimatedList.jsx | 列表逐项 stagger 入场 + 滚动遮罩逻辑（仅借机制） |
| `AnimatedList.css` | https://raw.githubusercontent.com/DavidHDev/react-bits/main/src/content/Components/AnimatedList/AnimatedList.css | 列表项构图比例（gap/内边距/图标块/字号）；**玻璃皮肤明确不采纳**（见 §4.11 警告） |

#### ant-design/ant-design（分支 `master`）— 只借令牌数值，不借 React 运行时
| 本地文件 | 原始 URL | 采纳了什么 |
|---|---|---|
| `LICENSE` | https://raw.githubusercontent.com/ant-design/ant-design/master/LICENSE | MIT 全文保留 |
| `seed.ts` | https://raw.githubusercontent.com/ant-design/ant-design/master/components/theme/themes/seed.ts | 种子令牌：品牌蓝/字号/圆角/4px 网格/控件高/预设色板（见 §4.1–§4.5） |
| `alias.ts` | https://raw.githubusercontent.com/ant-design/ant-design/master/components/theme/util/alias.ts | 别名令牌：字重 600/控件水平内边距/三层阴影/断点（见 §4.9/§4.10） |
| `default-colors.ts` | https://raw.githubusercontent.com/ant-design/ant-design/master/components/theme/themes/default/colors.ts | 中性色 alpha 梯度 + 边框/背景派生比例（见 §4.1） |
| `genFontSizes.ts` | https://raw.githubusercontent.com/ant-design/ant-design/master/components/theme/themes/shared/genFontSizes.ts | 字号生成公式 + 行高公式 (size+8)/size（见 §4.3） |
| `genSizeMapToken.ts` | https://raw.githubusercontent.com/ant-design/ant-design/master/components/theme/themes/shared/genSizeMapToken.ts | 间距/尺寸刻度 4/8/12/16/20/24/32/48（见 §4.4） |
| `genControlHeight.ts` | https://raw.githubusercontent.com/ant-design/ant-design/master/components/theme/themes/shared/genControlHeight.ts | 控件高度 XS16/SM24/默认32/LG40（见 §4.5） |

#### arco-design/arco-design（分支 `main`）— 只借令牌数值（灰阶与我们的墨色高度吻合）
| 本地文件 | 原始 URL | 采纳了什么 |
|---|---|---|
| `LICENSE` | https://raw.githubusercontent.com/arco-design/arco-design/main/LICENSE | MIT 全文保留 |
| `default.less` | https://raw.githubusercontent.com/arco-design/arco-design/main/components/style/theme/default.less | body 字号 14/行高 1.5715/字体栈/动效时长与曲线/z-index（见 §4.3/§4.11） |
| `global.less` | https://raw.githubusercontent.com/arco-design/arco-design/main/components/style/theme/global.less | 圆角/尺寸/间距/字号/字重/阴影/opacity 全量刻度（见 §4.2–§4.9） |
| `colors.less` | https://raw.githubusercontent.com/arco-design/arco-design/main/components/style/theme/color/colors.less | 中性灰阶 gray-1..10 + 品牌蓝 arcoblue-6 + 语义色（见 §4.1） |

#### carbon-design-system/carbon（分支 `main`）— 只借 spacing/radius 令牌
| 本地文件 | 原始 URL | 采纳了什么 |
|---|---|---|
| `LICENSE` | https://raw.githubusercontent.com/carbon-design-system/carbon/main/LICENSE | Apache-2.0 全文保留 |
| `layout.tokens.json` | https://raw.githubusercontent.com/carbon-design-system/carbon/main/packages/layout/tokens/layout.tokens.json | **真实数值源**：spacing 2..160px + border-radius 0/2/4/8/16/24/pill（见 §4.2/§4.4） |
| `_spacing.scss` | https://raw.githubusercontent.com/carbon-design-system/carbon/main/packages/layout/scss/_spacing.scss | 仅 `@forward './generated/spacing'`（溯源用，无数值） |
| `_border-radius.scss` | https://raw.githubusercontent.com/carbon-design-system/carbon/main/packages/layout/scss/_border-radius.scss | 仅 `@forward './generated/border-radius'`（溯源用，无数值） |

> 注：carbon 的 `packages/layout/scss/generated/` 被 `.gitignore` 忽略（构建期生成，未提交，contents API 返回 404）。`_spacing.scss`/`_border-radius.scss`/`packages/styles/scss/_spacing.scss`/`packages/carbon-components/scss/_spacing.scss` 全是 `@forward` 转发链，**不含数值**。真实数值在已提交的 style-dictionary 源 `packages/layout/tokens/layout.tokens.json`，故拉取该文件。

---

## 3. React Bits「Commons Clause」限制（逐条 spelled out）

`react-bits/LICENSE.md` 标题为 **"MIT + Commons Clause License Condition v1.0"**，Copyright (c) 2026 David Haz。其 MIT 授权被 Commons Clause 附加条件收窄，原文关键句：

> Permission is hereby granted ... to ... use, copy, modify, merge, publish, and distribute the Software **as part of an application, website, or product** ...
>
> **Commons Clause Restriction:** You may use this Software, including for any commercial purpose, **so long as you do not sell, sublicense, or redistribute the components themselves — whether alone, in a bundle, or as a ported version.**

据此，对面镜的明确边界：

1. **可以做**：把 CountUp / FadeContent / AnimatedList 的**效果移植（port）进面镜这个应用/产品内部**，随产品一起商用、发布、收费——因为这是 "as part of an application, website, or product"。
2. **不可以做**：把这些组件（**含移植版/port**）单独或打包成**可复用效果包 / 组件库 / 模板包**对外销售、再分发、转授权；也不可以把它们（或实质相似副本）作为**托管服务**对外提供。
3. **必须做**：保留版权与许可声明（Copyright (c) 2026 David Haz + MIT + Commons Clause 全文）。本目录已逐字保留 `LICENSE.md`；若在产品内移植其代码，需在相应位置保留该 notice。
4. 工具（Background Studio / Texture Lab 等）与音效库同样受此限制；其**导出物**可用于商用产品，但**不得单独再分发导出物**（如音效/纹理/背景/模板包）。本次未拉取任何工具或音效，仅拉取 3 个组件源码作参数参考。
5. 实操结论：面镜只**手工重写 vanilla 版**的缓动/stagger/IO 逻辑（数值见 §4.11），不复制其 React 运行时，不形成对外组件包——落在「embed a port in our app」允许范围内。

---

## 4. 可采纳的具体令牌数值（均标注来源文件；与现有选择的冲突见 §5）

### 4.1 颜色：中性灰阶 / 品牌蓝 / 语义色

**Arco 中性灰阶（`arco-design/colors.less`，逐字 hex）——与我们的墨色高度吻合：**
| 令牌 | hex | 对应我们的角色 |
|---|---|---|
| `@gray-1` | `#f7f8fa` | 最浅背景/分隔 |
| `@gray-2` | `#f2f3f5` | 次级填充 |
| `@gray-3` | `#e5e6eb` | **边框（≈ 我们 #e6e8ec）** |
| `@gray-4` | `#c9cdd4` | 禁用边框 |
| `@gray-5` | `#a9aeb8` | 占位/禁用文字 |
| `@gray-6` | `#86909c` | 次要信息 |
| `@gray-7` | `#6b7785` | **弱墨色（≈ 我们 #6b7482）** |
| `@gray-8` | `#4e5969` | **次墨色（≈ 我们 #4a5568）** |
| `@gray-9` | `#272e3b` | 深墨 |
| `@gray-10` | `#1d2129` | **主墨色（= 我们 #1d2129，完全一致）** |

**Arco 品牌蓝与语义色（`arco-design/colors.less`，`-6` 为基准色）：**
- 品牌蓝 `@arcoblue-6: #165dff`（**注意：与我们/Ant 的 #1677ff 不同**）
- 成功 `@green-6: #00b42a`；警告 `@gold-6: #f7ba1e`；危险 `@red-6: #f53f3f`；信息蓝 `@blue-6: #3491fa`；橙 `@orange-6: #ff7d00`；紫 `@purple-6: #722ed1`

**Ant 种子色（`ant-design/seed.ts`，逐字）：**
- `colorPrimary: '#1677ff'`（**= 我们的品牌色，完全一致**）；预设 `blue: '#1677FF'`
- `colorSuccess: '#52c41a'`、`colorWarning: '#faad14'`、`colorError: '#ff4d4f'`、`colorInfo: '#1677ff'`
- 预设色板：purple `#722ED1`、cyan `#13C2C2`、green `#52C41A`、magenta `#EB2F96`、red `#F5222D`、orange `#FA8C16`、yellow `#FADB14`、volcano `#FA541C`、geekblue `#2F54EB`、gold `#FAAD14`、lime `#A0D911`

**Ant 中性色派生比例（`ant-design/default-colors.ts`，基于 `colorTextBase='#000'` / `colorBgBase='#fff'`）：**
- 文字 alpha：`colorText 0.88`、`colorTextSecondary 0.65`、`colorTextTertiary 0.45`、`colorTextQuaternary 0.25`
- 填充 alpha：`colorFill 0.15`、`colorFillSecondary 0.06`、`colorFillTertiary 0.04`、`colorFillQuaternary 0.02`
- 边框/背景（`getSolidColor(bgBase, N)` = 在白底上混 N% 黑）：`colorBorder 15%`（≈`#d9d9d9`）、`colorBorderSecondary 6%`（≈`#f0f0f0`）、`colorBgLayout 4%`（≈`#f5f5f5`）
- 阴影基色 `colorShadow: '#000'`（纯黑，非蓝灰）
> 上述 hex 为按文件内 alpha/百分比**换算所得**（文件给出的是比例，非直接 hex）；Ant 文字为**纯黑 alpha**（偏中性灰），与我们的**蓝灰墨色**（Arco 系）取向不同——见 §5。

### 4.2 圆角 border-radius
| 来源 | 刻度 | 默认 |
|---|---|---|
| Primer `variables-misc.scss` | `$border-radius-1: 4px`、`-2: 6px`、`-3: 8px` | `$border-radius = 6px` |
| Ant `seed.ts` | `borderRadius: 6`（LG/SM/XS 由派生器生成，未拉取派生文件） | **6px** |
| Arco `global.less` | `small 2px`、`medium 4px`、`large 8px`、`circle 50%` | medium **4px** |
| Carbon `layout.tokens.json` | `00:0`、`02:2px`、`04:4px`、`08:8px`、`16:16px`、`24:24px`、`max:999999px(pill)` | 组件默认 **4px** |

### 4.3 字号 / 行高 / 字重 / 字体栈
- **body 14px**：Ant `seed.ts fontSize:14`、Arco `default.less @font-size-body:14px`、Primer `variables-typography.scss $body-font-size:14px` —— **三家一致 = 我们当前值**。
- **Primer 字号刻度**（`variables-typography.scss`）：`$font-size-small:12px`；标题 h6 12 / h5 14 / h4 16 / h3 20 / h2 24 / h1 32 / h0 40 / h00 48（移动端 h1 26/h2 22/h3 18）。行高 `$lh-default:1.5`、`$lh-condensed:1.25`、`$lh-condensed-ultra:1`。字重 normal 400 / semibold→medium **500** / bold→semibold **600** / light 300。
- **Arco 字号刻度**（`global.less`）：body-1 12 / body-2 13 / body-3 14 / title-1 16 / title-2 20 / title-3 24 / display-1 36 / display-2 48 / display-3 56；caption 12。行高 `@line-height-base:1.5715`（`default.less`）。字重 100–900 全档。
- **Ant 行高公式**（`genFontSizes.ts`，逐字）：`getLineHeight(fontSize) = (fontSize + 8) / fontSize` → 14px 得 **1.5714（22px 行盒）**，与 Arco 1.5715 实质一致。字号生成 `base × e^(i/5)` 取偶数、base 钉在 index1；以 14 为基**换算**得 SM12 / base14 / LG16 / XL20 / Heading3 24 / Heading2 30 / Heading1 38（此为按公式计算值，非文件直接常量）。
- **字体栈**：Arco `default.less` = `Inter, -apple-system, BlinkMacSystemFont, PingFang SC, Hiragino Sans GB, noto sans, Microsoft YaHei, Helvetica Neue, Helvetica, Arial, sans-serif`（含中文 PingFang/雅黑，适合 HR 控制台）；Ant `seed.ts` 类似（含 Roboto/Noto Sans）；Primer 为系统 sans 栈。

### 4.4 间距 spacing / 尺寸 size
- **Ant 间距刻度**（`genSizeMapToken.ts`，`sizeUnit=4, sizeStep=4`，注释逐字）：`sizeXXS 4 / sizeXS 8 / sizeSM 12 / size(MS) 16 / sizeMD 20 / sizeLG 24 / sizeXL 32 / sizeXXL 48`。`alias.ts` 把 padding/margin 全映射到这些 size（paddingXXS=4 … paddingXL=32；marginXXS=4 … marginXXL=48）。**= 4px 网格，与我们一致。**
- **Arco 间距刻度**（`global.less`）：`@spacing-1..22` = 2/4/6/8/10/12/16/20/24/32/36/40/48/56/60/64/72/80/84/96/100/120px（2px 子步 + 4px 主步）。尺寸 `@size-1..50` = 4px 步进至 200px。
- **Carbon spacing**（`layout.tokens.json`，rem 值 + 文件内 px 描述逐字）：`spacing-01 0.125rem=2px / 02 0.25rem=4px / 03 0.5rem=8px / 04 0.75rem=12px / 05 1rem=16px / 06 1.5rem=24px / 07 2rem=32px / 08 2.5rem=40px / 09 3rem=48px / 10 4rem=64px / 11 5rem=80px / 12 6rem=96px / 13 10rem=160px`。基于 **8px mini-unit**，含 2/4px 子步。
- **Primer 间距刻度**（`variables-layout.scss`）：`$spacer:8px` 基；`0/4/8/16/24/32/40/48/64/80/96/112/128px`（**8px 基，跳过 12/20**）。尺寸刻度 `$size:16px` 基：16/20/24/28/32/40/48/64。

### 4.5 控件高度 controlHeight
- **Ant**（`genControlHeight.ts` + `seed.ts`）：`controlHeight 32`；`SM = 32×0.75 = 24`、`XS = 32×0.5 = 16`、`LG = 32×1.25 = 40`。
- **Arco**（`global.less`）：`@size-mini 24 / @size-small 28 / @size-default 32 / @size-large 36`。
- **Primer 按钮实测高度**（`button.scss` 推算）：默认 line-height 20 + padding 5×2 + border 1×2 = **32px**；`.btn-sm` 20 + 3×2 + 2 = **28px**。
> 默认控件高 **32px** 三家一致；small Arco/Primer 28 vs Ant 24；large Arco 36 vs Ant 40。

### 4.6 按钮构图比例（Primer `button.scss`，逐字）
- 默认 `.btn`：`padding: 5px 16px`（`var(--base-size-16)`）、`font-size: 14px`、`font-weight: 500`、`line-height: 20px`、`border: 1px solid`、`border-radius: 6px`、`white-space: nowrap`、`vertical-align: middle`。
- 过渡：`transition: 80ms cubic-bezier(0.33, 1, 0.68, 1)`，属性 color/background-color/box-shadow/border-color；hover `transition-duration: 0.1s`；active `transition: none`。
- `.btn-sm`：`padding: 3px 12px`、`font-size: 12px`、`line-height: 20px`（高 28px）。
- `.btn-large`：`padding: 0.75em 1.5em`（`$em-spacer-6=0.75em`）、`line-height: 1.5`、`border-radius: 0.5em`。
- 图标 `.octicon`：`margin-right: 4px`；`.btn-block`：`display:block; width:100%`。
- Ant 控件水平内边距（`alias.ts`）：`controlPaddingHorizontal: 12`、`controlPaddingHorizontalSM: 8`。

### 4.7 标签 / 徽章构图比例（Primer `label-mixins.scss`，逐字）
- 默认 `labels-base`：`display:inline-block`、`padding: 0 7px`、`font-size: 12px`（`$font-size-small`）、`font-weight: 500`、`line-height: 18px`（→ 高 **20px**）、`border: 1px solid transparent`、`border-radius: 2em`（**胶囊/pill**）、`white-space: nowrap`。
- 大号 `labels-large`：`padding-left/right: 10px`、`line-height: 22px`（→ 高 **24px**）。
- 内联 `labels--inline`：`display:inline`、`padding: 0.12em 0.5em`、`font-size: 85%`（不撑高父行）。
> Primer 的 `Counter` 组件已迁出 primer/css（见 §6），本目录无 Counter 定义；徽章数值以上述 label 为准。`button.scss` 内仅引用 `.Counter { margin-left: 2px }`。

### 4.8 表格行构图比例（Primer `tables.scss`，逐字）
- `th, td`：`padding: 6px 13px`、`border: 1px solid`（默认边框色）。
- `th`：`font-weight: 600`（bold）。
- `tr`：`border-top: 1px solid`（muted 边框色）；`tr:nth-child(2n)` 斑马纹（subtle 背景）。
- `table`：`font-variant: tabular-nums`（**等宽数字，HR 数据表关键**）、`width: max-content; max-width: 100%; overflow: auto`。

### 4.9 阴影 shadow
- **Ant 三层主阴影**（`alias.ts`，基色 `colorShadow='#000'`）：`boxShadow = 0 6px 16px 0 rgba(0,0,0,.08), 0 3px 6px -4px rgba(0,0,0,.12), 0 9px 28px 8px rgba(0,0,0,.05)`。
- **Ant 轻量三层**（`alias.ts`）：`boxShadowTertiary = 0 1px 2px 0 rgba(0,0,0,.05), 0 1px 6px -1px rgba(0,0,0,.03), 0 2px 4px 0 rgba(0,0,0,.03)`。
- **Ant 卡片**（`alias.ts`）：`boxShadowCard = 0 1px 2px -2px rgba(0,0,0,.16), 0 3px 6px 0 rgba(0,0,0,.12), 0 5px 12px 4px rgba(0,0,0,.09)`。
- **Arco**（`global.less`）：`@shadow1-down: 0 2px 5px rgba(0,0,0,.1)`、`@shadow2-down: 0 4px 10px rgba(0,0,0,.1)`、`@shadow3-down: 0 8px 20px rgba(0,0,0,.1)`；`@shadow-special: 0 0 1px rgba(0,0,0,.3)`。

### 4.10 断点 breakpoint
- **Ant**（`alias.ts`，逐字）：XS 480 / SM 576 / MD 768 / LG 992 / XL 1200 / XXL 1600 / XXXL 1920。
- **Primer**（`variables-layout.scss`）：sm 544 / md 768 / lg 1012 / xl 1280；容器 `$container-width: 980px`。

### 4.11 克制动效参数（react-bits，仅借数值/数学，不借运行时）
- **CountUp**（`CountUp.jsx`，逐字常量）：默认 `duration = 2`（秒）、`delay = 0`、`from = 0`、`easing = 'easeOut'`；`EASINGS.easeOut = cubicBezier(0.33, 1, 0.68, 1)`（**与 Primer 按钮过渡曲线完全相同**）；`STAGGER = 0.07`（逐位 70ms）；`CELL = 1.2`（odometer 槽高 1.2em）；`spring = makeSpring(0.06)`（6% 过冲，阻尼 π/0.52）；紧凑单位 K/M/B/T = 1e3/1e6/1e9/1e12。依赖 `motion/react`（我们移植为 vanilla rAF + 该缓动函数）。
- **FadeContent**（`FadeContent.jsx`，逐字默认）：`duration = 1`（秒）、`ease = 'power2.out'`（GSAP）、`delay = 0`、`threshold = 0.1`（IntersectionObserver）、`initialOpacity = 0`、`blur = false`（开启时 `blur = 10px`）、`stagger = 0`、`disappearDuration = 0.5`。淡入 look：autoAlpha 0→1，可选 blur 10→0 + scale 0.97→1。依赖 GSAP（我们移植为 vanilla CSS transition + IO，取 opacity 0→1 / threshold 0.1 / ~1s / ease-out）。
- **AnimatedList 列表项构图**（`AnimatedList.css`，逐字，可借）：项 `gap: 12px`、`padding: 10px 14px 10px 10px`；图标块 `36×36px`、`border-radius: max(8px, …)`；标题 `font-size: 14.5px`、副标题 `13px`、元信息 `12.5px`；项入场 `transition: opacity 0.2s ease`；容器 `padding: 6px`；上下滚动渐隐遮罩 `--al-fade-top/bottom`。
  - **⚠️ 明确不采纳其皮肤**：`AnimatedList.css` 默认含**玻璃拟态** `backdrop-filter: blur(20px) saturate(1.6)`、inset 高光描边（`--al-frame-highlight`/`--al-tile-highlight`）。这违反我们的企业克制红线（禁玻璃拟态/聚光灯描边）。**只借 stagger 机制 + 上述项构图比例，皮肤一律换成实心面板 + 1px 边框 + 我们的轻阴影。**

---

## 5. 与面镜现有令牌选择的冲突 / 校验标记

现有选择：body 14px；radius 6/8/12/16；spacing 4px 网格；brand `#1677ff`；ink `#1d2129 / #4a5568 / #6b7482`；border `#e6e8ec`；shadows `0 1px 2px + 0 6px 16px rgba(16,24,40,.05–.07)`。

| 维度 | 校验结论 | 标记 |
|---|---|---|
| body 14px | Ant/Arco/Primer **三家均 14px** | ✅ 一致，保持 |
| brand #1677ff | **= Ant colorPrimary/blue 逐字一致** | ✅ 保持。⚠️ Arco 品牌蓝为 `#165dff`（不同）；我们选 Ant 系，勿混用 |
| ink #1d2129 | **= Arco gray-10 逐字一致** | ✅ 保持 |
| ink #4a5568 | ≈ Arco gray-8 `#4e5969`（极近，略偏蓝） | 🟡 可保持；若要对齐 Arco 可改 `#4e5969` |
| ink #6b7482 | ≈ Arco gray-7 `#6b7785` / gray-6 `#86909c` | 🟡 介于两者，保持即可 |
| ink 取向 | Ant 文字为**纯黑 alpha**（0.88/0.65/0.45 → 中性灰），我们是**蓝灰墨色**（Arco 系） | ⚠️ 取向冲突：HR 控制台/北森感宜用 **Arco 蓝灰阶**，勿采 Ant 纯黑 alpha |
| border #e6e8ec | ≈ Arco gray-3 `#e5e6eb`（极近）；Ant `colorBorder #d9d9d9`（更深）/ `colorBorderSecondary #f0f0f0`（更浅） | ✅ 我们落在 Ant 两级之间、贴 Arco gray-3，保持 |
| radius 6/8 | Ant base **6**、Primer default **6**、Primer/Ant/Arco/Carbon 均有 **8** | ✅ 6/8 有据 |
| radius 12/16 | **12px 在四家默认刻度中均不存在**（Primer 4/6/8；Ant 2/4/6/8；Arco 2/4/8；Carbon 0/2/4/8/16/24）；16px 仅 Carbon 有 | ⚠️ 12/16 属我们自定大圆角步（卡片/弹层），非标准令牌；保留但标注为自定义。⚠️ Arco/Carbon 组件默认圆角 **4px**，与我们 6px 基不同——我们 6px 基对齐 Ant/Primer |
| spacing 4px 网格 | **= Ant sizeUnit/sizeStep 4**（4/8/12/16/20/24/32/48）、Arco 4px 步进、Carbon 4px(含 2px 子步) | ✅ 一致。⚠️ **Primer 用 8px 基**（4/8/16/24/32/40，**跳过 12/20**）——密集 HR 表宜采 Ant/Arco 的 4px 全网格，勿照搬 Primer 8px 基 |
| shadows 几何 | `0 1px 2px` ≈ Ant boxShadowTertiary 首层；`0 6px 16px` = Ant boxShadow 首层几何 | ✅ 几何对齐 Ant |
| shadows alpha/色 | 我们 `.05–.07` + 蓝灰 `16,24,40`；Ant `.08/.12/.05` + **纯黑**；Arco `.1` + 纯黑 | ⚠️ 我们**更轻、带蓝灰 tint**（更克制），与 Ant/Arco 纯黑较重不同——**保持我们的轻蓝灰**；卡片可选借 Ant 三层 tertiary 叠法但调低 alpha |
| 行高 | 我们 body 14px；Primer 1.5(21px) vs Ant/Arco 1.5714(22px) | 🟡 建议正文行盒 **22px（1.5714）** 对齐 Ant/Arco；紧凑标签可用 Primer 1.25 |
| 控件高 | 默认 32px 三家一致 | ✅ 保持 32；small 24(Ant)/28(Arco/Primer)、large 36(Arco)/40(Ant) 按需选 |

---

## 6. 未拉取 / 不可达 / 未验证（如实说明，未编造任何内容）

- **primer/css 的 blankslate（空状态）与 Counter**：当前 `main` 分支**已无**这两个组件（全树 grep `blank|empty|counter` 仅命中视频资源，无源码；已迁往 Primer React 另一仓库）。故**空状态图标尺寸 + 间距、Counter 内边距/圆角未能从 primer/css 验证**，未拉取、未编造。徽章数值以 `label-mixins.scss` 为准；空状态建议后续另行参考 Ant Empty（本次未拉取）或自定义。
- **carbon `generated/` SCSS**：被 `.gitignore` 忽略、未提交（contents API 404）；多层 `@forward` 转发链均无数值。已改用**已提交的** `packages/layout/tokens/layout.tokens.json` 取得真实 spacing/radius 数值（见 §4）。`_spacing.scss`/`_border-radius.scss` 仅作溯源保留。
- **Ant 标题字号 ramp（Heading1–5）与 borderRadiusLG/SM/XS**：由 `genFontSizes.ts` 公式 / 未拉取的派生器生成。本目录只含 `genFontSizes.ts` 公式（已据此**换算**标注 12/14/16/20/24/30/38，明确为计算值）；`borderRadiusLG/SM/XS` 的派生文件（`genCommonMapToken.ts` 等）**未拉取**，故不引用其确切常量。Ant 中性 hex 亦为按文件内 alpha/百分比换算（已标注）。
- **adobe/spectrum-css**：Apache-2.0 但**已 ARCHIVED**（只读参考）。本次**未拉取**——已有 Primer（vanilla CSS 模式）+ Ant/Arco（令牌）+ Carbon（间距）覆盖需求，为控制「小集合」预算主动跳过，非不可达。
- **21st.dev 社区组件**：无统一许可证、且为 React/Tailwind，**未拉取任何组件代码**，仅作模式参考（本次未引用其具体文件）。
- **animate.css —— 明确排除，未拉取**：其许可证为 **Hippocratic License 2.1**（ethical-source，**非纯 MIT**），含「不得用于侵犯人权/违反伦理」等使用限制，与商业产品干净许可要求不符，且可能与我方商用场景产生合规不确定性。故**不拉取、不使用**其任何 CSS/动画。克制动效改以 react-bits 的 MIT+Commons 参数（§4.11，仅嵌入移植）+ 自有 vanilla 缓动实现。
- **大仓库递归树**：直连 API 40s 超时仅得部分 JSON，已改用按目录 `contents` API 精确定位，所有下载路径均为**实测存在**（HTTP 200），未猜测/编造 URL。

---

## 7. 文件清单与字节统计（实测）

```
vendor/
├── README.md                  (本文件)
├── primer-css/    7 文件  21,712 B   MIT
│   ├── LICENSE  button.scss  label-mixins.scss  tables.scss
│   └── variables-layout.scss  variables-typography.scss  variables-misc.scss
├── react-bits/    5 文件  54,165 B   MIT + Commons Clause
│   ├── LICENSE.md  CountUp.jsx  FadeContent.jsx  AnimatedList.jsx  AnimatedList.css
├── ant-design/    7 文件  14,200 B   MIT
│   ├── LICENSE  seed.ts  alias.ts  default-colors.ts
│   └── genFontSizes.ts  genSizeMapToken.ts  genControlHeight.ts
├── arco-design/   4 文件  38,402 B   MIT
│   ├── LICENSE  default.less  global.less  colors.less
└── carbon/        4 文件  23,022 B   Apache-2.0
    ├── LICENSE  layout.tokens.json  _spacing.scss  _border-radius.scss
```
**合计 27 个下载文件，151,501 字节（≈148 KB），低于 400KB 上限；每仓库源码 ≤6 个（+LICENSE）。**

> 写入范围确认：本次所有新建/修改文件均位于 `vendor/` 内；未改动 `index.html`、`sw.js`、任何 `*.mjs` 探针、任何既有文件或配置；未运行 `npm install`；未安装任何 RE 工具。
> （会话期间观察到项目根 `index.html` 的 mtime/体积发生变化，系项目自身已在运行的后台 bake/serve 看门进程所致——仓库存在 `_bake.pid`/`_serve_root.pid`——非本任务任何操作触发或写入。）
---

## 8. 面镜 v16 实际落地对照（产品侧记录，2026-11-19）

本节记录「拉取的参照」最终有哪些真正进入了 `index.html`（单文件原生 SPA），哪些刻意未落地。
产品内声明位置：`index.html` v16 头注释、`animateStatNumbers()` 上方注释、「评分口径与免责声明」弹窗末行（随 dist 分发）。

| 参照 | 落地形式 | 说明 |
| --- | --- | --- |
| Ant `genSizeMapToken.ts` 4/8/12/16/20/24/32/48 | `--sp-1..8 = 4/8/12/16/20/24/32/40` | 取前七档 + 40（= Carbon spacing-08）；48 档未用（视图留白不需要） |
| Carbon `layout.tokens.json` spacing-08 = 40px | `--sp-8:40px`、视图底部留白 40 | 真实数值源为已提交 tokens JSON（generated SCSS 被 gitignore） |
| Ant `seed.ts` colorPrimary #1677ff / sizeUnit 4 / borderRadius 6 | `--brand-500:#1677ff`、4px 基准、`--r-sm:6px` | 品牌蓝阶 50..700 自行派生 |
| Arco `colors.less` gray-10 #1d2129 / gray-3 #e5e6eb | `--ink:#1d2129`、`--line:#e6e8ec` | 主墨色逐字一致；边框取极近值；`--ink3` 加深到 #6b7482 保 4.72:1 |
| Primer/Ant/Arco body 14px | 正文 14px | 三家一致；中文长文行高放宽 1.65（Primer 1.5 / Ant 1.5714 之间取舍） |
| Primer `button.scss` 32px 高 / line-height 20 / small 28 | `.btn 36 / .btn-sm 30(移动 32) / .btn-lg 44` | 刻意比上游高 4px：兼顾触屏最小命中区；过渡取 160ms（上游 80ms 偏闪） |
| Primer `label-mixins.scss` 胶囊 2em / 12px / 500 | 报告标签与页脚版本胶囊 `--r-pill:999px`、11–12px | 徽章行高 18–20px 参照 |
| Primer `tables.scss` tabular-nums + 行密度 | `.u-num` / 统计数字 `font-variant-numeric:tabular-nums`；台账行 12px 圆角 + hover | 斑马纹未用（台账为卡片行而非表格） |
| react-bits `CountUp.jsx` easeOut = cubic-bezier(0.33,1,0.68,1) | `animateStatNumbers()`：rAF + `1-(1-k)^3`（即 easeOutCubic，与该贝塞尔等价），420ms | 上游默认 2s 过长 → 缩到 420ms；**首屏直出真实值**，仅再次进入工作台缓动；reduced-motion 跳过 |
| react-bits `FadeContent.jsx` opacity 0→1 + ease-out | 既有 `.view viewIn` 对齐 `--dur-2(240ms) / --ease-out` | 上游 1s + IO threshold 0.1 未照搬：视图切换即入场，避免滚动才显现造成"内容缺失"错觉 |
| react-bits `AnimatedList` | **未落地** | 玻璃皮肤（backdrop-filter blur(20px)）违反企业克制红线；stagger 入场增加首屏不确定性，仅登记参照 |
| Primer blankslate | **上游已无该组件** → 空态为自定义 56px 圆形图标 chip + 13px 说明 | 不冒充 primer 数值 |
| 圆角 12/16 | 自定义大圆角步（卡片/弹层/hero） | 四家默认刻度无 12；16 仅 Carbon 有；已在 §5 标注为自定义 |
| 阴影 | 保持轻蓝灰 `rgba(16,24,40,.04–.10)` 三级 | 不采 Ant/Arco 纯黑 .08–.12（更重）；几何首层对齐 Ant tertiary/boxShadow |

**根因级修复（v16 实测发现）**：面试单 sticky 面板高于视口导致主 CTA 永在折叠线外 → 限高 + 中部内滚 + CTA 恒可见；
短视图页脚悬空死区 → `margin-top:auto` 贴底；报告雷达卡底部空白 → svg 垂直居中。详见 `产品构思方案.md` §7.18。
