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
├── README.md
└── skills/
    └── <skill-name>/
        ├── SKILL.md          # 核心说明文档（包含触发条件、执行步骤与约束）
        ├── agents/           # 可选：不同 Agent 平台的配置元数据
        ├── scripts/          # 可选：配套的自动化脚本
        ├── references/       # 可选：参考文档、模板或示例
        └── assets/           # 可选：静态资源文件
```

## Skills 清单

| 名称 | 说明 | 来源 | 上游更新时间 | 同步时间 | 路径 |
| --- | --- | --- | --- | --- | --- |
| `grilling` | 以设计树多轮问答的方式深度拷问方案、决策或想法，帮助用户压力测试思路并达成共识 | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/productivity/grilling)（MIT） | 2026-12-27（[`5f1b898`](https://github.com/mattpocock/skills/commit/5f1b898d6bba14deb58e3055ae5333753333b245)） | 2026-12-31 | [`skills/grilling`](skills/grilling) |
| `grill-with-docs` | 组合 `grilling` 与 `domain-modeling`，在深度拷问方案与设计的同时持续沉淀 ADR 和术语表文档 | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/grill-with-docs)（MIT） | 2026-08-15（[`447ca70`](https://github.com/mattpocock/skills/commit/447ca70872026d5b79d6073a546dac082117fed7)） | 2026-12-31 | [`skills/grill-with-docs`](skills/grill-with-docs) |
| `domain-modeling` | 主动构建并打磨项目领域模型，在讨论设计时校准术语、维护 `GLOSSARY.md` 并谨慎沉淀架构决策记录（ADR） | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/domain-modeling)（MIT） | 2026-12-23（[`9ea1c1c`](https://github.com/mattpocock/skills/commit/9ea1c1c10c8cb59cb34d2f9f3c9f20199c144280)） | 2026-12-31 | [`skills/domain-modeling`](skills/domain-modeling) |

### 详细说明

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

## 新增与维护规范

1. **按场景拆分**：保持每个 Skill 职责单一、目标明确，避免将过多不相关流程混在一起。
2. **编写 `SKILL.md`**：清晰描述适用场景（何时触发）、标准执行流程、注意事项以及输出要求。
3. **同步更新索引**：新增或调整 Skill 后，及时更新本 README 中的 **Skills 清单**（注明来源、协议、上游更新时间与本地同步时间）。
4. **定期复盘**：结合实际使用反馈，精简冗余指令，补充踩坑记录与常见问题处理方式。
