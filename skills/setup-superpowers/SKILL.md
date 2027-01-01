---
name: setup-superpowers
description: "Install, update, or verify obra/superpowers across coding agents without merging it into ai-skills, and optionally configure coexistence rules in CLAUDE.md / AGENTS.md."
disable-model-invocation: true
---

# Setup Superpowers

Install or update [`obra/superpowers`](https://github.com/obra/superpowers) directly in the user's coding agent(s) without vendoring its skills into this repo, and optionally configure workflow coexistence rules with `ai-skills`.

Explore first, confirm with the user, then act.

## Process

### 1. Detect environment

Check what is present before asking:

- Probe installed coding-agent CLIs on `PATH`: `claude`, `agy`, `codex`, `cursor`, `gemini`, `copilot`, `devin`, `droid`, `grok`, `kimi`, `opencode`, `pi`, `qwen`, `hermes`, `muse`.
- Check the current repo root for `CLAUDE.md`, `AGENTS.md`, or `GEMINI.md` (note whether an `## Agent skills` or `## Superpowers` section already exists).
- Check whether telemetry opt-out env vars (`SUPERPOWERS_DISABLE_TELEMETRY`, `DISABLE_TELEMETRY`, `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`) are set.

Done when you have an exact list of detected harnesses and existing instruction files.

### 2. Confirm choices

Summarize what you detected, then confirm in one concise message:

1. **Target harness(es) & action**: which harness(es) to install or update `obra/superpowers` on (lead with the detected ones).
2. **Coexistence rules** (only if the current repo has `CLAUDE.md` / `AGENTS.md` or also uses `ai-skills` engineering skills): whether to add a short precedence note preventing `using-superpowers` from overriding the repo's default workflow (recommended: **yes** when using both).
3. **Telemetry**: mention Visual Companion's optional logo telemetry (`SUPERPOWERS_DISABLE_TELEMETRY=1`) only if the user cares about privacy/offline environments.

Wait for confirmation before running installs or editing repo files.

### 3. Install or update

Read [`references/platforms.md`](references/platforms.md) for the confirmed harness(es) only (it covers both install and update commands, plus platform caveats). If a harness is not listed or a command fails due to upstream CLI changes, fetch the latest install section from `https://github.com/obra/superpowers` (via `gh api repos/obra/superpowers/readme` or web fetch) before improvising.

- **Inside `ai-skills` (for fresh installs)**: you can preview or run CLI installs through the shared manifest script (`external-skills.json`); both canonical manifest IDs (`antigravity`, `factory-droid`, `grok-build`, `qwen-code`, `hermes-agent`, `gemini-cli`, `github-copilot`, `kimi-code`, `claude-code`) and short CLI aliases (`agy`, `droid`, `grok`, `qwen`, `hermes`, `gemini`, `copilot`, `kimi`, `claude`) are accepted:
  ```bash
  node scripts/sync-external-skills.mjs --skill superpowers --agent <agent> --dry-run
  node scripts/sync-external-skills.mjs --skill superpowers --agent <agent>
  ```
- **Standalone or updates**:
  - **CLI-installable harnesses** (`agy`, `gemini`, `copilot`, `devin`, `droid`, `grok`, `pi`, `qwen`, `hermes`): run the official install/update command from `references/platforms.md` and report the exact result.
  - **In-app / manual harnesses** (Claude Code, Cursor, Codex App/CLI, Kimi Code, OpenCode, Muse): output the exact commands for the user to run.

Done when every selected CLI harness exits cleanly and every in-app harness has its exact commands printed.

### 4. Configure coexistence (optional)

Only run this step if the user opted in during Step 2.

Edit whichever instruction file already exists (`CLAUDE.md`, else `AGENTS.md`, else ask which to create). Update in-place if a `## Superpowers` section exists; preserve surrounding content.

Draft and confirm before writing:

```markdown
## Superpowers

- Default workflow for this repo: `<user's chosen primary workflow, e.g. ai-skills (grill-with-docs → to-spec → to-tickets → implement) or obra/superpowers>`.
- Use `superpowers` selectively for: `using-git-worktrees`, `finishing-a-development-branch`, `verification-before-completion`, `dispatching-parallel-agents`, `receiving-code-review` (adjust to user's preference).
- User instructions in this file take precedence over `superpowers:using-superpowers`.
```

### 5. Verify

Instruct the user to **start a fresh session** in the installed harness (required so `SessionStart` hooks and skill descriptions load) and test with a simple build prompt such as:

> `Let's make a react todo list`

Expected result: the agent invokes `brainstorming` and asks clarifying questions before writing any code. If it skips straight to coding, check plugin enablement/approval for that harness or run `diagnosing-superpowers` in a follow-up session.
