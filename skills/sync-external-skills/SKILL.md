---
name: sync-external-skills
description: "Sync, install, and verify heavy external skills declared in external-skills.json, delegating to dedicated setup skills when defined."
disable-model-invocation: true
---

# Sync External Skills

按仓库根目录的 `external-skills.json` 清单，统一调度、同步安装并校验外部重型 AI Skills。

## 已接入的专用安装 Skill

当清单条目声明了 `setupSkill` 时，优先按对应的专用安装 Skill 流程执行（保证平台特例、目录冲突检查与健康自检完整执行）：

- `archify`（`tt-a1i/archify`，含 `archify` 与 `archify-pr`）→ [`skills/setup-archify/SKILL.md`](../setup-archify/SKILL.md)
- `superpowers`（`obra/superpowers`，含 15 个方法论技能与 Hooks）→ [`skills/setup-superpowers/SKILL.md`](../setup-superpowers/SKILL.md)

## 执行步骤

### 1. 读取清单并确定同步目标

运行以下命令列出当前清单中登记的全部外部技能：

```bash
node scripts/sync-external-skills.mjs --list
```

如果用户未指明要同步哪一个，展示清单内容并确认目标条目（默认可逐一同步清单中的所有条目）。

### 2. 优先按专用 `setupSkill` 流程执行

对每个选定的清单条目，检查 `external-skills.json` 中是否配置了 `setupSkill`：

- **存在 `setupSkill` 时**（例如 `archify` → `setup-archify`、`superpowers` → `setup-superpowers`）：
  - 注意：各 `setup-*` 技能均声明了 `disable-model-invocation: true`，不能依赖 Skill 工具由模型直接调起。
  - **在 `ai-skills` 仓库内**（存在 `skills/<setupSkill>/SKILL.md`）：直接读取 `skills/<setupSkill>/SKILL.md` 并完整遵循其步骤（含环境预检、安装范围确认、目录冲突保护、安装与校验）。
  - **在仓库外独立运行**（无法读取同级目录文件）：提示用户直接手动调用 `/<setupSkill>`，或经确认后回退执行下方通用脚本流程（步骤 3–5）。
  - 若同步多个条目，逐个完成并保留各自的安装与校验结果。
- **不存在 `setupSkill` 时**：执行下面的通用安装流程（步骤 3–5）。

### 3. 通用流程：安装前确认范围与目标 Agent

在执行实际安装前，先向用户确认以下两项（若用户已在指令中明确，直接沿用）：

1. **安装范围**：全局安装（`--global`）还是仅安装到指定项目目录（`--cwd <dir>`）。
2. **目标 Agent**：从清单的 `supportedAgents` 中选择（如 `claude-code`、`codex`、`cursor`、`opencode`、`github-copilot`、`devin`）。

在执行写入前，先检查目标 Agent 的技能目录下是否已存在同名技能或未受管理的自定义文件；如存在冲突，先告知用户再决定是否覆盖。可先用 `--dry-run` 展示即将执行的精确命令。

### 4. 通用流程：执行同步安装

```bash
node scripts/sync-external-skills.mjs \
  --skill <id> \
  --agent <agent> \
  [--global | --cwd <dir>] \
  --yes
```

- 如需一次性同步清单全部条目，显式传 `--all`（无参数运行脚本默认仅打印帮助，不会误触发安装）。
- 如主安装源超时或不可达，改用 `--source github` 重试一次：
  ```bash
  node scripts/sync-external-skills.mjs --skill <id> --source github --agent <agent> [--global | --cwd <dir>] --yes
  ```
- 如需先探测上游可用技能列表，可运行 `--discover`；如仅复查已安装技能状态，可运行 `--verify`。

### 5. 通用流程：安装后校验与汇总汇报

对于 `skills-cli` 类条目，脚本默认会在安装后自动比对 `skill-release.json` 版本并运行清单中 `verify` 定义的校验脚本（如 `doctor`）；如未定位到自定义路径，再按实际路径手动执行校验命令。最后汇总每个目标条目的：
- 技能名称、版本号与安装路径
- 校验命令的真实执行结果（`PASS` / `FAIL` / `SKIPPED`）
- 失败或跳过项的原样报错信息与后续建议

## 新增外部技能到清单的约定

当未来需要纳入新的外部重型 Skill 时：
1. 在 `external-skills.json` 中追加条目，完整记录 `id`、`repository`、`license`、`version`、`upstreamCommit`、`upstreamUpdatedAt`、`recordedAt`、`includedSkills`、`install` 和 `verify`。
2. 如该外部技能存在特定的冲突检查、平台差异或自检步骤，参考 `setup-archify` 新增对应的 `skills/setup-<id>/SKILL.md`，并在 `external-skills.json` 中登记 `"setupSkill": "setup-<id>"`，同时更新本文件顶部的 **已接入的专用安装 Skill** 列表。
3. 同步更新仓库根目录 `README.md` 中的清单表格与说明。
