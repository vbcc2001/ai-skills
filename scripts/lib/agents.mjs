import os from 'node:os';
import path from 'node:path';

export const AGENT_ALIASES = Object.freeze({
  claude: 'claude-code',
  agy: 'antigravity',
  copilot: 'github-copilot',
  gemini: 'gemini-cli',
  droid: 'factory-droid',
  grok: 'grok-build',
  kimi: 'kimi-code',
  qwen: 'qwen-code',
  hermes: 'hermes-agent',
  agents: 'universal',
});

/**
 * Canonical skill directory mappings for built-in installation and external
 * skill verification discovery.
 *
 * `globalDir` / `localDir` are relative to `os.homedir()` / project `cwd`.
 * `extraGlobalDirs` / `extraLocalDirs` are additional locations probed when
 * verifying skills installed by external tools (such as `skills` CLI).
 */
export const AGENT_SKILL_DIRS = Object.freeze({
  'claude-code': {
    globalDir: path.join('.claude', 'skills'),
    localDir: path.join('.claude', 'skills'),
  },
  codex: {
    globalDir: path.join('.codex', 'skills'),
    localDir: path.join('.codex', 'skills'),
    extraGlobalDirs: [path.join('.agents', 'skills')],
    extraLocalDirs: [path.join('.agents', 'skills')],
  },
  cursor: {
    globalDir: path.join('.cursor', 'skills'),
    localDir: path.join('.cursor', 'skills'),
  },
  antigravity: {
    globalDir: path.join('.gemini', 'antigravity', 'skills'),
    localDir: path.join('.agents', 'skills'),
    extraLocalDirs: [path.join('.agent', 'skills')],
  },
  opencode: {
    globalDir: path.join('.config', 'opencode', 'skills'),
    localDir: path.join('.opencode', 'skills'),
    extraGlobalDirs: [path.join('.agents', 'skills')],
    extraLocalDirs: [path.join('.agents', 'skills')],
  },
  'github-copilot': {
    globalDir: path.join('.copilot', 'skills'),
    localDir: path.join('.github', 'skills'),
    extraGlobalDirs: [path.join('.agents', 'skills')],
    extraLocalDirs: [path.join('.agents', 'skills')],
  },
  'gemini-cli': {
    globalDir: path.join('.gemini', 'skills'),
    localDir: path.join('.gemini', 'skills'),
    extraGlobalDirs: [path.join('.agents', 'skills')],
    extraLocalDirs: [path.join('.agents', 'skills')],
  },
  devin: {
    globalDir: path.join('.config', 'devin', 'skills'),
    localDir: path.join('.devin', 'skills'),
  },
  universal: {
    globalDir: path.join('.agents', 'skills'),
    localDir: path.join('.agents', 'skills'),
  },
});

export function normalizeAgentName(name) {
  if (typeof name !== 'string') {
    return name;
  }
  const trimmed = name.trim().toLowerCase();
  return AGENT_ALIASES[trimmed] || trimmed;
}

export function getAgentSkillDir(agent, { global = false, cwd = process.cwd(), homeDir = os.homedir() } = {}) {
  const canonical = normalizeAgentName(agent);
  const spec = AGENT_SKILL_DIRS[canonical];
  if (!spec) {
    return null;
  }
  return global ? path.join(homeDir, spec.globalDir) : path.join(cwd, spec.localDir);
}

export function getAgentCandidateSkillDirs(
  agent,
  { global = false, cwd = process.cwd(), homeDir = os.homedir() } = {},
) {
  const canonical = normalizeAgentName(agent);
  const spec = AGENT_SKILL_DIRS[canonical];
  if (!spec) {
    return [];
  }
  const base = global ? homeDir : cwd;
  const primary = global ? spec.globalDir : spec.localDir;
  const extras = (global ? spec.extraGlobalDirs : spec.extraLocalDirs) || [];
  const dirs = [path.join(base, primary)];
  for (const rel of extras) {
    const full = path.join(base, rel);
    if (!dirs.includes(full)) {
      dirs.push(full);
    }
  }
  return dirs;
}

export function listSupportedInstallAgents() {
  return Object.keys(AGENT_SKILL_DIRS);
}
