---
name: setup-graphify
description: "Install, configure, and verify Graphify-Labs/graphify (local AST codebase knowledge graph CLI and assistant skill) with supply-chain and hook safety checks."
disable-model-invocation: true
---

# Set up Graphify

Install [`Graphify-Labs/graphify`](https://github.com/Graphify-Labs/graphify) (`v0.9.140`, Apache-2.0) and register its `/graphify` assistant skill for one or more Coding Agents without vendoring its Python runtime into `ai-skills`.

> **Supply-chain check**: The official PyPI package is **`graphifyy` (double-`y`)**, while the CLI command is `graphify`. Never install similarly named third-party packages.

Explore first, confirm with the user, then act. If only asked to install Graphify, do **not** index a repository or enable strict `PreToolUse` hooks unless explicitly requested.

## Process (in order)

### 1. Pre-flight environment check

Check prerequisites before asking or installing:

```bash
python3 --version
uv --version
pipx --version
graphify --version
```

- Requires Python `3.11.5–3.14` and `uv` (recommended) or `pipx`.
- If neither `uv` nor `pipx` is available (or Python is out of range), stop and report the exact versions before attempting installation.

### 2. Confirm install scope, target agent(s), and hook mode

Summarize what you detected and confirm in one concise message:

1. **CLI installation** (skip if `graphify` is already installed):
   - Recommended: `uv tool install graphifyy`
   - Alternative: `pipx install graphifyy`
2. **Skill registration scope**:
   - Global user profile (default) or project-local (`--project`, writes `.claude/skills/graphify/` or `.agents/skills/graphify/`).
3. **Target agent(s)**: e.g. `claude-code`, `antigravity`, `codex`, `cursor`, `opencode`, `github-copilot`, `gemini-cli`, `devin`, `factory-droid`, `hermes-agent`, `kimi-code`, `pi`, or `universal` (`--platform agents`).
4. **Data & hook boundary**: note that code AST parsing is 100% local (tree-sitter, zero LLM calls), while docs/PDFs/images use the assistant's model or a configured API key. Keep default (non-strict) hooks unless the user explicitly asks for `--strict`.

Wait for confirmation before running installs.

### 3. Install CLI and register assistant skill

1. Install the CLI via the confirmed package manager (`uv tool install graphifyy` or `pipx install graphifyy`).
2. Register the skill for each confirmed agent:
   - Inside `ai-skills` (preview or execute via manifest):
     ```bash
     node scripts/sync-external-skills.mjs --skill graphify --agent <agent> --dry-run
     node scripts/sync-external-skills.mjs --skill graphify --agent <agent>
     ```
   - Or directly with `graphify`:
     - Claude Code: `graphify install` (add `--project` for repo-scoped)
     - Google Antigravity: `graphify antigravity install`
     - Cursor: `graphify cursor install`
     - Codex: `graphify install --platform codex` *(invoke with `$graphify`)*
     - OpenCode: `graphify install --platform opencode`
     - GitHub Copilot CLI: `graphify install --platform copilot`
     - Gemini CLI: `graphify install --platform gemini`
     - Devin CLI: `graphify devin install`
     - Universal Agent Skills (`.agents/skills`): `graphify install --platform agents`

### 4. Verify (mandatory)

Verify the installed CLI and registered skill files:

```bash
graphify --version
```

Also verify that the expected skill file (e.g. `~/.claude/skills/graphify/SKILL.md`, `.claude/skills/graphify/SKILL.md`, or `.agents/skills/graphify/SKILL.md`) exists after registration. Never claim success without observing a passing exit status.

### 5. Report final status

End with a concise summary per target agent:

- **Status**: `PASS` / `FAIL` / `SKIPPED`
- **CLI version**: exact output of `graphify --version`
- **Registered skill path(s)** and scope (`global` or `--project`)
- **Next step**: open a fresh session in the target agent and run `/graphify .` (or `$graphify .` in Codex) when ready to build the graph.

## Rules

- **Verify package name**: always install `graphifyy` (double-`y`), never `graphify` from PyPI.
- **No unsolicited strict hooks or API keys**: never pass `--strict` or configure external API keys unless explicitly requested.
- **Report facts verbatim**: quote any failing command and stderr output without guessing.

## Reference

- Manifest entry: `external-skills.json` (`id: "graphify"`, reference release `v0.9.140`, Apache-2.0)
- Upstream repository: https://github.com/Graphify-Labs/graphify
- Upstream docs: https://docs.graphify.com
