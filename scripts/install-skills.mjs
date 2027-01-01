#!/usr/bin/env node

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getAgentSkillDir,
  listSupportedInstallAgents,
  normalizeAgentName,
} from './lib/agents.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEFAULT_SKILLS_DIR = path.join(REPO_ROOT, 'skills');
export const MANAGED_MARKER = '.ai-skills-managed.json';

export function printHelp() {
  const agents = listSupportedInstallAgents().join(', ');
  console.log(`Usage: node scripts/install-skills.mjs [options]

Install or symlink built-in skills from skills/ into target Coding Agent directories.
Running without --agent (or without options) prints this help message.

Options:
  --list                     List all built-in skills in skills/ and exit
  --agent <name>             Target agent (repeatable; supported: ${agents})
                             Aliases: claude, agy, copilot, gemini, agents
  --global                   Install into global agent skill directories
  --cwd <dir>                Target project directory for project-local install (default: cwd)
  --mode <copy|link>         Install mode: copy (default) or link (symlink/junction)
  --copy                     Shortcut for --mode copy
  --link                     Shortcut for --mode link
  --skill, --only <name>     Only install the specified built-in skill(s) (repeatable)
  --exclude <name>           Exclude the specified built-in skill(s) (repeatable)
  --force                    Overwrite existing unmanaged directories/links on conflict
  --dry-run                  Show planned operations without writing any files
  -h, --help                 Show this help message

Examples:
  node scripts/install-skills.mjs --list
  node scripts/install-skills.mjs --agent claude-code --global --dry-run
  node scripts/install-skills.mjs --agent antigravity --agent codex --global --copy
  node scripts/install-skills.mjs --agent cursor --cwd /path/to/project --link
  node scripts/install-skills.mjs --agent claude-code --global --only grilling --only tdd
`);
}

function readOptionValue(argv, index, flagName, inlineValue) {
  if (inlineValue !== undefined) {
    if (!inlineValue) {
      throw new Error(`Missing value for ${flagName}`);
    }
    return { value: inlineValue, nextIndex: index };
  }
  const value = argv[index + 1];
  if (!value || value.startsWith('-')) {
    throw new Error(`Missing value for ${flagName}`);
  }
  return { value, nextIndex: index + 1 };
}

function pushUnique(list, value) {
  if (!list.includes(value)) {
    list.push(value);
  }
}

export function parseArgs(argv) {
  const opts = {
    list: false,
    agents: [],
    global: false,
    cwd: process.cwd(),
    mode: 'copy',
    only: [],
    exclude: [],
    force: false,
    dryRun: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const raw = argv[i];
    let flag = raw;
    let inlineValue;
    if (raw.startsWith('--') && raw.includes('=')) {
      const eqIdx = raw.indexOf('=');
      flag = raw.slice(0, eqIdx);
      inlineValue = raw.slice(eqIdx + 1);
    }

    if (flag === '-h' || flag === '--help') {
      opts.help = true;
    } else if (flag === '--list') {
      opts.list = true;
    } else if (flag === '--global') {
      opts.global = true;
    } else if (flag === '--copy') {
      opts.mode = 'copy';
    } else if (flag === '--link') {
      opts.mode = 'link';
    } else if (flag === '--force') {
      opts.force = true;
    } else if (flag === '--dry-run') {
      opts.dryRun = true;
    } else if (flag === '--mode') {
      const parsed = readOptionValue(argv, i, '--mode', inlineValue);
      i = parsed.nextIndex;
      if (parsed.value !== 'copy' && parsed.value !== 'link') {
        throw new Error('--mode must be "copy" or "link"');
      }
      opts.mode = parsed.value;
    } else if (flag === '--agent') {
      const parsed = readOptionValue(argv, i, '--agent', inlineValue);
      i = parsed.nextIndex;
      pushUnique(opts.agents, normalizeAgentName(parsed.value));
    } else if (flag === '--cwd') {
      const parsed = readOptionValue(argv, i, '--cwd', inlineValue);
      i = parsed.nextIndex;
      opts.cwd = path.resolve(parsed.value);
    } else if (flag === '--skill' || flag === '--only') {
      const parsed = readOptionValue(argv, i, flag, inlineValue);
      i = parsed.nextIndex;
      pushUnique(opts.only, parsed.value);
    } else if (flag === '--exclude') {
      const parsed = readOptionValue(argv, i, '--exclude', inlineValue);
      i = parsed.nextIndex;
      pushUnique(opts.exclude, parsed.value);
    } else {
      throw new Error(`Unknown argument: ${raw}`);
    }
  }

  return opts;
}

function parseSimpleFrontmatter(markdown) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) {
    return {};
  }
  const result = {};
  const lines = match[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith('#') || /^\s/.test(line)) continue;
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1];
    let val = kv[2].trim();
    if (val === '>' || val === '|') {
      const blockLines = [];
      while (i + 1 < lines.length && (/^\s+/.test(lines[i + 1]) || lines[i + 1].trim() === '')) {
        i += 1;
        blockLines.push(lines[i].trim());
      }
      result[key] = blockLines.filter(Boolean).join(val === '>' ? ' ' : '\n');
      continue;
    }
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (val === 'true') {
      result[key] = true;
    } else if (val === 'false') {
      result[key] = false;
    } else {
      result[key] = val;
    }
  }
  return result;
}

export function discoverBuiltinSkills(skillsDir = DEFAULT_SKILLS_DIR) {
  if (!fs.existsSync(skillsDir)) {
    throw new Error(`Skills directory not found: ${skillsDir}`);
  }
  const entries = fs.readdirSync(skillsDir, { withFileTypes: true });
  const skills = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const skillDir = path.join(skillsDir, entry.name);
    const skillFile = path.join(skillDir, 'SKILL.md');
    if (!fs.existsSync(skillFile)) continue;
    const meta = parseSimpleFrontmatter(fs.readFileSync(skillFile, 'utf8'));
    skills.push({
      name: entry.name,
      dir: skillDir,
      description: typeof meta.description === 'string' ? meta.description : '',
      explicitOnly: meta['disable-model-invocation'] === true,
    });
  }
  skills.sort((a, b) => a.name.localeCompare(b.name));
  return skills;
}

export function selectBuiltinSkills(allSkills, { only = [], exclude = [] } = {}) {
  const byName = new Map(allSkills.map((s) => [s.name, s]));
  for (const name of [...only, ...exclude]) {
    if (!byName.has(name)) {
      const available = allSkills.map((s) => s.name).join(', ');
      throw new Error(`Unknown built-in skill "${name}". Available: ${available}`);
    }
  }
  const base = only.length > 0 ? only.map((name) => byName.get(name)) : allSkills;
  const excluded = new Set(exclude);
  return base.filter((s) => !excluded.has(s.name));
}

function lstatSafe(targetPath) {
  try {
    return fs.lstatSync(targetPath);
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

function isManagedTarget(destPath, srcPath) {
  const stat = lstatSafe(destPath);
  if (!stat) return { exists: false, managed: false, sameLink: false };

  if (stat.isSymbolicLink()) {
    const rawTarget = fs.readlinkSync(destPath);
    const resolvedTarget = path.resolve(path.dirname(destPath), rawTarget);
    const sameLink = resolvedTarget === path.resolve(srcPath);
    return { exists: true, managed: sameLink, sameLink, isSymlink: true };
  }

  if (stat.isDirectory()) {
    const markerPath = path.join(destPath, MANAGED_MARKER);
    if (fs.existsSync(markerPath)) {
      try {
        const marker = JSON.parse(fs.readFileSync(markerPath, 'utf8'));
        if (marker && marker.managedBy === 'ai-skills') {
          return { exists: true, managed: true, sameLink: false, isSymlink: false };
        }
      } catch {
        // Treat malformed marker as unmanaged so we never overwrite silently.
      }
    }
  }

  return { exists: true, managed: false, sameLink: false, isSymlink: false };
}

function copyDirectory(srcDir, destDir, skillName) {
  fs.cpSync(srcDir, destDir, { recursive: true, force: true });
  const markerPath = path.join(destDir, MANAGED_MARKER);
  fs.writeFileSync(
    markerPath,
    `${JSON.stringify(
      {
        managedBy: 'ai-skills',
        skill: skillName,
        sourceDir: srcDir,
        installedAt: new Date().toISOString(),
      },
      null,
      2,
    )}\n`,
    'utf8',
  );
}

export function installSkills(
  opts,
  {
    skillsDir = DEFAULT_SKILLS_DIR,
    homeDir = os.homedir(),
    platform = process.platform,
  } = {},
) {
  if (opts.agents.length === 0) {
    throw new Error('At least one --agent is required (e.g. --agent claude-code).');
  }

  const allSkills = discoverBuiltinSkills(skillsDir);
  const selectedSkills = selectBuiltinSkills(allSkills, {
    only: opts.only,
    exclude: opts.exclude,
  });

  if (selectedSkills.length === 0) {
    throw new Error('No built-in skills selected after applying --only / --exclude filters.');
  }

  if (!opts.global && !fs.existsSync(opts.cwd)) {
    throw new Error(`Target working directory does not exist: ${opts.cwd}`);
  }

  const targetDestinations = [];
  const seenRoots = new Set();
  for (const agent of opts.agents) {
    const destRoot = getAgentSkillDir(agent, {
      global: opts.global,
      cwd: opts.cwd,
      homeDir,
    });
    if (!destRoot) {
      throw new Error(
        `Unsupported --agent "${agent}". Supported: ${listSupportedInstallAgents().join(', ')}`,
      );
    }
    if (seenRoots.has(destRoot)) {
      continue;
    }
    seenRoots.add(destRoot);
    targetDestinations.push({ agent, destRoot });
  }

  const summary = {
    installed: 0,
    updated: 0,
    unchanged: 0,
    conflicts: 0,
    records: [],
  };

  for (const { agent, destRoot } of targetDestinations) {
    if (!opts.dryRun) {
      fs.mkdirSync(destRoot, { recursive: true });
    }

    for (const skill of selectedSkills) {
      const destPath = path.join(destRoot, skill.name);
      const state = isManagedTarget(destPath, skill.dir);

      if (state.exists && !state.managed && !opts.force) {
        summary.conflicts += 1;
        summary.records.push({
          agent,
          skill: skill.name,
          destPath,
          action: 'CONFLICT',
          reason: 'Existing unmanaged directory/file; re-run with --force to overwrite',
        });
        continue;
      }

      if (opts.mode === 'link' && state.sameLink) {
        summary.unchanged += 1;
        summary.records.push({
          agent,
          skill: skill.name,
          destPath,
          action: 'UNCHANGED',
        });
        continue;
      }

      const action = state.exists ? 'UPDATED' : 'INSTALLED';
      if (action === 'UPDATED') {
        summary.updated += 1;
      } else {
        summary.installed += 1;
      }

      if (!opts.dryRun) {
        if (state.exists) {
          fs.rmSync(destPath, { recursive: true, force: true });
        }
        if (opts.mode === 'link') {
          const linkType = platform === 'win32' ? 'junction' : 'dir';
          fs.symlinkSync(skill.dir, destPath, linkType);
        } else {
          copyDirectory(skill.dir, destPath, skill.name);
        }
      }

      summary.records.push({
        agent,
        skill: skill.name,
        destPath,
        action,
        mode: opts.mode,
      });
    }
  }

  return summary;
}

function printSkillList(skills) {
  console.log(`Built-in skills (${skills.length}):\n`);
  for (const s of skills) {
    const badge = s.explicitOnly ? '[explicit]' : '[auto/explicit]';
    console.log(`- ${s.name} ${badge}`);
    if (s.description) {
      console.log(`  ${s.description}`);
    }
  }
}

function printSummary(summary, opts) {
  const prefix = opts.dryRun ? '[dry-run] ' : '';
  const byDest = new Map();
  for (const rec of summary.records) {
    const root = path.dirname(rec.destPath);
    if (!byDest.has(root)) {
      byDest.set(root, { agent: rec.agent, items: [] });
    }
    byDest.get(root).items.push(rec);
  }

  for (const [root, group] of byDest.entries()) {
    console.log(`\n==> ${prefix}${group.agent} (${opts.mode}) -> ${root}`);
    for (const item of group.items) {
      const detail = item.reason ? ` (${item.reason})` : '';
      console.log(`  - [${item.action}] ${item.skill}${detail}`);
    }
  }

  console.log(
    `\n${prefix}Summary: installed=${summary.installed}, updated=${summary.updated}, unchanged=${summary.unchanged}, conflicts=${summary.conflicts}`,
  );
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || (!opts.list && opts.agents.length === 0)) {
    printHelp();
    return;
  }

  if (opts.list) {
    const skills = discoverBuiltinSkills();
    printSkillList(skills);
    return;
  }

  const summary = installSkills(opts);
  printSummary(summary, opts);

  if (summary.conflicts > 0) {
    process.exit(1);
  }
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMainModule) {
  try {
    main();
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}
