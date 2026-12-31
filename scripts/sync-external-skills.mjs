#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEFAULT_MANIFEST = path.join(REPO_ROOT, 'external-skills.json');

function printHelp() {
  console.log(`Usage: node scripts/sync-external-skills.mjs [options]

Sync and install heavy external skills declared in external-skills.json.

Options:
  --list                     List all external skills in the manifest and exit
  --discover                 Run upstream discovery (--list --full-depth) without installing
  --skill <id>               Only sync the given manifest entry id (repeatable; defaults to all)
  --agent <name>             Target agent (repeatable, e.g. claude-code, codex, cursor, opencode)
  --global                   Install into global agent skill directories instead of current project
  --cwd <dir>                Working directory for project-local installs (default: current directory)
  --source <primary|github>  Use primary source URL or GitHub fallback source (default: primary)
  --manifest <path>          Path to external-skills.json (default: repo root)
  --yes                      Pass --yes to skills CLI to skip confirmation prompts
  --dry-run                  Print the commands that would run without executing them
  -h, --help                 Show this help message

Examples:
  node scripts/sync-external-skills.mjs --list
  node scripts/sync-external-skills.mjs --skill archify --agent claude-code --global --dry-run
  node scripts/sync-external-skills.mjs --skill archify --agent codex --agent cursor --global --yes
  node scripts/sync-external-skills.mjs --skill archify --source github --cwd /path/to/project
`);
}

function parseArgs(argv) {
  const opts = {
    list: false,
    discover: false,
    skills: [],
    agents: [],
    global: false,
    cwd: process.cwd(),
    source: 'primary',
    manifest: DEFAULT_MANIFEST,
    yes: false,
    dryRun: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '--list') {
      opts.list = true;
    } else if (arg === '--discover') {
      opts.discover = true;
    } else if (arg === '--global') {
      opts.global = true;
    } else if (arg === '--yes' || arg === '-y') {
      opts.yes = true;
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--skill') {
      const value = argv[++i];
      if (!value || value.startsWith('-')) {
        throw new Error('Missing value for --skill');
      }
      opts.skills.push(value);
    } else if (arg === '--agent') {
      const value = argv[++i];
      if (!value || value.startsWith('-')) {
        throw new Error('Missing value for --agent');
      }
      opts.agents.push(value);
    } else if (arg === '--cwd') {
      const value = argv[++i];
      if (!value || value.startsWith('-')) {
        throw new Error('Missing value for --cwd');
      }
      opts.cwd = path.resolve(value);
    } else if (arg === '--source') {
      const value = argv[++i];
      if (value !== 'primary' && value !== 'github') {
        throw new Error('--source must be "primary" or "github"');
      }
      opts.source = value;
    } else if (arg === '--manifest') {
      const value = argv[++i];
      if (!value || value.startsWith('-')) {
        throw new Error('Missing value for --manifest');
      }
      opts.manifest = path.resolve(value);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return opts;
}

function loadManifest(manifestPath) {
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Manifest not found: ${manifestPath}`);
  }
  const raw = fs.readFileSync(manifestPath, 'utf8');
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed.skills)) {
    throw new Error(`Invalid manifest format: "skills" array is missing in ${manifestPath}`);
  }
  return parsed;
}

function selectEntries(manifest, requestedIds) {
  if (requestedIds.length === 0) {
    return manifest.skills;
  }
  const byId = new Map(manifest.skills.map((entry) => [entry.id, entry]));
  const selected = [];
  for (const id of requestedIds) {
    const found = byId.get(id);
    if (!found) {
      const available = manifest.skills.map((entry) => entry.id).join(', ');
      throw new Error(`Unknown skill id "${id}". Available: ${available}`);
    }
    if (!selected.includes(found)) {
      selected.push(found);
    }
  }
  return selected;
}

function formatCommand(cmd, args) {
  return [cmd, ...args]
    .map((part) => (/[\s"'$`\\]/.test(part) ? JSON.stringify(part) : part))
    .join(' ');
}

function resolveNpxCommand() {
  return process.platform === 'win32' ? 'npx.cmd' : 'npx';
}

function buildSkillsCliArgs(entry, opts) {
  const source =
    opts.source === 'github'
      ? entry.install.fallbackSource || entry.install.source
      : entry.install.source;

  if (opts.discover) {
    return ['-y', 'skills@latest', 'add', source, '--list', '--full-depth'];
  }

  const args = ['-y', 'skills@latest', 'add', source];
  for (const skillName of entry.includedSkills || [entry.id]) {
    args.push('--skill', skillName);
  }
  for (const agent of opts.agents) {
    args.push('--agent', agent);
  }
  if (opts.global) {
    args.push('--global');
  }
  if (entry.install.copy !== false) {
    args.push('--copy');
  }
  if (opts.yes) {
    args.push('--yes');
  }
  return args;
}

function printManifestList(entries) {
  for (const entry of entries) {
    const included = (entry.includedSkills || [entry.id]).join(', ');
    const agents = (entry.supportedAgents || []).join(', ');
    console.log(`- ${entry.id} (${entry.version}, ${entry.license})`);
    console.log(`  说明: ${entry.description}`);
    if (entry.setupSkill) {
      console.log(`  安装 Skill: ${entry.setupSkill}`);
    }
    console.log(`  包含技能: ${included}`);
    console.log(`  仓库: ${entry.repository} (上游更新: ${entry.upstreamUpdatedAt}, 记录时间: ${entry.recordedAt})`);
    console.log(`  安装源: ${entry.install.source} (备用: ${entry.install.fallbackSource || '无'})`);
    console.log(`  安装方式: ${entry.install.method}`);
    if (agents) {
      console.log(`  支持 Agent: ${agents}`);
    }
    if (entry.verify?.command) {
      console.log(`  安装校验: ${entry.verify.command}`);
    }
  }
}

function runPluginPerHarness(entry, opts, npxCmd) {
  if (opts.discover) {
    const source = entry.install.fallbackSource || entry.install.source;
    const args = ['-y', 'skills@latest', 'add', source, '--list', '--full-depth'];
    console.log(`\n==> [${entry.id} ${entry.version}] Discovering (cwd: ${opts.cwd})`);
    console.log(`$ ${formatCommand(npxCmd, args)}`);
    if (opts.dryRun) return;
    const result = spawnSync(npxCmd, args, { cwd: opts.cwd, stdio: 'inherit' });
    if (result.error) {
      throw new Error(`Failed to run ${npxCmd}: ${result.error.message}`);
    }
    if (result.status !== 0) {
      process.exit(result.status ?? 1);
    }
    return;
  }

  const harnessMap = entry.install.harnessCommands || {};
  const targets = opts.agents.length > 0 ? opts.agents : Object.keys(harnessMap);

  if (opts.agents.length === 0) {
    console.log(
      `\n==> [${entry.id} ${entry.version}] 按 Agent 原生插件机制安装（请传 --agent <name> 指定目标，或直接调用 ${entry.setupSkill || '对应安装 Skill'}）：`
    );
    for (const agent of targets) {
      const spec = harnessMap[agent];
      if (!spec) continue;
      if (spec.type === 'cli') {
        const rendered = spec.commands.map(([c, ...a]) => formatCommand(c, a)).join(' && ');
        console.log(`  - ${agent} [CLI]: ${rendered}`);
      } else {
        console.log(`  - ${agent} [应用内]: ${spec.instructions.join(' | ')}`);
      }
    }
    if (entry.verify?.command) {
      console.log(`\n[verify] ${entry.verify.command}`);
    }
    return;
  }

  for (const agent of targets) {
    const spec = harnessMap[agent];
    if (!spec) {
      console.warn(
        `[warn] ${entry.id}: 未在清单中找到 agent "${agent}" 的原生安装命令（支持: ${Object.keys(harnessMap).join(', ')}）`
      );
      continue;
    }

    if (spec.type === 'in-app') {
      console.log(`\n==> [${entry.id} ${entry.version}] ${agent} 需在应用内执行以下命令:`);
      for (const line of spec.instructions) {
        console.log(`  ${line}`);
      }
      continue;
    }

    if (spec.type === 'cli') {
      console.log(`\n==> [${entry.id} ${entry.version}] Syncing for ${agent} (cwd: ${opts.cwd})`);
      for (const [cmd, ...args] of spec.commands) {
        console.log(`$ ${formatCommand(cmd, args)}`);
        if (opts.dryRun) continue;
        const result = spawnSync(cmd, args, { cwd: opts.cwd, stdio: 'inherit' });
        if (result.error) {
          throw new Error(`Failed to run ${cmd}: ${result.error.message}`);
        }
        if (result.status !== 0) {
          process.exit(result.status ?? 1);
        }
      }
    }
  }

  if (entry.verify?.command) {
    console.log(`\n[verify] ${entry.verify.command}`);
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  const manifest = loadManifest(opts.manifest);
  const entries = selectEntries(manifest, opts.skills);

  if (opts.list) {
    printManifestList(entries);
    return;
  }

  if (!fs.existsSync(opts.cwd)) {
    throw new Error(`Target working directory does not exist: ${opts.cwd}`);
  }

  const npxCmd = resolveNpxCommand();

  for (const entry of entries) {
    if (opts.agents.length > 0 && Array.isArray(entry.supportedAgents)) {
      const unsupported = opts.agents.filter((a) => !entry.supportedAgents.includes(a));
      if (unsupported.length > 0) {
        console.warn(
          `[warn] ${entry.id}: agent(s) [${unsupported.join(', ')}] not in manifest supportedAgents (${entry.supportedAgents.join(', ')})`
        );
      }
    }

    if (entry.install?.method === 'plugin-per-harness') {
      runPluginPerHarness(entry, opts, npxCmd);
      continue;
    }

    if (entry.install?.method !== 'skills-cli') {
      throw new Error(`Unsupported install method "${entry.install?.method}" for "${entry.id}"`);
    }

    const args = buildSkillsCliArgs(entry, opts);
    const rendered = formatCommand(npxCmd, args);
    console.log(`\n==> [${entry.id} ${entry.version}] ${opts.discover ? 'Discovering' : 'Syncing'} (cwd: ${opts.cwd})`);
    console.log(`$ ${rendered}`);

    if (opts.dryRun) {
      if (!opts.discover && entry.verify?.command) {
        console.log(`    (安装后请执行校验: ${entry.verify.command})`);
      }
      continue;
    }

    const result = spawnSync(npxCmd, args, {
      cwd: opts.cwd,
      stdio: 'inherit',
    });

    if (result.error) {
      throw new Error(`Failed to run ${npxCmd}: ${result.error.message}`);
    }
    if (result.status !== 0) {
      if (opts.source === 'primary' && entry.install.fallbackSource) {
        console.error(
          `\n[hint] 主安装源失败，可重试 GitHub 备用源: node scripts/sync-external-skills.mjs --skill ${entry.id} --source github ...`
        );
      }
      process.exit(result.status ?? 1);
    }

    if (!opts.discover && entry.verify?.command) {
      console.log(`\n[verify] 请按实际安装路径执行健康检查:\n  ${entry.verify.command}`);
    }
  }
}

try {
  main();
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
