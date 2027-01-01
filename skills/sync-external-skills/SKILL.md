---
name: sync-external-skills
description: "Sync, install, and verify heavy external skills declared in external-skills.json, delegating to dedicated setup skills when defined."
disable-model-invocation: true
---

# Sync External Skills

Coordinate, install, and verify heavy external AI skills declared in the repository root's `external-skills.json` manifest.

## Dedicated Setup Skills

When a manifest entry defines `setupSkill`, follow that dedicated setup skill first so platform caveats, conflict checks, and health verification run cleanly:

- `archify` (`tt-a1i/archify`: `archify` + `archify-pr`) → [`skills/setup-archify/SKILL.md`](../setup-archify/SKILL.md)
- `superpowers` (`obra/superpowers`: 15 workflow skills + platform hooks) → [`skills/setup-superpowers/SKILL.md`](../setup-superpowers/SKILL.md)
- `openspec` (`Fission-AI/OpenSpec`: delta-spec CLI + workflow skills) → [`skills/setup-openspec/SKILL.md`](../setup-openspec/SKILL.md)
- `graphify` (`Graphify-Labs/graphify`: local AST codebase knowledge graph CLI + skill) → [`skills/setup-graphify/SKILL.md`](../setup-graphify/SKILL.md)

## Process

### 1. List manifest entries and confirm targets

Run the following command to list every external skill in the manifest:

```bash
node scripts/sync-external-skills.mjs --list
```

If the user did not specify which entry to sync, display the manifest list and confirm the target entry (or entries) before taking action.

### 2. Follow dedicated `setupSkill` when defined

For each selected manifest entry, check whether `setupSkill` is set in `external-skills.json`:

- **When `setupSkill` is defined** (e.g. `archify` → `setup-archify`, `superpowers` → `setup-superpowers`, `openspec` → `setup-openspec`, `graphify` → `setup-graphify`):
  - Note: all `setup-*` skills declare `disable-model-invocation: true`, so do not rely on invoking them via the Skill tool.
  - **Inside `ai-skills`** (when `skills/<setupSkill>/SKILL.md` is readable): read `skills/<setupSkill>/SKILL.md` directly and follow every step (environment pre-flight, scope/agent confirmation, conflict protection, install, and verification).
  - **Standalone outside `ai-skills`** (when sibling skill files are not accessible): instruct the user to invoke `/<setupSkill>` manually, or fall back to the generic script flow (Steps 3–5) after confirmation.
  - When syncing multiple entries, run them sequentially and preserve each entry's install and verification status.
- **When `setupSkill` is not defined**: run the generic flow below (Steps 3–5).

### 3. Generic flow: confirm scope and target agents

Before writing files, confirm two items with the user (reuse values if already provided):

1. **Scope**: global (`--global`) or project-local (`--cwd <dir>`).
2. **Target agent(s)**: choose from the entry's `supportedAgents` (short CLI aliases such as `claude`, `agy`, `copilot`, `gemini`, `droid` are accepted).

Inspect target agent skill directories for conflicting or unmanaged custom folders before writing. Preview exact commands with `--dry-run` first when helpful.

### 4. Generic flow: sync and install

```bash
node scripts/sync-external-skills.mjs \
  --skill <id> \
  --agent <agent> \
  [--global | --cwd <dir>] \
  --yes
```

- Pass `--all` explicitly to sync every manifest entry (running the script with no action flags prints help only to prevent accidental installs).
- If the primary source times out or is unreachable, retry once with `--source github`:
  ```bash
  node scripts/sync-external-skills.mjs --skill <id> --source github --agent <agent> [--global | --cwd <dir>] --yes
  ```
- Use `--discover` to probe upstream skills without installing, or `--verify` to re-check an existing installation without reinstalling.

### 5. Generic flow: verify and report

For `skills-cli` entries, the script automatically compares `skill-release.json` against `external-skills.json` and runs the manifest's `verify` command (such as `doctor`) after installation; if a custom path was skipped, run the verify command manually. End with a concise summary per target:

- Skill name, version, and installed path
- Actual verification status (`PASS` / `FAIL` / `SKIPPED`)
- Exact error output and next steps for any failed or skipped item

## Convention for Adding New External Skills

When registering a new heavy external skill:

1. Append an entry to `external-skills.json` with `id`, `repository`, `license`, `version`, `upstreamCommit`, `upstreamUpdatedAt`, `recordedAt`, `includedSkills`, `install`, and `verify`.
2. If the tool has platform caveats, security boundaries, or custom verification steps, create `skills/setup-<id>/SKILL.md` (with `agents/openai.yaml`), set `"setupSkill": "setup-<id>"` in `external-skills.json`, and add it to the **Dedicated Setup Skills** list above.
3. Update the root `README.md` tables and run `node scripts/validate-repo.mjs && node --test`.
