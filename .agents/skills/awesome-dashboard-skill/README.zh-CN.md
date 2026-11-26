# awesome-dashboard-skill

一个把 dashboard 这件事做到底的 Agent Skill:把任何数据——**一张表格、一个调研主题、或一个实时数据源**——变成紧凑、可交互的 HTML 单文件 dashboard:10 套通过色盲校验的主题、16 个像素级预算的组件、5 种图表联动交互、3 种数据源模式、一份来自真实翻车的自检清单——全部纯静态 HTML/CSS/JS,双击即开,无构建步骤,无 CDN。

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE) [![Agent Skills](https://img.shields.io/badge/Agent%20Skills-compatible-blue)](https://skills.sh) [![Charts: ECharts](https://img.shields.io/badge/Charts-Apache%20ECharts-aa344d)](https://echarts.apache.org/)

**作者:** [Xin](https://github.com/shinwood) · [@shinwood](https://x.com/shinwood) · [shinwood@gmail.com](mailto:shinwood@gmail.com) · **协议:** MIT · **[English →](README.md)**

![封面 — 带联动图表与日期区间选择器的紧凑 bento dashboard](docs/images/hero.png)

---

## 安装(一条命令)

兼容所有支持 [Agent Skills](https://skills.sh) 的 agent —— Claude Code、Codex、Cursor、OpenCode、Windsurf、Gemini CLI、Kimi CLI、WorkBuddy 等:

```bash
npx skills add shinwood/awesome-dashboard-skill
```

Claude Code 也可以手动安装:

```bash
git clone https://github.com/shinwood/awesome-dashboard-skill ~/.claude/skills/awesome-dashboard-skill
```

然后直接对 agent 说:

> *"这是我的销售 xlsx——做一个老板能看懂的页面,暗色风格。"*
> *"调研 2026 年人形机器人市场,给我做一个看板,只要真实数据。"*
> *"做一个服务器监控模板,我每小时灌 Prometheus 数据进去——告诉我怎么刷新。"*

skill 会自动推断数据模式和场景,最多问一个问题(风格,附样式图库),先出草稿再迭代。

---

## 内容清单

| 资产 | 数量 | 位置 |
|---|---|---|
| 10种主题风格（5 套浅色 + 5 套深色） | **10** | `assets/themes/tokens.json` · `references/themes.md` |
| 带精确尺寸组件模板 | **16** | `references/widgets.md` |
| 内置交互模式 | **5** | `references/interactions.md` |
| 3种数据源模式 | **3** | `references/data-modes.md` |
| 图片渲染（ECharts / 零依赖 SVG） | **2** | `references/charts.md` |
| 自检清单 | **5** | `references/qa-checklist.md` |
| 构建脚本（组装） | **2** | `scripts/` |
| 内置 ECharts v5.5.1（离线、CSP 安全） | 1 MB | `assets/vendor/` |

---

## 10 套主题

经过挑选，每套图表系列色都通过了 OKLCH 亮度/饱和度区间与色盲可分性(CVD ΔE)校验。低饱和"高级感"配色，图表系列色用同色相加饱和变体。

也支持品牌色注入：给 agent 一个品牌 hex,它会推导出一套合规的系列色,而不是套用预设。

| 浅色 | 深色 |
|---|---|
| ![Crisp](docs/images/theme-crisp.png) **Crisp** — 中性 SaaS 默认 | ![Terminal](docs/images/theme-terminal.png) **Terminal** — 工程暗色 |
| ![Journal](docs/images/theme-journal.png) **Journal** — 报刊风,Economist/FT 启发 | ![Aurora](docs/images/theme-aurora.png) **Aurora** — 高饱和渐变暗色 |
| ![Rosé Pine](docs/images/theme-rosepine.png) **Rosé Pine Dawn** — 暖调低对比 | ![Cockpit](docs/images/theme-cockpit.png) **Cockpit** — 深蓝指挥舱,青色辉光 + 金色点缀 |
| ![Tangerine](docs/images/theme-tangerine.png) **Tangerine** — 暖橙,柔和边框 | ![Supabase](docs/images/theme-supabase.png) **Supabase Green** — 控制台致敬 |
| ![Sage](docs/images/theme-sage.png) **Sage** — 沉静绿,运维友好 | ![Mocha](docs/images/theme-mocha.png) **Catppuccin Mocha** — 温柔粉彩暗色 |

## 16 个组件

KPI 卡 · 柱线组合主图 · 双线对比 · 带事件标记的面积图 · 堆叠面积 · 紧凑表格（22–26 px 行高）· 排行榜 · 漏斗 · 瀑布 · 进度环 · 环形占比图(中心总计，≤5 片) · 双向偏差条 · 日历热力 · 矩阵热力 · 信号/告警列表 · 迷你列表——每个都有在 12 列 bento 网格上的精确 span × 高度预算，单屏约 30 项指标**不溢出**。

## 5 种交互

1. **hover 联动** — `echarts.connect`,悬停一张图,兄弟图表同步高亮同一 x 点
2. **时间勾选同步** — 主图上的 dataZoom 拖动,所有联动图表随之重设区间
3. **点击过滤** — 点柱子/表格行过滤整个看板,带可移除的过滤标签
4. **日期区间选择器** — 快捷预设 + 双月日历,周一起始,右上角该在的位置
5. **区间分段控件** — 7D / 30D / QTD / YTD 一键切换

## 3 种数据模式

| | Excel / CSV | Agent 调研 | 固定源轮询 |
|---|---|---|---|
| | ![Excel 模式](docs/images/mode-excel.png) | ![调研模式](docs/images/mode-research.png) | ![轮询模式](docs/images/mode-polling.png) |
| 你给 | 一个表格文件 | 一个主题 | 一个数据源(API/DB/文件) |
| skill 处理 | 多级表头、万/亿单位、Excel 序列日期 | 多来源汇编、◆ 估算标注、来源分区——每个数字可溯源 | 数据/渲染分离、刷新指南、`POLL · LAST · NEXT` 页脚 |

三种模式都汇入同一份**数据契约**：一个 `<script id="dashboard-data">` JSON 块。换主题不动数据，刷数据不动代码。

---

## 项目结构

```
awesome-dashboard-skill/
├── SKILL.md                    # 工作流:推断 → 只问一次 → 草稿 → 迭代
├── references/
│   ├── data-modes.md           # Excel 清洗规则 / 调研汇编 / 轮询
│   ├── data-contract.md        # 每个 dashboard 内嵌的 JSON schema
│   ├── layout.md               # 12 列 bento 网格、高度预算、密度档位
│   ├── widgets.md              # 16 个组件模板及尺寸预算
│   ├── charts.md               # ECharts 档 + 零依赖 SVG 档
│   ├── interactions.md         # 5 种预制交互 + 克制清单
│   ├── themes.md               # 10 套预设、加饱和规则、品牌色注入
│   └── qa-checklist.md         # 溢出核算、数字一致性、语义色
├── assets/
│   ├── gallery.html            # 风格图鉴——10 套预设的实况样板,一页看全
│   ├── themes/tokens.json      # 10 套主题的机器可读 token
│   └── vendor/echarts.min.js   # 内置 ECharts 5.5.1(Apache-2.0)
├── scripts/
│   ├── assemble.mjs            # 把数据 + ECharts 内联进最终单文件
│   └── fetch-echarts.mjs       # vendor 文件缺失时重新下载 ECharts
└── evals/evals.json            # 基准测试用的提示词与断言
```

## 设计理念

- **真·单文件。** 没有离线白屏或被严格 CSP 拦掉的 CDN 标签。ECharts 由脚本内联。
- **数据是契约，不是装饰。** 一个 JSON 块是唯一事实来源；好和坏的语义在数据层判定,所以流失率*下降*会被画成绿色。
- **紧凑胜过好看但空洞。** Bento 网格、紧凑行高、精确高度预算。dashboard 的职责是单位屏幕的信息量。
- **颜色有语义。** 状态色 ≠ 系列色;每套配色都做过色盲校验;低饱和主题的系列色单独加饱和。
- **清单胜过感觉。** 每条自检项都对应搭建参考样板时踩过的真实 bug。

## 致谢

风格预设改编或启发自以下项目与社区,详见 [英文版 Credits](README.md#credits--acknowledgements):Apache ECharts、Rosé Pine、Catppuccin、Supabase、Economist/FT 数据新闻视觉语言、shadcn/ui 与 tweakcn 社区、GitHub Primer,以及 Anthropic dataviz skill 的配色校验方法论。

预设命名是对这些项目美学的致意;所有 token 均为独立整理与校验,如有错误责任在我们。若您是相关权利方并希望重命名或修改某套预设,欢迎提 issue。

## 协议

[MIT](LICENSE) —— `assets/vendor/echarts.min.js` 除外,其为 Apache-2.0,© Apache Software Foundation。
