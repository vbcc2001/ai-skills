---
name: setup-archify
description: "Install and verify tt-a1i/archify (core archify + companion archify-pr skills) into target coding agents with pre-flight checks, conflict protection, and doctor verification."
disable-model-invocation: true
---

# Set up Archify

Install [`tt-a1i/archify`](https://github.com/tt-a1i/archify) (`archify` core skill + `archify-pr` companion skill, Apache-2.0) into one or more coding agents and verify the installation with `doctor`.

Archify is a self-contained zero-runtime-dependency Node.js (`>= 18`) skill bundle (~20+ MB unpacked), so it does not live vendored inside `ai-skills`. This skill installs clean copies directly into the target agent skill directories and verifies that the CLI and companion skill are ready.

If only asked to install Archify, do **not** generate a diagram, scan a project repository, or modify unrelated config files.

## Operates on

- **Target agent skill directories** (global or project-local), depending on the confirmed scope and selected agents (`claude-code`, `codex`, `cursor`, `opencode`, `github-copilot`, `devin`).
- Optionally reads `external-skills.json` and uses `scripts/sync-external-skills.mjs` when run inside `ai-skills`; also works standalone outside `ai-skills` using `npx -y skills@latest`.
- Nothing in `ai-skills` itself is modified.

## Process (in order)

### 1. Pre-flight environment check

Verify prerequisites before asking or installing:

```bash
node -v
npx --version
```

- Require `Node.js >= 18` and working `npx`. If either is missing or too old, stop and report the exact output instead of attempting installation.

### 2. Confirm scope and target agents

If the user has not already specified them, ask once and lead with the recommended defaults so the user can accept in a word:

1. **Scope**: Global (`--global`, recommended for daily cross-repo use) or current/specified project only (`--cwd <dir>`).
2. **Target agent(s)**: one or more of `claude-code`, `codex`, `cursor`, `opencode`, `github-copilot`, `devin` (recommend whichever agent the user is currently running).

### 3. Discover upstream skills (read-only)

Run discovery first without installing:

- Inside `ai-skills`:
  ```bash
  node scripts/sync-external-skills.mjs --skill archify --discover
  ```
- Standalone:
  ```bash
  npx -y skills@latest add https://archify.si --list --full-depth
  ```

If the primary source (`https://archify.si`) times out or does not list both skills, retry **once** against the GitHub fallback source (`--source github` / `tt-a1i/archify`):

```bash
npx -y skills@latest add tt-a1i/archify --list --full-depth
```

**Gate**: Stop unless discovery lists both `archify` and `archify-pr`. Report what was returned instead of guessing.

### 4. Inspect target destinations for conflicts

Before writing anything, inspect every selected agent destination directory for existing `archify` or `archify-pr` folders:

- Common global locations:
  - `~/.claude/skills/{archify,archify-pr}`
  - `~/.codex/skills/{archify,archify-pr}`
  - `~/.cursor/skills/{archify,archify-pr}`
  - `~/.agents/skills/{archify,archify-pr}`
  - `~/.config/devin/skills/{archify,archify-pr}`
  - `~/.gemini/antigravity/skills/{archify,archify-pr}` *(only if also targeting Antigravity outside the 6 upstream-documented `supportedAgents`)*
- If an existing `archify` or `archify-pr` directory is found:
  - Check whether it is a clean prior Archify installation (e.g., contains `archify/skill-release.json` and `archify/bin/archify.mjs`, or `archify-pr/bin/archify-pr.mjs`).
  - If it contains unmanaged/custom files or looks like an unrelated directory, **stop and report the conflict** before running the installer. Preserve existing files; never delete or overwrite them without explicit approval.

### 5. Install `archify` and `archify-pr`

Tell the user the exact command being executed, then install with `--copy` so `archify` and `archify-pr` sit side by side:

- Inside `ai-skills` (preferred — automatically runs version check & `doctor` after install):
  ```bash
  node scripts/sync-external-skills.mjs \
    --skill archify \
    --agent <agent> \
    [--global | --cwd <dir>] \
    [--source github] \
    --yes
  ```
- Standalone:
  ```bash
  npx -y skills@latest add <source> \
    --skill archify --skill archify-pr \
    --agent <agent> \
    [--global] \
    --copy --yes
  ```

Platform note:
- On **native Windows**, install `devin` in its own command **without** `--global` (`scripts/sync-external-skills.mjs` handles this automatically).
- Do not add unrelated skills, third-party sources, or force flags.

### 6. Verify with `doctor` (mandatory)

`scripts/sync-external-skills.mjs` automatically locates the installed `archify` directory, compares `skill-release.json` against `external-skills.json`, and runs `doctor` (you can also re-run verification anytime via `node scripts/sync-external-skills.mjs --skill archify --agent <agent> [--global | --cwd <dir>] --verify`).

If running standalone or if automatic discovery skipped a custom path, run for every installed `<installed-archify-path>`:

```bash
node "<installed-archify-path>/bin/archify.mjs" doctor
```

Also confirm that `archify-pr` sits beside `archify` (so `../archify/bin/archify.mjs` resolves automatically) or that `archify` is installed in a recognized global location.

Never claim installation succeeded without running `doctor` and observing a passing exit status.

### 7. Report final status

End with a concise summary listing each target agent separately:

- **Status**: `PASS` / `FAIL` / `SKIPPED`
- **Installed path(s)**: `archify` and `archify-pr` paths
- **Version & source**: version reported by `skill-release.json` / `doctor` and source used (`https://archify.si` or `tt-a1i/archify`)
- **Verification output**: concise summary (or exact failing output) from `doctor`

Only mark a target ready when **both** install and `doctor` succeeded.

## Rules

- **Idempotent & non-destructive**: never delete or overwrite unmanaged user files in target directories.
- **Retry network errors at most once**: on timeout or connection reset, retry once (or switch once from `https://archify.si` to `tt-a1i/archify`). Do not retry permission denied, 404, or invalid-environment errors.
- **Do not touch unrelated agent configs**: do not edit `~/.codex/config.toml`, global `AGENTS.md`, or `CLAUDE.md` unless the user explicitly asks.
- **A failing `doctor` check is not a reason to fudge the result**: stop and report the exact command and error output verbatim.
- **Report what failed, not a guess**: quote the failing step and exact output so the user can act on facts.

## Reference

- Manifest entry: `external-skills.json` (`id: "archify"`, reference release `v3.5.0`, Apache-2.0)
- Sync script: `scripts/sync-external-skills.mjs`
- Upstream repository: https://github.com/tt-a1i/archify
- Upstream install guide: https://raw.githubusercontent.com/tt-a1i/archify/main/llms.txt
