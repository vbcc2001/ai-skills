# ai-skills

用于收集、总结与管理日常工作和开发过程中常用的 AI Skills，沉淀可复用的任务规范、工作流与辅助脚本，方便持续迭代与跨项目复用。

## 项目目标

- **沉淀经验**：将日常高频、重复或容易出错的任务流程抽象为标准化的 Skill。
- **统一管理**：集中维护各类 Skills 的说明文档、脚本与参考资料，便于检索和版本控制。
- **持续优化**：在实际使用中不断补充边界情况与最佳实践，提升 AI 协作的稳定性与效率。

## 推荐目录结构

每个 Skill 建议独立成目录，遵循如下约定：

```text
ai-skills/
├── .github/workflows/ci.yml             # GitHub Actions CI（Linux/Windows × Node 20/22/24 校验与测试）
├── README.md
├── external-skills.json                 # 外部重型 Skills 声明清单（版本、来源、安装与校验规则）
├── scripts/
│   ├── lib/agents.mjs                   # 共享 Agent 别名与各平台技能目录映射
│   ├── install-skills.mjs               # 零依赖内置 Skills 安装/软链脚本（支持冲突保护与预览）
│   ├── sync-external-skills.mjs         # 零依赖外部重型 Skills 同步与校验脚本
│   └── validate-repo.mjs                # 零依赖仓库静态校验脚本（元数据、清单、链接一致性）
├── tests/                               # 基于 node:test 的脚本与仓库校验单元测试
└── skills/                              # 轻量内置 Skills（直接入库）
    └── <skill-name>/
        ├── SKILL.md                     # 核心说明文档（包含触发条件、执行步骤与约束）
        ├── agents/                      # 可选：不同 Agent 平台的配置元数据
        ├── scripts/                     # 可选：配套的自动化脚本
        ├── references/                  # 可选：参考文档、模板或示例
        └── assets/                      # 可选：静态资源文件
```

## 快速开始

环境要求：`Node.js >= 18`（所有脚本均零第三方依赖）。

```bash
# 1. 一键安装（或软链）内置 25 个 Skills 到指定 Coding Agent（支持 claude / agy / codex / cursor 等别名）
node scripts/install-skills.mjs --list
node scripts/install-skills.mjs --agent claude-code --global --dry-run
node scripts/install-skills.mjs --agent claude-code --agent antigravity --global --copy
# 开发调试时也可用软链模式（--link）或仅安装到指定项目（--cwd）并按需筛选（--only / --exclude）
node scripts/install-skills.mjs --agent cursor --cwd /path/to/your-project --link --exclude setup-archify

# 2. 按需同步外部重型 Skills（Archify、Superpowers、OpenSpec、Graphify）
node scripts/sync-external-skills.mjs --list
node scripts/sync-external-skills.mjs --skill archify --agent claude-code --global --yes
node scripts/sync-external-skills.mjs --skill superpowers --agent agy --dry-run
node scripts/sync-external-skills.mjs --skill graphify --agent claude-code --dry-run

# 3. 校验仓库元数据/清单/链接一致性并运行单元测试
node scripts/validate-repo.mjs && node --test
```

> **安全说明**：[`scripts/install-skills.mjs`](scripts/install-skills.mjs) 在复制时会写入 `.ai-skills-managed.json` 托管标记；如目标目录已存在未受管理的同名目录，默认直接拦截并报 `CONFLICT` 而不覆盖（除非显式传入 `--force`）。

## 内置 Skills 清单

当前已收录一套完整的工程交付、Issue 分诊、大型任务探路、决策对抗与反过度设计工作流（含全部前置依赖）以及外部重型技能调度工具（共 25 个）：

```text
setup-matt-pocock-skills (首次初始化：Issue Tracker / 分诊标签 / 领域文档约定)
  ├─▶ grill-with-docs (依赖 grilling + domain-modeling)
  │     └─▶ to-spec ─▶ to-tickets ─▶ implement (依赖 tdd → codebase-design，以及 code-review)
  │                                    └─▶ code-review ─▶ retro (依赖 writing-for-agents)
  ├─▶ triage (Issue / 外部 PR 分诊状态机，必要时调用 grilling + domain-modeling)
  ├─▶ wayfinder (跨会话大型任务决策地图，调度 research / prototype / grilling + domain-modeling)
  ├─▶ improve-codebase-architecture (依赖 codebase-design + grilling + domain-modeling)
  └─▶ diagnosing-bugs (独立排障闭环：构造复现循环 → 最小化 → 假设验证 → 回归测试)

正交设计护栏（可随时独立启用）
  ├─▶ ponytail (YAGNI 与最小完整改动护栏：lite / full / ultra)
  └─▶ council (高风险/模糊权衡的四声部独立对抗决策：Architect + Skeptic / Pragmatist / Critic)

sync-external-skills (按 external-skills.json 统一调度外部重型 Skills)
  ├─▶ setup-superpowers (按需为各 Coding Agent 安装/更新 obra/superpowers 并配置共存边界)
  ├─▶ setup-archify (安装并校验 tt-a1i/archify：archify + archify-pr)
  ├─▶ setup-openspec (安装并初始化 Fission-AI/OpenSpec 存量库增量规范工作流)
  └─▶ setup-graphify (安装并注册 Graphify-Labs/graphify 本地 AST 代码知识图谱技能)
```

| 名称 | 说明 | 来源 | 上游更新时间 | 同步时间 | 路径 |
| --- | --- | --- | --- | --- | --- |
| `setup-matt-pocock-skills` | 初始化仓库工程技能配置（Issue Tracker、分诊标签与领域文档布局） | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/setup-matt-pocock-skills)（MIT） | 2026-12-19（[`6634aff`](https://github.com/mattpocock/skills/commit/6634aff3416b6cd9cc6ac825ab68349096ff35eb)） | 2026-12-31 | [`skills/setup-matt-pocock-skills`](skills/setup-matt-pocock-skills) |
| `setup-superpowers` | 不合并上游仓库，按当前环境探测并引导安装/更新 `obra/superpowers`，可选配置与 `ai-skills` 的共存优先级规则 | 自建（对接 [obra/superpowers](https://github.com/obra/superpowers) `v7.1.0`） | 2026-12-12（[`522986d`](https://github.com/obra/superpowers/commit/522986dabe61efd8bee711a6ffe30df679cf6195)） | 2026-12-31 | [`skills/setup-superpowers`](skills/setup-superpowers) |
| `setup-archify` | 专用于安装与校验 `tt-a1i/archify`（`archify` + `archify-pr`）：含环境预检、目录冲突保护、安装与 `doctor` 自检 | 自建（对接 [tt-a1i/archify](https://github.com/tt-a1i/archify) `v3.5.0`） | 2026-12-27（[`e34325a`](https://github.com/tt-a1i/archify/commit/e34325a0509413d9e69b4c7a51ad7d79e6f28ab8)） | 2026-12-31 | [`skills/setup-archify`](skills/setup-archify) |
| `setup-openspec` | 专用于安装、初始化并校验 `Fission-AI/OpenSpec` 增量规范工作流（支持默认/扩展 Profile 与共存边界建议） | 自建（对接 [Fission-AI/OpenSpec](https://github.com/Fission-AI/OpenSpec) `v2.5.0`） | 2026-12-29（[`7c853de`](https://github.com/Fission-AI/OpenSpec/commit/7c853de78c51fc31a2728296f38eae754b9798d5)） | 2027-01-01 | [`skills/setup-openspec`](skills/setup-openspec) |
| `setup-graphify` | 专用于安装、注册并校验 `Graphify-Labs/graphify` 本地 AST 知识图谱（含 `graphifyy` 官方包名核验与 Hook 边界保护） | 自建（对接 [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify) `v0.9.140`） | 2027-01-01（[`6f8b2d1`](https://github.com/Graphify-Labs/graphify/commit/6f8b2d1da28a9b53b7282ea2bfdaa90f1032f770)） | 2027-01-01 | [`skills/setup-graphify`](skills/setup-graphify) |
| `sync-external-skills` | 读取 `external-skills.json`，优先按专用安装 Skill（`setup-archify`、`setup-superpowers`、`setup-openspec`、`setup-graphify`）或通过脚本同步并校验外部重型 Skills | 本仓库自建 | 2027-01-01 | 2027-01-01 | [`skills/sync-external-skills`](skills/sync-external-skills) |
| `ponytail` | 写码前 YAGNI 与最小完整改动护栏：优先复用现有代码/标准库/既有依赖，提供 `lite`/`full`/`ultra` 三档并严守安全校验底线 | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail/tree/main/skills/ponytail)（MIT） | 2026-10-16（[`df9e899`](https://github.com/DietrichGebert/ponytail/commit/df9e89941d50419fd5bcf1de41e28097f1db49b2)） | 2027-01-01 | [`skills/ponytail`](skills/ponytail) |
| `council` | 面向模糊决策与高风险权衡的四声部对抗评审：主代理先立 Architect 立场，并行派发无上下文污染的 Skeptic / Pragmatist / Critic 子代理辩论后综合裁决 | [affaan-m/ECC](https://github.com/affaan-m/ECC/tree/main/skills/council)（MIT） | 2026-06-11（[`db7f2a6`](https://github.com/affaan-m/ECC/commit/db7f2a6fd5b013d56ec0ba0cfc547ba77baddbce)） | 2027-01-01 | [`skills/council`](skills/council) |
| `grilling` | 以设计树多轮问答的方式深度拷问方案、决策或想法，帮助用户压力测试思路并达成共识 | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/productivity/grilling)（MIT） | 2026-12-27（[`5f1b898`](https://github.com/mattpocock/skills/commit/5f1b898d6bba14deb58e3055ae5333753333b245)） | 2026-12-31 | [`skills/grilling`](skills/grilling) |
| `grill-with-docs` | 组合 `grilling` 与 `domain-modeling`，在深度拷问方案与设计的同时持续沉淀 ADR 和术语表文档 | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/grill-with-docs)（MIT） | 2026-08-15（[`447ca70`](https://github.com/mattpocock/skills/commit/447ca70872026d5b79d6073a546dac082117fed7)） | 2026-12-31 | [`skills/grill-with-docs`](skills/grill-with-docs) |
| `domain-modeling` | 主动构建并打磨项目领域模型，在讨论设计时校准术语、维护 `GLOSSARY.md` 并谨慎沉淀架构决策记录（ADR） | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/domain-modeling)（MIT） | 2026-12-23（[`9ea1c1c`](https://github.com/mattpocock/skills/commit/9ea1c1c10c8cb59cb34d2f9f3c9f20199c144280)） | 2026-12-31 | [`skills/domain-modeling`](skills/domain-modeling) |
| `triage` | 驱动 Issue 与外部 PR 沿分诊状态机流转（分类、核验、必要时拷问并撰写可供 AFK Agent 执行的 Brief，沉淀 `.out-of-scope/`） | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/triage)（MIT） | 2026-09-17（[`d80fa0f`](https://github.com/mattpocock/skills/commit/d80fa0f4ebe0c5714af0adf8670336065233ecc6)） | 2027-01-01 | [`skills/triage`](skills/triage) |
| `wayfinder` | 将超出单次会话容量的大型模糊目标拆解为共享决策地图（Map + 决策子工单 + 战争迷雾前沿推进），逐个拍板直至路线清晰 | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/wayfinder)（MIT） | 2026-12-17（[`61703f8`](https://github.com/mattpocock/skills/commit/61703f8f71d668e40369940cc95e0d758d02e67b)） | 2027-01-01 | [`skills/wayfinder`](skills/wayfinder) |
| `research` | `wayfinder` 前置依赖：调研外部文档、第三方 API 或知识库，产出可支撑决策的客观事实简报 | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/research)（MIT） | 2026-10-29（[`7739eae`](https://github.com/mattpocock/skills/commit/7739eaed7f8f3915437a8def198a6d0d7206dbc7)） | 2027-01-01 | [`skills/research`](skills/research) |
| `prototype` | `wayfinder` 前置依赖：快速构建逻辑或交互原型（`LOGIC.md` / `UI.md`）以验证设计假设并链接到决策工单 | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/prototype)（MIT） | 2026-12-04（[`328fd0e`](https://github.com/mattpocock/skills/commit/328fd0e646d0e2dc2dc3ed9cbee6d88bf99be9c7)） | 2027-01-01 | [`skills/prototype`](skills/prototype) |
| `to-spec` | 将已讨论的内容直接整理成结构化 Spec（问题、方案、用户故事、测试接缝等）并发布到 Issue Tracker | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/to-spec)（MIT） | 2026-08-19（[`5c89081`](https://github.com/mattpocock/skills/commit/5c89081d4bbeb3d039a42093653f90bb698d780e)） | 2026-12-31 | [`skills/to-spec`](skills/to-spec) |
| `to-tickets` | 将计划或 Spec 拆解为垂直切片（tracer-bullet）工单，声明阻塞依赖并发布到配置好的 Tracker | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/to-tickets)（MIT） | 2026-11-29（[`255351f`](https://github.com/mattpocock/skills/commit/255351f0a1d3a3a1b6fcf87200c1110f5e8c5777)） | 2026-12-31 | [`skills/to-tickets`](skills/to-tickets) |
| `implement` | 按 Spec 或工单推进实现：先用 `tdd` 驱动开发、持续运行类型检查与测试、提交后再调用 `code-review` | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/implement)（MIT） | 2026-12-27（[`a4351dd`](https://github.com/mattpocock/skills/commit/a4351dd7ce7ab86cc94a183efb05abaccbae2470)） | 2026-12-31 | [`skills/implement`](skills/implement) |
| `tdd` | 红绿循环测试驱动开发参考：定义好测试标准、测试位置、Mock 边界与循环纪律 | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/tdd)（MIT） | 2026-12-11（[`5bcbaba`](https://github.com/mattpocock/skills/commit/5bcbabacf49c8158152a05ce361e0b5b846dd888)） | 2026-12-31 | [`skills/tdd`](skills/tdd) |
| `codebase-design` | 深度模块设计共享词汇与方法论（深模块、接缝、适配器、二次设计等），辅助架构与测试接口决策 | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/codebase-design)（MIT） | 2026-10-29（[`7739eae`](https://github.com/mattpocock/skills/commit/7739eaed7f8f3915437a8def198a6d0d7206dbc7)） | 2026-12-31 | [`skills/codebase-design`](skills/codebase-design) |
| `code-review` | 并行双子代理审查变更：分别从编码规范（含代码异味基线）与 Spec 契合度两轴独立报告 | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/code-review)（MIT） | 2026-12-14（[`665a2d0`](https://github.com/mattpocock/skills/commit/665a2d04a818b88e57e5f535f958794134857c25)） | 2026-12-31 | [`skills/code-review`](skills/code-review) |
| `retro` | 对编码会话进行复盘，从导航指针、自动化护栏、编码规范、工具效率等维度提出环境改进建议 | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/retro)（MIT） | 2026-12-04（[`b6bfc4e`](https://github.com/mattpocock/skills/commit/b6bfc4e8dc8520259ea3f8a396e37a36bc85deb6)） | 2026-12-31 | [`skills/retro`](skills/retro) |
| `writing-for-agents` | 面向 Agent 编写 Skill、`AGENTS.md` / `CLAUDE.md` 与引导文档的写作指南与信息层级原则 | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/productivity/writing-for-agents)（MIT） | 2026-08-19（[`3216582`](https://github.com/mattpocock/skills/commit/321658273cb1d20b76026717d027d505790106d4)） | 2026-12-31 | [`skills/writing-for-agents`](skills/writing-for-agents) |
| `improve-codebase-architecture` | 扫描代码库寻找模块深化（deepening）重构机会，生成可视化 HTML 报告并对选定方案展开多轮拷问 | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/improve-codebase-architecture)（MIT） | 2026-12-27（[`7abba51`](https://github.com/mattpocock/skills/commit/7abba51febbd2ba636a1b9198192ab673f650af2)） | 2026-12-31 | [`skills/improve-codebase-architecture`](skills/improve-codebase-architecture) |
| `diagnosing-bugs` | 疑难 Bug 与性能回退的系统排障闭环：先构造可复现的快速红绿反馈循环，再最小化、提可证伪假设、插桩定位并补回归测试 | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/diagnosing-bugs)（MIT） | 2026-10-07（[`f3fc563`](https://github.com/mattpocock/skills/commit/f3fc5632f401156837ee3872f14fe33ccf1024ea)） | 2026-12-31 | [`skills/diagnosing-bugs`](skills/diagnosing-bugs) |

### 详细说明

#### `setup-matt-pocock-skills`

- **用途**：首次在仓库中启用工程类技能前运行的配置技能（`disable-model-invocation: true`）。探测仓库现状并与用户确认后，生成 `docs/agents/issue-tracker.md`、`docs/agents/domain.md`（以及启用 `triage` 时的 `docs/agents/triage-labels.md`），并在 `CLAUDE.md` 或 `AGENTS.md` 中写入 `## Agent skills` 导航块。
- **来源**：[`mattpocock/skills/skills/engineering/setup-matt-pocock-skills`](https://github.com/mattpocock/skills/tree/main/skills/engineering/setup-matt-pocock-skills)（作者：Matt Pocock，协议：MIT License）
- **上游版本**：`main` 分支 [`6634aff3416b6cd9cc6ac825ab68349096ff35eb`](https://github.com/mattpocock/skills/commit/6634aff3416b6cd9cc6ac825ab68349096ff35eb)（更新于 `2026-12-19`）
- **同步时间**：`2026-12-31`
- **包含文件**：[`SKILL.md`](skills/setup-matt-pocock-skills/SKILL.md)、[`domain.md`](skills/setup-matt-pocock-skills/domain.md)、[`issue-tracker-github.md`](skills/setup-matt-pocock-skills/issue-tracker-github.md)、[`issue-tracker-gitlab.md`](skills/setup-matt-pocock-skills/issue-tracker-gitlab.md)、[`issue-tracker-local.md`](skills/setup-matt-pocock-skills/issue-tracker-local.md)、[`triage-labels.md`](skills/setup-matt-pocock-skills/triage-labels.md)、[`agents/openai.yaml`](skills/setup-matt-pocock-skills/agents/openai.yaml)

#### `setup-superpowers`

- **用途**：显式调用技能（`disable-model-invocation: true`）。在不合并上游仓库的前提下，探测当前机器已安装的 Coding Agent（覆盖 Claude Code、Antigravity、Cursor、Codex、Gemini CLI、Copilot CLI、OpenCode 等 16 个平台），引导执行或输出 `obra/superpowers` 官方安装/更新命令，并可按需在 `CLAUDE.md` / `AGENTS.md` 写入与 `ai-skills` 的共存优先级规则及完成安装验收。
- **依赖文件**：[`external-skills.json`](external-skills.json)、[`scripts/sync-external-skills.mjs`](scripts/sync-external-skills.mjs)（在仓库外也可依据 `references/platforms.md` 独立运行）
- **来源**：自建（安装命令核对自 [`obra/superpowers`](https://github.com/obra/superpowers) `v7.1.0`，MIT License）
- **上游版本**：`v7.1.0` [`522986dabe61efd8bee711a6ffe30df679cf6195`](https://github.com/obra/superpowers/commit/522986dabe61efd8bee711a6ffe30df679cf6195)（更新于 `2026-12-12`）
- **同步时间**：`2026-12-31`
- **包含文件**：[`SKILL.md`](skills/setup-superpowers/SKILL.md)、[`references/platforms.md`](skills/setup-superpowers/references/platforms.md)、[`agents/openai.yaml`](skills/setup-superpowers/agents/openai.yaml)

#### `setup-archify`

- **用途**：显式调用技能（`disable-model-invocation: true`）。参考 `setup-superpowers` 风格设计的幂等安装与校验技能，专用于安装 [`tt-a1i/archify`](https://github.com/tt-a1i/archify)（核心 `archify` + 配套 `archify-pr`）：按顺序执行 `Node.js >= 18` 环境预检、范围与目标 Agent 确认、只读上游探测、目标目录冲突保护（绝不覆盖未托管文件）、主源/GitHub 备用源安装（网络异常最多重试一次）、强制 `doctor` 自检并输出明确 `PASS / FAIL / SKIPPED` 结果。可由 `sync-external-skills` 自动调度，也可独立运行。
- **依赖文件**：[`external-skills.json`](external-skills.json)、[`scripts/sync-external-skills.mjs`](scripts/sync-external-skills.mjs)（在仓库外也可直接使用 `npx -y skills@latest` 独立运行）
- **来源**：自建（对接 [`tt-a1i/archify`](https://github.com/tt-a1i/archify) `v3.5.0`，Apache-2.0 License）
- **上游版本**：`v3.5.0` [`e34325a0509413d9e69b4c7a51ad7d79e6f28ab8`](https://github.com/tt-a1i/archify/commit/e34325a0509413d9e69b4c7a51ad7d79e6f28ab8)（更新于 `2026-12-27`）
- **同步时间**：`2026-12-31`
- **包含文件**：[`SKILL.md`](skills/setup-archify/SKILL.md)、[`agents/openai.yaml`](skills/setup-archify/agents/openai.yaml)

#### `setup-openspec`

- **用途**：显式调用技能（`disable-model-invocation: true`）。专用于安装、初始化并校验 [`Fission-AI/OpenSpec`](https://github.com/Fission-AI/OpenSpec) 增量规范工作流：预检环境、确认独立二进制 / Homebrew / npm（Node >= 22.20.0）安装方式与目标项目、执行 `openspec init` 与可选 Profile 配置、提示与 `ai-skills` 的轻量/重型共存边界并验证版本与产物。
- **依赖文件**：[`external-skills.json`](external-skills.json)、[`scripts/sync-external-skills.mjs`](scripts/sync-external-skills.mjs)
- **来源**：自建（对接 [`Fission-AI/OpenSpec`](https://github.com/Fission-AI/OpenSpec) `v2.5.0`，MIT License）
- **上游版本**：`v2.5.0` [`7c853de78c51fc31a2728296f38eae754b9798d5`](https://github.com/Fission-AI/OpenSpec/commit/7c853de78c51fc31a2728296f38eae754b9798d5)（更新于 `2026-12-29`）
- **同步时间**：`2027-01-01`
- **包含文件**：[`SKILL.md`](skills/setup-openspec/SKILL.md)、[`agents/openai.yaml`](skills/setup-openspec/agents/openai.yaml)

#### `setup-graphify`

- **用途**：显式调用技能（`disable-model-invocation: true`）。专用于安装、注册并校验 [`Graphify-Labs/graphify`](https://github.com/Graphify-Labs/graphify)：预检 Python `3.11.5–3.14` 与 `uv` / `pipx`、强校验官方 PyPI 包名 `graphifyy`（双 `y` 防仿冒包）、按平台与作用域（全局 / `--project`）注册 `/graphify` 技能，并明示本地 AST 解析与严格 Hook 边界。
- **依赖文件**：[`external-skills.json`](external-skills.json)、[`scripts/sync-external-skills.mjs`](scripts/sync-external-skills.mjs)
- **来源**：自建（对接 [`Graphify-Labs/graphify`](https://github.com/Graphify-Labs/graphify) `v0.9.140`，Apache-2.0 License）
- **上游版本**：`v0.9.140` [`6f8b2d1da28a9b53b7282ea2bfdaa90f1032f770`](https://github.com/Graphify-Labs/graphify/commit/6f8b2d1da28a9b53b7282ea2bfdaa90f1032f770)（更新于 `2027-01-01`）
- **同步时间**：`2027-01-01`
- **包含文件**：[`SKILL.md`](skills/setup-graphify/SKILL.md)、[`agents/openai.yaml`](skills/setup-graphify/agents/openai.yaml)

#### `sync-external-skills`

- **用途**：显式调用技能（`disable-model-invocation: true`）。统一调度 [`external-skills.json`](external-skills.json) 中登记的外部重型 Skills：当条目声明了专用 `setupSkill`（`setup-archify`、`setup-superpowers`、`setup-openspec`、`setup-graphify`）时优先按其流程执行；其余条目走通用 [`scripts/sync-external-skills.mjs`](scripts/sync-external-skills.mjs) 安装与校验流程。
- **依赖**：[`setup-archify`](skills/setup-archify)、[`setup-superpowers`](skills/setup-superpowers)、[`setup-openspec`](skills/setup-openspec)、[`setup-graphify`](skills/setup-graphify)、[`external-skills.json`](external-skills.json)、[`scripts/sync-external-skills.mjs`](scripts/sync-external-skills.mjs)
- **来源**：本仓库自建
- **更新时间**：`2027-01-01`
- **包含文件**：[`SKILL.md`](skills/sync-external-skills/SKILL.md)、[`agents/openai.yaml`](skills/sync-external-skills/agents/openai.yaml)

#### `ponytail`

- **用途**：反过度设计与最小完整改动护栏（可自动触发或 `/ponytail lite|full|ultra` 显式切换）。动手前先理清调用方/测试/夹具范围，严格按“是否需要存在 → 复用现有代码 → 标准库/平台特性 → 已装依赖 → 清晰一行 → 最少新代码”顺序决策；严守绝不削减信任边界校验、防数据丢失错误处理、安全与可访问性的底线。
- **来源**：[`DietrichGebert/ponytail/skills/ponytail`](https://github.com/DietrichGebert/ponytail/tree/main/skills/ponytail)（作者：Dietrich Gebert，协议：MIT License）
- **上游版本**：`main` 分支 [`df9e89941d50419fd5bcf1de41e28097f1db49b2`](https://github.com/DietrichGebert/ponytail/commit/df9e89941d50419fd5bcf1de41e28097f1db49b2)（更新于 `2026-10-16`）
- **同步时间**：`2027-01-01`
- **包含文件**：[`SKILL.md`](skills/ponytail/SKILL.md)、[`agents/openai.yaml`](skills/ponytail/agents/openai.yaml)

#### `council`

- **用途**：面向模糊决策、架构权衡与 Go/No-Go 判断的四声部反锚定辩论技能。先由当前主代理独立写下 Architect 初始立场，再并行启动三个不带完整历史对话的隔离上下文子代理（Skeptic 挑战前提、Pragmatist 追求现实落地、Critic 挖掘下行风险），最后按偏见护栏公开各声部立场与最强异见并给出综合裁决。
- **来源**：[`affaan-m/ECC/skills/council`](https://github.com/affaan-m/ECC/tree/main/skills/council)（协议：MIT License）
- **上游版本**：`main` 分支 [`db7f2a6fd5b013d56ec0ba0cfc547ba77baddbce`](https://github.com/affaan-m/ECC/commit/db7f2a6fd5b013d56ec0ba0cfc547ba77baddbce)（更新于 `2026-06-11`）
- **同步时间**：`2027-01-01`
- **包含文件**：[`SKILL.md`](skills/council/SKILL.md)、[`agents/openai.yaml`](skills/council/agents/openai.yaml)

#### `triage`

- **用途**：显式调用技能（`disable-model-invocation: true`）。沿规范化状态机分诊项目 Issue 与外部 PR（`bug`/`enhancement` + `needs-triage`/`needs-info`/`ready-for-agent`/`ready-for-human`/`wontfix`），必要时调用 `grilling` 与 `domain-modeling` 澄清需求，撰写可供 AFK Agent 接手的 Brief（`AGENT-BRIEF.md`），并将拒绝范围的决策沉淀至 `.out-of-scope/`（`OUT-OF-SCOPE.md`）。
- **依赖**：[`grilling`](skills/grilling)、[`domain-modeling`](skills/domain-modeling)；**前置配置**：[`setup-matt-pocock-skills`](skills/setup-matt-pocock-skills)
- **来源**：[`mattpocock/skills/skills/engineering/triage`](https://github.com/mattpocock/skills/tree/main/skills/engineering/triage)（作者：Matt Pocock，协议：MIT License）
- **上游版本**：`main` 分支 [`d80fa0f4ebe0c5714af0adf8670336065233ecc6`](https://github.com/mattpocock/skills/commit/d80fa0f4ebe0c5714af0adf8670336065233ecc6)（更新于 `2026-09-17`）
- **同步时间**：`2027-01-01`
- **包含文件**：[`SKILL.md`](skills/triage/SKILL.md)、[`AGENT-BRIEF.md`](skills/triage/AGENT-BRIEF.md)、[`OUT-OF-SCOPE.md`](skills/triage/OUT-OF-SCOPE.md)、[`agents/openai.yaml`](skills/triage/agents/openai.yaml)

#### `wayfinder`

- **用途**：显式调用技能（`disable-model-invocation: true`）。面向超出单次 Agent 会话容量的大型模糊目标，在 Issue Tracker 上维护一张共享决策地图（`wayfinder:map`）与按原生阻塞关系组织的决策子工单（`research` / `prototype` / `grilling` / `task`），借助“战争迷雾（Fog of war）”逐个推进前沿决策直至落地方案完全清晰。
- **依赖**：[`grilling`](skills/grilling)、[`domain-modeling`](skills/domain-modeling)、[`research`](skills/research)、[`prototype`](skills/prototype)；**前置配置**：[`setup-matt-pocock-skills`](skills/setup-matt-pocock-skills)
- **来源**：[`mattpocock/skills/skills/engineering/wayfinder`](https://github.com/mattpocock/skills/tree/main/skills/engineering/wayfinder)（作者：Matt Pocock，协议：MIT License）
- **上游版本**：`main` 分支 [`61703f8f71d668e40369940cc95e0d758d02e67b`](https://github.com/mattpocock/skills/commit/61703f8f71d668e40369940cc95e0d758d02e67b)（更新于 `2026-12-17`）
- **同步时间**：`2027-01-01`
- **包含文件**：[`SKILL.md`](skills/wayfinder/SKILL.md)、[`agents/openai.yaml`](skills/wayfinder/agents/openai.yaml)

#### `research`

- **用途**：作为 `wayfinder` 的 AFK 调研依赖同时可独立使用。系统调研官方文档、第三方 API 或本地知识库，提炼准确、可溯源的事实发现以支撑后续决策。
- **来源**：[`mattpocock/skills/skills/engineering/research`](https://github.com/mattpocock/skills/tree/main/skills/engineering/research)（作者：Matt Pocock，协议：MIT License）
- **上游版本**：`main` 分支 [`7739eaed7f8f3915437a8def198a6d0d7206dbc7`](https://github.com/mattpocock/skills/commit/7739eaed7f8f3915437a8def198a6d0d7206dbc7)（更新于 `2026-10-29`）
- **同步时间**：`2027-01-01`
- **包含文件**：[`SKILL.md`](skills/research/SKILL.md)、[`agents/openai.yaml`](skills/research/agents/openai.yaml)

#### `prototype`

- **用途**：作为 `wayfinder` 的 HITL 原型验证依赖同时可独立使用。针对“行为怎么运行”或“交互怎么呈现”等关键疑问，分别按 `LOGIC.md` 或 `UI.md` 快速构建最小可验证原型并回链至决策记录。
- **来源**：[`mattpocock/skills/skills/engineering/prototype`](https://github.com/mattpocock/skills/tree/main/skills/engineering/prototype)（作者：Matt Pocock，协议：MIT License）
- **上游版本**：`main` 分支 [`328fd0e646d0e2dc2dc3ed9cbee6d88bf99be9c7`](https://github.com/mattpocock/skills/commit/328fd0e646d0e2dc2dc3ed9cbee6d88bf99be9c7)（更新于 `2026-12-04`）
- **同步时间**：`2027-01-01`
- **包含文件**：[`SKILL.md`](skills/prototype/SKILL.md)、[`LOGIC.md`](skills/prototype/LOGIC.md)、[`UI.md`](skills/prototype/UI.md)、[`agents/openai.yaml`](skills/prototype/agents/openai.yaml)

#### `grilling`

- **用途**：对计划、设计决策或想法进行系统性的多轮追问（设计树 + 前沿问题分轮提出 + 推荐选项），在动手前消除隐含假设并对齐共识；需要查证环境事实时优先自行派发独立上下文的子代理核查，而非向用户提问。
- **来源**：[`mattpocock/skills/skills/productivity/grilling`](https://github.com/mattpocock/skills/tree/main/skills/productivity/grilling)（作者：Matt Pocock，协议：MIT License）
- **上游版本**：`main` 分支 [`5f1b898d6bba14deb58e3055ae5333753333b245`](https://github.com/mattpocock/skills/commit/5f1b898d6bba14deb58e3055ae5333753333b245)（更新于 `2026-12-27`）
- **同步时间**：`2026-12-31`
- **包含文件**：[`SKILL.md`](skills/grilling/SKILL.md)、[`agents/openai.yaml`](skills/grilling/agents/openai.yaml)

#### `grill-with-docs`

- **用途**：组合技能（默认需显式调用，`disable-model-invocation: true`）。依次调用 `grilling` 和 `domain-modeling`，在通过多轮追问打磨方案或设计的同时，实时生成并更新术语表（Glossary）与架构决策记录（ADR）。
- **依赖**：[`grilling`](skills/grilling)、[`domain-modeling`](skills/domain-modeling)
- **来源**：[`mattpocock/skills/skills/engineering/grill-with-docs`](https://github.com/mattpocock/skills/tree/main/skills/engineering/grill-with-docs)（作者：Matt Pocock，协议：MIT License）
- **上游版本**：`main` 分支 [`447ca70872026d5b79d6073a546dac082117fed7`](https://github.com/mattpocock/skills/commit/447ca70872026d5b79d6073a546dac082117fed7)（更新于 `2026-08-15`）
- **同步时间**：`2026-12-31`
- **包含文件**：[`SKILL.md`](skills/grill-with-docs/SKILL.md)、[`agents/openai.yaml`](skills/grill-with-docs/agents/openai.yaml)

#### `domain-modeling`

- **用途**：作为 `grill-with-docs` 的前置依赖同时可独立使用。在设计与代码讨论中主动识别模糊或冲突术语、结合具体边界场景推敲领域边界，并按规范实时维护 `GLOSSARY.md` 以及在满足“难以逆转 + 缺少上下文令人意外 + 存在真实权衡”三个条件时记录 ADR。
- **来源**：[`mattpocock/skills/skills/engineering/domain-modeling`](https://github.com/mattpocock/skills/tree/main/skills/engineering/domain-modeling)（作者：Matt Pocock，协议：MIT License）
- **上游版本**：`main` 分支 [`9ea1c1c10c8cb59cb34d2f9f3c9f20199c144280`](https://github.com/mattpocock/skills/commit/9ea1c1c10c8cb59cb34d2f9f3c9f20199c144280)（更新于 `2026-12-23`）
- **同步时间**：`2026-12-31`
- **包含文件**：[`SKILL.md`](skills/domain-modeling/SKILL.md)、[`ADR-FORMAT.md`](skills/domain-modeling/ADR-FORMAT.md)、[`GLOSSARY-FORMAT.md`](skills/domain-modeling/GLOSSARY-FORMAT.md)、[`agents/openai.yaml`](skills/domain-modeling/agents/openai.yaml)

#### `to-spec`

- **用途**：显式调用技能（`disable-model-invocation: true`）。直接综合当前会话共识与代码库调研结果（不再重复访谈），先与用户确认测试接缝（seam），再按模板输出包含问题陈述、方案、详尽用户故事、实现决策、测试决策与范围排除的 Spec，并发布到配置好的 Issue Tracker。
- **前置配置**：[`setup-matt-pocock-skills`](skills/setup-matt-pocock-skills)
- **来源**：[`mattpocock/skills/skills/engineering/to-spec`](https://github.com/mattpocock/skills/tree/main/skills/engineering/to-spec)（作者：Matt Pocock，协议：MIT License）
- **上游版本**：`main` 分支 [`5c89081d4bbeb3d039a42093653f90bb698d780e`](https://github.com/mattpocock/skills/commit/5c89081d4bbeb3d039a42093653f90bb698d780e)（更新于 `2026-08-19`）
- **同步时间**：`2026-12-31`
- **包含文件**：[`SKILL.md`](skills/to-spec/SKILL.md)、[`agents/openai.yaml`](skills/to-spec/agents/openai.yaml)

#### `to-tickets`

- **用途**：显式调用技能（`disable-model-invocation: true`）。将计划、Spec 或对话拆分为可独立验证的垂直切片（tracer-bullet）工单（大范围重构则按 expand–contract 序列拆批），标明 `Blocked by` 依赖关系，经用户确认粒度后发布到本地 `.scratch/` 或 GitHub/GitLab 等 Issue Tracker。
- **前置配置**：[`setup-matt-pocock-skills`](skills/setup-matt-pocock-skills)
- **来源**：[`mattpocock/skills/skills/engineering/to-tickets`](https://github.com/mattpocock/skills/tree/main/skills/engineering/to-tickets)（作者：Matt Pocock，协议：MIT License）
- **上游版本**：`main` 分支 [`255351f0a1d3a3a1b6fcf87200c1110f5e8c5777`](https://github.com/mattpocock/skills/commit/255351f0a1d3a3a1b6fcf87200c1110f5e8c5777)（更新于 `2026-11-29`）
- **同步时间**：`2026-12-31`
- **包含文件**：[`SKILL.md`](skills/to-tickets/SKILL.md)、[`agents/openai.yaml`](skills/to-tickets/agents/openai.yaml)

#### `implement`

- **用途**：显式调用技能（`disable-model-invocation: true`）。根据 Spec 或工单编号拉取上下文并实施开发：修改行为前先调用 `tdd`，过程中持续运行类型检查与单文件测试，末尾跑全量测试并提交，随后自动调用 `code-review` 审查本次会话的全部提交并补提交修复。
- **依赖**：[`tdd`](skills/tdd)、[`code-review`](skills/code-review)
- **来源**：[`mattpocock/skills/skills/engineering/implement`](https://github.com/mattpocock/skills/tree/main/skills/engineering/implement)（作者：Matt Pocock，协议：MIT License）
- **上游版本**：`main` 分支 [`a4351dd7ce7ab86cc94a183efb05abaccbae2470`](https://github.com/mattpocock/skills/commit/a4351dd7ce7ab86cc94a183efb05abaccbae2470)（更新于 `2026-12-27`）
- **同步时间**：`2026-12-31`
- **包含文件**：[`SKILL.md`](skills/implement/SKILL.md)、[`agents/openai.yaml`](skills/implement/agents/openai.yaml)

#### `tdd`

- **用途**：作为 `implement` 的依赖同时可独立使用。规范红 → 绿 TDD 循环，聚焦外部行为而非实现细节，提供好/坏测试范例与 Mock 原则；当模块接口形态或测试接缝不明确时，调用 `codebase-design` 获取共享设计词汇。
- **依赖**：[`codebase-design`](skills/codebase-design)
- **来源**：[`mattpocock/skills/skills/engineering/tdd`](https://github.com/mattpocock/skills/tree/main/skills/engineering/tdd)（作者：Matt Pocock，协议：MIT License）
- **上游版本**：`main` 分支 [`5bcbabacf49c8158152a05ce361e0b5b846dd888`](https://github.com/mattpocock/skills/commit/5bcbabacf49c8158152a05ce361e0b5b846dd888)（更新于 `2026-12-11`）
- **同步时间**：`2026-12-31`
- **包含文件**：[`SKILL.md`](skills/tdd/SKILL.md)、[`tests.md`](skills/tdd/tests.md)、[`mocking.md`](skills/tdd/mocking.md)、[`agents/openai.yaml`](skills/tdd/agents/openai.yaml)

#### `codebase-design`

- **用途**：作为 `tdd` 的依赖参考同时可独立使用。定义深度模块设计（deep modules、interface、depth、seam、adapter、leverage、locality）的统一术语与方法，配套模块深化指南与“设计两次（Design It Twice）”方法论。
- **来源**：[`mattpocock/skills/skills/engineering/codebase-design`](https://github.com/mattpocock/skills/tree/main/skills/engineering/codebase-design)（作者：Matt Pocock，协议：MIT License）
- **上游版本**：`main` 分支 [`7739eaed7f8f3915437a8def198a6d0d7206dbc7`](https://github.com/mattpocock/skills/commit/7739eaed7f8f3915437a8def198a6d0d7206dbc7)（更新于 `2026-10-29`）
- **同步时间**：`2026-12-31`
- **包含文件**：[`SKILL.md`](skills/codebase-design/SKILL.md)、[`DEEPENING.md`](skills/codebase-design/DEEPENING.md)、[`DESIGN-IT-TWICE.md`](skills/codebase-design/DESIGN-IT-TWICE.md)、[`agents/openai.yaml`](skills/codebase-design/agents/openai.yaml)

#### `code-review`

- **用途**：对指定基线（分支、提交或 tag）以来的变更进行双轴并行审查：独立上下文的两个子代理分别核查 **Standards**（仓库编码规范 + Fowler 代码异味基线）与 **Spec**（需求遗漏、范围蔓延、实现偏差），汇总时严格分轴呈现、互不掩盖。
- **前置配置**：[`setup-matt-pocock-skills`](skills/setup-matt-pocock-skills)
- **来源**：[`mattpocock/skills/skills/engineering/code-review`](https://github.com/mattpocock/skills/tree/main/skills/engineering/code-review)（作者：Matt Pocock，协议：MIT License）
- **上游版本**：`main` 分支 [`665a2d04a818b88e57e5f535f958794134857c25`](https://github.com/mattpocock/skills/commit/665a2d04a818b88e57e5f535f958794134857c25)（更新于 `2026-12-14`）
- **同步时间**：`2026-12-31`
- **包含文件**：[`SKILL.md`](skills/code-review/SKILL.md)、[`agents/openai.yaml`](skills/code-review/agents/openai.yaml)

#### `retro`

- **用途**：显式调用技能（`disable-model-invocation: true`）。对编码会话做系统复盘，调用 `writing-for-agents` 作为引导文档规范，从导航指针、自动化检查护栏、编码规范、全局 `AGENTS.md` 瘦身、工具调用效率、无效指令与信息获取七个维度，按严重度提出环境改进建议。
- **依赖**：[`writing-for-agents`](skills/writing-for-agents)
- **来源**：[`mattpocock/skills/skills/engineering/retro`](https://github.com/mattpocock/skills/tree/main/skills/engineering/retro)（作者：Matt Pocock，协议：MIT License）
- **上游版本**：`main` 分支 [`b6bfc4e8dc8520259ea3f8a396e37a36bc85deb6`](https://github.com/mattpocock/skills/commit/b6bfc4e8dc8520259ea3f8a396e37a36bc85deb6)（更新于 `2026-12-04`）
- **同步时间**：`2026-12-31`
- **包含文件**：[`SKILL.md`](skills/retro/SKILL.md)、[`agents/openai.yaml`](skills/retro/agents/openai.yaml)

#### `writing-for-agents`

- **用途**：作为 `retro` 的依赖参考同时可独立使用。总结面向 Agent 的文档（Skill、`AGENTS.md` / `CLAUDE.md`、参考文档）写作原则，涵盖上下文指针、上下文负载控制、信息层级与 Skill 触发机制设计。
- **来源**：[`mattpocock/skills/skills/productivity/writing-for-agents`](https://github.com/mattpocock/skills/tree/main/skills/productivity/writing-for-agents)（作者：Matt Pocock，协议：MIT License）
- **上游版本**：`main` 分支 [`321658273cb1d20b76026717d027d505790106d4`](https://github.com/mattpocock/skills/commit/321658273cb1d20b76026717d027d505790106d4)（更新于 `2026-08-19`）
- **同步时间**：`2026-12-31`
- **包含文件**：[`SKILL.md`](skills/writing-for-agents/SKILL.md)、[`SKILL-MECHANICS.md`](skills/writing-for-agents/SKILL-MECHANICS.md)、[`agents/openai.yaml`](skills/writing-for-agents/agents/openai.yaml)

#### `improve-codebase-architecture`

- **用途**：显式调用技能（`disable-model-invocation: true`）。优先结合近期提交热点、`GLOSSARY.md` 与 `docs/adr/` 扫描代码库，识别浅模块与架构摩擦并生成包含 Before/After 可视化对比图（Tailwind + Mermaid/SVG）的独立 HTML 报告；用户选定候选重构项后，依次调用 `grilling` 与 `domain-modeling` 深入推敲设计，并在需要探索替代接口时使用 `codebase-design` 的“设计两次”模式。
- **依赖**：[`codebase-design`](skills/codebase-design)、[`grilling`](skills/grilling)、[`domain-modeling`](skills/domain-modeling)
- **来源**：[`mattpocock/skills/skills/engineering/improve-codebase-architecture`](https://github.com/mattpocock/skills/tree/main/skills/engineering/improve-codebase-architecture)（作者：Matt Pocock，协议：MIT License）
- **上游版本**：`main` 分支 [`7abba51febbd2ba636a1b9198192ab673f650af2`](https://github.com/mattpocock/skills/commit/7abba51febbd2ba636a1b9198192ab673f650af2)（更新于 `2026-12-27`）
- **同步时间**：`2026-12-31`
- **包含文件**：[`SKILL.md`](skills/improve-codebase-architecture/SKILL.md)、[`HTML-REPORT.md`](skills/improve-codebase-architecture/HTML-REPORT.md)、[`agents/openai.yaml`](skills/improve-codebase-architecture/agents/openai.yaml)

#### `diagnosing-bugs`

- **用途**：面向疑难 Bug 与性能回退的六阶段排障纪律：1）先构造可自动化、快速、确定性的红绿复现反馈循环（必要时通过 `scripts/hitl-loop.template.sh` 驱动人工复现），全程脱敏；2）稳定复现并最小化场景；3）生成 3–5 个排序的可证伪假设；4）单变量定点调试/带标签日志插桩（性能问题先量化再二分）；5）在正确接缝补齐回归测试后修复；6）验证并彻底清理调试代码与临时产物。
- **来源**：[`mattpocock/skills/skills/engineering/diagnosing-bugs`](https://github.com/mattpocock/skills/tree/main/skills/engineering/diagnosing-bugs)（作者：Matt Pocock，协议：MIT License）
- **上游版本**：`main` 分支 [`f3fc5632f401156837ee3872f14fe33ccf1024ea`](https://github.com/mattpocock/skills/commit/f3fc5632f401156837ee3872f14fe33ccf1024ea)（更新于 `2026-10-07`）
- **同步时间**：`2026-12-31`
- **包含文件**：[`SKILL.md`](skills/diagnosing-bugs/SKILL.md)、[`scripts/hitl-loop.template.sh`](skills/diagnosing-bugs/scripts/hitl-loop.template.sh)、[`agents/openai.yaml`](skills/diagnosing-bugs/agents/openai.yaml)

## 外部重型 Skills（清单管理）

对于体积较大、自带完整运行时引擎或依赖平台原生插件 / Hooks 的技能（不适合直接拷贝源码入库，避免仓库膨胀与功能缺失），统一登记在 [`external-skills.json`](external-skills.json)，通过 [`sync-external-skills`](skills/sync-external-skills)（优先按各条目对应的专用 `setup-*` Skill 执行）或 [`scripts/sync-external-skills.mjs`](scripts/sync-external-skills.mjs) 按需同步安装。

| 清单 ID | 包含技能 | 专用安装 Skill | 说明 | 来源 / 协议 | 版本与上游更新时间 | 记录时间 | 环境要求 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `archify` | `archify`、`archify-pr` | [`setup-archify`](skills/setup-archify) | 将想法、Mermaid 草稿或代码仓库生成离线可交互、可编辑的 10 种 HTML 图表与一页式解答，附带 PR/MR 走查技能 | [tt-a1i/archify](https://github.com/tt-a1i/archify)（Apache-2.0） | [`v3.5.0`](https://github.com/tt-a1i/archify/releases/tag/v3.5.0) / 2026-12-27（[`e34325a`](https://github.com/tt-a1i/archify/commit/e34325a0509413d9e69b4c7a51ad7d79e6f28ab8)） | 2026-12-31 | Node.js >= 18 |
| `superpowers` | 15 个方法论技能（`brainstorming`、`writing-plans`、`test-driven-development`、`systematic-debugging`、`subagent-driven-development` 等） | [`setup-superpowers`](skills/setup-superpowers) | 完整的 AI 编程方法论与多平台插件套件（含 Session Hooks），覆盖需求澄清、计划、TDD、子代理并行开发、排障与代码审查 | [obra/superpowers](https://github.com/obra/superpowers)（MIT） | [`v7.1.0`](https://github.com/obra/superpowers/releases/tag/v7.1.0) / 2026-12-12（[`522986d`](https://github.com/obra/superpowers/commit/522986dabe61efd8bee711a6ffe30df679cf6195)） | 2026-12-31 | 目标 Agent 插件 / 扩展机制 |
| `openspec` | 8 个增量规范技能（`openspec-explore`、`openspec-propose`、`openspec-verify-change`、`openspec-bulk-archive-change` 等） | [`setup-openspec`](skills/setup-openspec) | 面向存量代码库演进的轻量级 Delta Specs CLI 与工作流套件，将当前系统事实与并行变更解耦，防止长周期文档漂移 | [Fission-AI/OpenSpec](https://github.com/Fission-AI/OpenSpec)（MIT） | [`v2.5.0`](https://github.com/Fission-AI/OpenSpec/releases/tag/v2.5.0) / 2026-12-29（[`7c853de`](https://github.com/Fission-AI/OpenSpec/commit/7c853de78c51fc31a2728296f38eae754b9798d5)） | 2027-01-01 | 独立二进制 / Homebrew / npm (Node >= 22.20) |
| `graphify` | `graphify` | [`setup-graphify`](skills/setup-graphify) | 无向量库/无 Embedding 的本地代码与文档知识图谱（tree-sitter AST 解析），生成 `graph.html`、`GRAPH_REPORT.md` 与 `graph.json` 供跨会话查询 | [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify)（Apache-2.0） | [`v0.9.140`](https://github.com/Graphify-Labs/graphify/releases/tag/v0.9.140) / 2027-01-01（[`6f8b2d1`](https://github.com/Graphify-Labs/graphify/commit/6f8b2d1da28a9b53b7282ea2bfdaa90f1032f770)） | 2027-01-01 | Python 3.11.5–3.14 + `uv` / `pipx`（官方包名 `graphifyy`） |

### 同步安装与校验用法

```bash
# 1. 查看清单中的所有外部重型 Skills（直接无参运行默认仅输出帮助，防止误触安装）
node scripts/sync-external-skills.mjs --list

# 2. Archify：预演 / 安装到指定 Agent 全局目录（支持重复传多个 --agent 及 claude/agy/droid 等短别名，安装后自动跑版本比对与 doctor）
node scripts/sync-external-skills.mjs --skill archify --agent claude-code --global --dry-run
node scripts/sync-external-skills.mjs --skill archify --agent claude --agent codex --global --yes

# 3. Archify：主源超时时切换 GitHub 备用源，或按项目目录安装（去掉 --global）
node scripts/sync-external-skills.mjs --skill archify --source github --agent claude-code --global --yes
node scripts/sync-external-skills.mjs --skill archify --agent cursor --cwd /path/to/your-project --yes

# 4. Archify：单独复查已安装版本与 doctor 健康状态（不重新下载）
node scripts/sync-external-skills.mjs --skill archify --agent claude-code --global --verify

# 5. Superpowers：查看各 Agent 原生插件安装方式，或指定 CLI 型 Agent 预演 / 安装
node scripts/sync-external-skills.mjs --skill superpowers
node scripts/sync-external-skills.mjs --skill superpowers --agent agy --dry-run
node scripts/sync-external-skills.mjs --skill superpowers --agent claude-code

# 6. OpenSpec & Graphify：查看安装步骤或按平台预演/注册技能（Graphify 需先 uv tool install graphifyy）
node scripts/sync-external-skills.mjs --skill openspec --agent claude
node scripts/sync-external-skills.mjs --skill graphify --agent agy --dry-run
```

> **说明**：
> - `archify-pr` 依赖同级目录或全局已安装的 `archify`，同步脚本会默认将两者一并安装到同一目标位置，并在安装后自动校验伴生技能与 `skill-release.json` 版本。
> - `superpowers` 建议优先通过各 Agent 的原生插件机制安装（详细 16 平台命令见 [`skills/setup-superpowers/references/platforms.md`](skills/setup-superpowers/references/platforms.md)），以确保 `using-superpowers` 等 Session Hooks 正常工作。
> - `graphify` 官方 PyPI 包名为双 `y` 的 **`graphifyy`**（CLI 命令为 `graphify`），安装前务必核对包名；纯源码 AST 解析全程本地离线，不外发代码。

## 新增与维护规范

1. **分级收纳**：纯提示词、规范文档或轻量脚本类 Skill 直接入库到 `skills/<skill-name>/`；自带大型运行时引擎、预打包产物或平台原生插件/Hooks 的重型 Skill 登记到 [`external-skills.json`](external-skills.json) 并通过 [`sync-external-skills`](skills/sync-external-skills) / [`scripts/sync-external-skills.mjs`](scripts/sync-external-skills.mjs) 同步。
2. **语言约定**：所有内置 `skills/*/SKILL.md` 统一使用英文编写（面向多模型 Agent 与上游规范保持一致），仓库根目录 [`README.md`](README.md) 与清单说明使用中文（面向人阅读）。
3. **按场景拆分**：保持每个 Skill 职责单一、目标明确，避免将过多不相关流程混在一起。
4. **编写 `SKILL.md`**：清晰描述适用场景（何时触发）、标准执行流程、注意事项以及输出要求。
5. **同步更新索引**：新增或调整 Skill 后，及时更新本 README 中的清单表格与详细说明（注明来源、协议、上游更新时间与本地同步/记录时间）。
6. **提交前自动校验**：执行 `node scripts/validate-repo.mjs && node --test` 确保元数据、外部清单、相对链接与脚本测试全部通过（GitHub Actions CI 会在 PR/Push 时自动复核）。
7. **定期复盘**：结合实际使用反馈，精简冗余指令，补充踩坑记录与常见问题处理方式。
