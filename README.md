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

### 详细说明

#### `grilling`

- **用途**：对计划、设计决策或想法进行系统性的多轮追问（设计树 + 前沿问题分轮提出 + 推荐选项），在动手前消除隐含假设并对齐共识；需要查证环境事实时优先自行派发独立上下文的子代理核查，而非向用户提问。
- **来源**：[`mattpocock/skills/skills/productivity/grilling`](https://github.com/mattpocock/skills/tree/main/skills/productivity/grilling)（作者：Matt Pocock，协议：MIT License）
- **上游版本**：`main` 分支 [`5f1b898d6bba14deb58e3055ae5333753333b245`](https://github.com/mattpocock/skills/commit/5f1b898d6bba14deb58e3055ae5333753333b245)（更新于 `2026-12-27`）
- **同步时间**：`2026-12-31`
- **包含文件**：[`SKILL.md`](skills/grilling/SKILL.md)、[`agents/openai.yaml`](skills/grilling/agents/openai.yaml)

## 新增与维护规范

1. **按场景拆分**：保持每个 Skill 职责单一、目标明确，避免将过多不相关流程混在一起。
2. **编写 `SKILL.md`**：清晰描述适用场景（何时触发）、标准执行流程、注意事项以及输出要求。
3. **同步更新索引**：新增或调整 Skill 后，及时更新本 README 中的 **Skills 清单**（注明来源、协议、上游更新时间与本地同步时间）。
4. **定期复盘**：结合实际使用反馈，精简冗余指令，补充踩坑记录与常见问题处理方式。
