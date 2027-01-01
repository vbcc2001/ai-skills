---
name: setup-openspec
description: "Install, initialize, and verify Fission-AI/OpenSpec (delta-spec CLI and workflow skills) for brownfield repositories without vendoring its runtime into ai-skills."
disable-model-invocation: true
---

# Set up OpenSpec

Install [`Fission-AI/OpenSpec`](https://github.com/Fission-AI/OpenSpec) (`v2.5.0`, MIT) and initialize its delta-spec workflow in a target repository without vendoring its CLI runtime into `ai-skills`.

Explore first, confirm with the user, then act. Do not run `openspec init` or modify repository files before the user confirms the target project and install method.

## Process (in order)

### 1. Pre-flight environment check

Check what is already installed before asking:

```bash
openspec --version
node -v
brew --version
```

- If `openspec` is already installed, note its exact version (upgrade path: `openspec install` for standalone binary, `npm install -g @fission-ai/openspec@latest` for npm, or `brew upgrade openspec`).
- For npm installation, `Node.js >= 22.20.0` is required. Otherwise prefer the standalone installer or Homebrew.

### 2. Confirm install method, target project, and profile

Summarize what you detected and confirm in one concise message:

1. **CLI install method** (skip if already installed and up to date):
   - macOS/Linux standalone (recommended): `curl -fsSL https://openspec.dev/cli/install.sh | sh`
   - Windows PowerShell standalone: `irm https://openspec.dev/cli/install.ps1 | iex`
   - Homebrew: `brew install openspec`
   - npm (`Node.js >= 22.20.0`): `npm install -g @fission-ai/openspec@latest`
2. **Target project directory** for `openspec init` (default: current repository root, or skip init if CLI-only install).
3. **Workflow profile**:
   - **Default profile** (recommended to start): `openspec-explore` + `openspec-propose`.
   - **Expanded profile** (`openspec config profile` + `openspec update`): adds `openspec-new-change`, `openspec-continue-change`, `openspec-ff-change`, `openspec-verify-change`, `openspec-bulk-archive-change`, `openspec-onboard`.

Wait for confirmation before running installs or initializing a project.

### 3. Install CLI and initialize project

- Install or upgrade the `openspec` CLI using the confirmed method (never run `curl | sh` or `irm | iex` without explicit confirmation of that method).
- Inside the confirmed target project directory, run:
  ```bash
  openspec init
  ```
- If the user chose the expanded profile, guide or run `openspec config profile` followed by `openspec update`.
- Inside `ai-skills`, you can also inspect manifest instructions via:
  ```bash
  node scripts/sync-external-skills.mjs --skill openspec
  ```

### 4. Coexistence guidance (optional)

If the target repo also uses `ai-skills` engineering skills (`grilling`, `to-spec`, `to-tickets`), mention the recommended boundary:

- **Small changes** (< ~5 files, no DB schema or public API contract changes): stay lightweight with `grilling` / native plan mode and skip OpenSpec ceremony.
- **Brownfield / multi-change features**: use OpenSpec delta specs (`openspec-explore` → `openspec-propose` → verify/archive) to prevent spec drift across parallel changes.

Do not edit `CLAUDE.md` or `AGENTS.md` unless the user explicitly asks.

### 5. Verify (mandatory)

Run and report the exact output:

```bash
openspec --version
```

If `openspec init` was run in a project, confirm the generated OpenSpec directory and tool skill files exist, and report final status (`PASS` / `FAIL` / `SKIPPED`) with the exact paths and version.

## Rules

- **Non-destructive**: never overwrite existing `openspec/` specs or unrelated agent config files without explicit user approval.
- **Do not run untrusted mirrors**: only use the official `openspec.dev`, Homebrew `openspec`, or npm `@fission-ai/openspec` package.
- **Report facts verbatim**: if any command fails, stop and quote the exact command and error output.

## Reference

- Manifest entry: `external-skills.json` (`id: "openspec"`, reference release `v2.5.0`, MIT)
- Upstream repository: https://github.com/Fission-AI/OpenSpec
- Upstream docs: https://openspec.dev/docs
