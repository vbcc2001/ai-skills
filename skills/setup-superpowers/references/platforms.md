# `obra/superpowers` Platform Install & Update Reference

Upstream repository: `https://github.com/obra/superpowers` (verified against `v7.1.0`).
Install separately for each coding agent you use. If a command fails after an upstream update, check the live README (`gh api repos/obra/superpowers/readme --jq .content | base64 -d`).

## CLI-Installable Harnesses

Run directly from a shell:

### Antigravity (`agy`)
```bash
agy plugin install https://github.com/obra/superpowers
```
- Update: re-run the same command.

### Gemini CLI (`gemini`)
```bash
gemini extensions install https://github.com/obra/superpowers
```
- Update: `gemini extensions update superpowers`

### GitHub Copilot CLI (`copilot`)
```bash
copilot plugin marketplace add obra/superpowers-marketplace
copilot plugin install superpowers@superpowers-marketplace
```

### Devin CLI (`devin`)
```bash
devin plugins install obra/superpowers
```
- Update: `devin plugins update superpowers`

### Factory Droid (`droid`)
```bash
droid plugin marketplace add https://github.com/obra/superpowers
droid plugin install superpowers@superpowers
```

### Grok Build CLI (`grok`)
```bash
grok plugin install superpowers@xai-official --trust
```

### Pi (`pi`)
```bash
pi install git:github.com/obra/superpowers
```

### Qwen Code (`qwen`)
```bash
qwen extensions install obra/superpowers
```
- Pick `superpowers` when prompted.
- Update: `qwen extensions update superpowers`

### Hermes Agent (`hermes`)
```bash
hermes plugins install obra/superpowers --enable
```
- Restart active sessions after installing. (Note: Hermes lacks a post-compaction hook; start a fresh session if skills stop triggering after compaction.)

---

## In-App / Manual Harnesses

Run inside the agent's own chat/TUI, or follow manual clone/approve steps:

### Claude Code
Official marketplace:
```text
/plugin install superpowers@claude-plugins-official
```
Or Superpowers marketplace:
```text
/plugin marketplace add obra/superpowers-marketplace
/plugin install superpowers@superpowers-marketplace
```

### Cursor
In Cursor Agent chat:
```text
/add-plugin superpowers
```

### Codex CLI
```text
/plugins
```
Search `superpowers` → select `Install Plugin`.

### Codex App
Sidebar → `Plugins` → `Coding` → click `+` next to `Superpowers`.

### Kimi Code
In Kimi Code TUI:
```text
/plugins install https://github.com/obra/superpowers
```
Or `/plugins` → `Marketplace` → `Superpowers`.

### OpenCode
Send this prompt inside OpenCode:
```text
Fetch and follow instructions from https://raw.githubusercontent.com/obra/superpowers/refs/heads/main/.opencode/INSTALL.md
```

### Muse (`muse`)
```bash
git clone https://github.com/obra/superpowers.git && muse plugins install ./superpowers && muse plugins approve superpowers
```
- Update: `muse plugins update superpowers`
- Restart active sessions so the `SessionStart` hook takes effect.

---

## Optional Environment Variables

- `SUPERPOWERS_DISABLE_TELEMETRY=1`: disables the optional Prime Radiant logo fetch in brainstorming's Visual Companion. (`DISABLE_TELEMETRY` and `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` are also honored.)
