#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getAgentCandidateSkillDirs, normalizeAgentName } from './lib/agents.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEFAULT_MANIFEST = path.join(REPO_ROOT, 'external-skills.json');

export function printHelp() {
  console.log(`Usage: node scripts/sync-external-skills.mjs [options]

Sync, install, and verify heavy external skills declared in external-skills.json.
Running without action flags prints this help message to prevent accidental installs.

Options:
  --list                     List all external skills in the manifest and exit
  --discover                 Run upstream discovery (--list --full-depth) without installing
  --all                      Sync all entries in external-skills.json
  --skill <id>               Only sync/verify the given manifest entry id (repeatable)
  --agent <name>             Target agent (repeatable; aliases like claude, agy, droid supported)
  --global                   Install/verify in global agent skill directories
  --cwd <dir>                Working directory for project-local installs (default: current directory)
  --source <primary|github>  Use primary source URL or GitHub fallback source (default: primary)
  --manifest <path>          Path to external-skills.json (default: repo root)
  --verify                   Verify already-installed skills without reinstalling
  --skip-verify              Skip automatic post-install verification
  --yes, -y                  Pass --yes to skills CLI to skip confirmation prompts
  --dry-run                  Print the commands that would run without executing them
  -h, --help                 Show this help message

Examples:
  node scripts/sync-external-skills.mjs --list
  node scripts/sync-external-skills.mjs --skill archify --agent claude-code --global --dry-run
  node scripts/sync-external-skills.mjs --skill archify --agent codex --agent cursor --global --yes
  node scripts/sync-external-skills.mjs --skill archify --agent claude-code --global --verify
  node scripts/sync-external-skills.mjs --skill archify --source github --cwd /path/to/project
  node scripts/sync-external-skills.mjs --skill superpowers --agent antigravity --dry-run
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
    discover: false,
    all: false,
    skills: [],
    agents: [],
    global: false,
    cwd: process.cwd(),
    cwdSpecified: false,
    source: 'primary',
    manifest: DEFAULT_MANIFEST,
    verifyOnly: false,
    skipVerify: false,
    yes: false,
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
    } else if (flag === '--discover') {
      opts.discover = true;
    } else if (flag === '--all') {
      opts.all = true;
    } else if (flag === '--global') {
      opts.global = true;
    } else if (flag === '--verify') {
      opts.verifyOnly = true;
    } else if (flag === '--skip-verify') {
      opts.skipVerify = true;
    } else if (flag === '--yes' || flag === '-y') {
      opts.yes = true;
    } else if (flag === '--dry-run') {
      opts.dryRun = true;
    } else if (flag === '--skill') {
      const parsed = readOptionValue(argv, i, '--skill', inlineValue);
      i = parsed.nextIndex;
      pushUnique(opts.skills, parsed.value);
    } else if (flag === '--agent') {
      const parsed = readOptionValue(argv, i, '--agent', inlineValue);
      i = parsed.nextIndex;
      pushUnique(opts.agents, normalizeAgentName(parsed.value));
    } else if (flag === '--cwd') {
      const parsed = readOptionValue(argv, i, '--cwd', inlineValue);
      i = parsed.nextIndex;
      opts.cwd = path.resolve(parsed.value);
      opts.cwdSpecified = true;
    } else if (flag === '--source') {
      const parsed = readOptionValue(argv, i, '--source', inlineValue);
      i = parsed.nextIndex;
      if (parsed.value !== 'primary' && parsed.value !== 'github') {
        throw new Error('--source must be "primary" or "github"');
      }
      opts.source = parsed.value;
    } else if (flag === '--manifest') {
      const parsed = readOptionValue(argv, i, '--manifest', inlineValue);
      i = parsed.nextIndex;
      opts.manifest = path.resolve(parsed.value);
    } else {
      throw new Error(`Unknown argument: ${raw}`);
    }
  }

  return opts;
}

export function shouldShowHelpByDefault(opts) {
  return (
    opts.help ||
    (!opts.list &&
      !opts.discover &&
      !opts.verifyOnly &&
      !opts.all &&
      opts.skills.length === 0 &&
      opts.agents.length === 0)
  );
}

export function loadManifest(manifestPath) {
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

export function selectEntries(manifest, requestedIds) {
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

export function formatCommand(cmd, args) {
  return [cmd, ...args]
    .map((part) => (/[\s"'$`\\]/.test(part) ? JSON.stringify(part) : part))
    .join(' ');
}

function quoteWindowsArg(part) {
  if (part === '') {
    return '""';
  }
  if (!/[\s"&|<>^()%]/.test(part)) {
    return part;
  }
  // Escape trailing backslashes before double quotes per Windows CRT rules,
  // and neutralize cmd.exe %VAR% expansion.
  const escaped = part
    .replace(/(\\*)"/g, '$1$1\\"')
    .replace(/(\\+)$/, '$1$1')
    .replace(/%/g, '%%');
  return `"${escaped}"`;
}

export function formatWindowsCommand(cmd, args) {
  return [cmd, ...args].map(quoteWindowsArg).join(' ');
}

export function execCommand(cmd, args, cwd, platform = process.platform) {
  // On Windows, pass a single quoted command line when shell: true is needed for
  // .cmd/.bat shims so arguments are properly quoted and Node 22+ DEP0190 is avoided.
  const result =
    platform === 'win32'
      ? spawnSync(formatWindowsCommand(cmd, args), {
          cwd,
          stdio: 'inherit',
          shell: true,
        })
      : spawnSync(cmd, args, {
          cwd,
          stdio: 'inherit',
          shell: false,
        });

  if (result.error) {
    if (result.error.code === 'ENOENT') {
      throw new Error(`Command not found on PATH: "${cmd}". Please install it first.`);
    }
    throw new Error(`Failed to run "${cmd}": ${result.error.message}`);
  }
  if (result.signal) {
    throw new Error(`Command "${cmd}" terminated by signal ${result.signal}`);
  }
  return result.status ?? 1;
}

export function resolveInstallSource(entry, sourceMode) {
  if (sourceMode === 'github') {
    return entry.install.fallbackSource || entry.install.source;
  }
  return entry.install.source;
}

export function buildSkillsCliArgs(entry, opts, agentsOverride, globalOverride) {
  const source = resolveInstallSource(entry, opts.source);

  if (opts.discover) {
    return ['-y', 'skills@latest', 'add', source, '--list', '--full-depth'];
  }

  const agents = agentsOverride ?? opts.agents;
  const isGlobal = globalOverride ?? opts.global;

  const args = ['-y', 'skills@latest', 'add', source];
  for (const skillName of entry.includedSkills || [entry.id]) {
    args.push('--skill', skillName);
  }
  for (const agent of agents) {
    args.push('--agent', agent);
  }
  if (isGlobal) {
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

function normalizeVersion(version) {
  if (typeof version !== 'string') {
    return null;
  }
  return version.trim().replace(/^v/i, '');
}

export function verifySkillsCliInstall(
  entry,
  opts,
  {
    platform = process.platform,
    homeDir = os.homedir(),
    runner = execCommand,
  } = {},
) {
  const targetAgents = opts.agents.length > 0 ? opts.agents : entry.supportedAgents || [];
  const results = [];
  const seenSkillDirs = new Set();

  for (const agent of targetAgents) {
    const isGlobalForAgent =
      platform === 'win32' && agent === 'devin' ? false : opts.global;
    const candidateRoots = getAgentCandidateSkillDirs(agent, {
      global: isGlobalForAgent,
      cwd: opts.cwd,
      homeDir,
    });

    let matchedRoot = null;
    let matchedSkillDir = null;
    for (const root of candidateRoots) {
      const skillDir = path.join(root, entry.id);
      if (fs.existsSync(skillDir)) {
        matchedRoot = root;
        matchedSkillDir = skillDir;
        break;
      }
    }

    if (!matchedSkillDir) {
      // Only report SKIPPED per agent if user explicitly targeted that agent.
      if (opts.agents.length > 0) {
        results.push({
          agent,
          status: 'SKIPPED',
          skillDir: null,
          reason: `Not found in ${candidateRoots.join(', ') || 'known agent directories'}`,
        });
      }
      continue;
    }

    if (seenSkillDirs.has(matchedSkillDir)) {
      continue;
    }
    seenSkillDirs.add(matchedSkillDir);

    const warnings = [];
    const missingCompanions = [];
    for (const skillName of entry.includedSkills || [entry.id]) {
      if (skillName === entry.id) continue;
      if (!fs.existsSync(path.join(matchedRoot, skillName))) {
        missingCompanions.push(skillName);
      }
    }
    if (missingCompanions.length > 0) {
      warnings.push(`Missing companion skill(s) beside ${entry.id}: ${missingCompanions.join(', ')}`);
    }

    let installedVersion = null;
    const releaseFile = path.join(matchedSkillDir, 'skill-release.json');
    if (fs.existsSync(releaseFile)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(releaseFile, 'utf8'));
        installedVersion = parsed.version || null;
        const expectedNorm = normalizeVersion(entry.version);
        const actualNorm = normalizeVersion(installedVersion);
        if (expectedNorm && actualNorm && expectedNorm !== actualNorm) {
          warnings.push(
            `Version mismatch: manifest records ${entry.version}, installed has ${installedVersion}`,
          );
        }
      } catch (err) {
        warnings.push(`Could not parse skill-release.json: ${err.message}`);
      }
    }

    const binaryRel = entry.verify?.binaryRelativePath;
    if (!binaryRel) {
      results.push({
        agent,
        status: 'PASS',
        skillDir: matchedSkillDir,
        installedVersion,
        warnings,
      });
      continue;
    }

    const binaryPath = path.join(matchedSkillDir, binaryRel);
    if (!fs.existsSync(binaryPath)) {
      results.push({
        agent,
        status: 'FAIL',
        skillDir: matchedSkillDir,
        installedVersion,
        warnings,
        reason: `Expected verification binary not found: ${binaryPath}`,
      });
      continue;
    }

    const verifyArgs = [binaryPath, ...(entry.verify.args || [])];
    console.log(`\n==> [${entry.id}] Verifying (${agent}): ${matchedSkillDir}`);
    console.log(`$ ${formatCommand('node', verifyArgs)}`);

    const status = runner(process.execPath, verifyArgs, opts.cwd, platform);
    results.push({
      agent,
      status: status === 0 ? 'PASS' : 'FAIL',
      exitCode: status,
      skillDir: matchedSkillDir,
      installedVersion,
      warnings,
      reason: status === 0 ? null : `Verification command exited with status ${status}`,
    });
  }

  return results;
}

function printVerificationReport(entry, results) {
  if (results.length === 0) {
    console.log(`\n[verify:SKIPPED] ${entry.id}: 未在默认目录定位到安装路径，请手动执行:`);
    if (entry.verify?.command) {
      console.log(`  ${entry.verify.command}`);
    }
    return false;
  }

  let hasFailure = false;
  console.log(`\n==> [${entry.id}] Verification Summary:`);
  for (const r of results) {
    const verText = r.installedVersion ? ` (installed: ${r.installedVersion}, manifest: ${entry.version})` : '';
    const locText = r.skillDir ? ` @ ${r.skillDir}` : '';
    console.log(`  - [${r.status}] ${r.agent}${verText}${locText}`);
    for (const warning of r.warnings || []) {
      console.warn(`    [warn] ${warning}`);
    }
    if (r.reason) {
      console.log(`    detail: ${r.reason}`);
    }
    if (r.status === 'FAIL') {
      hasFailure = true;
    }
  }
  return hasFailure;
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

function runPluginPerHarness(entry, opts) {
  if (opts.verifyOnly) {
    console.log(`\n==> [${entry.id} ${entry.version}] 原生插件校验指引:`);
    if (entry.verify?.command) {
      console.log(`  ${entry.verify.command}`);
    }
    return;
  }

  if (opts.discover) {
    const source = resolveInstallSource(entry, opts.source);
    const args = ['-y', 'skills@latest', 'add', source, '--list', '--full-depth'];
    console.log(`\n==> [${entry.id} ${entry.version}] Discovering skills via skills CLI (cwd: ${opts.cwd})`);
    console.log(`$ ${formatCommand('npx', args)}`);
    if (opts.dryRun) return;
    const status = execCommand('npx', args, opts.cwd);
    if (status !== 0) {
      process.exit(status);
    }
    return;
  }

  const harnessMap = entry.install.harnessCommands || {};
  const availableAgents = Object.keys(harnessMap);

  if (opts.agents.length === 0) {
    console.log(
      `\n==> [${entry.id} ${entry.version}] 按 Agent 原生插件机制安装（请传 --agent <name> 指定目标，或调用 ${entry.setupSkill || '对应安装 Skill'}）：`,
    );
    for (const agent of availableAgents) {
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

  if (opts.cwdSpecified) {
    console.log(`[note] ${entry.id}: 原生插件 CLI 通常执行全局安装，--cwd 参数不会改变其安装目录。`);
  }

  let matchedCount = 0;
  const missingAgents = [];

  for (const agent of opts.agents) {
    const spec = harnessMap[agent];
    if (!spec) {
      missingAgents.push(agent);
      continue;
    }
    matchedCount += 1;

    if (spec.type === 'in-app') {
      console.log(`\n==> [${entry.id} ${entry.version}] ${agent} 需在应用内/终端手动执行以下命令:`);
      for (const line of spec.instructions) {
        console.log(`  ${line}`);
      }
      continue;
    }

    if (spec.type === 'cli') {
      console.log(`\n==> [${entry.id} ${entry.version}] Syncing for ${agent}`);
      for (const [cmd, ...args] of spec.commands) {
        console.log(`$ ${formatCommand(cmd, args)}`);
        if (opts.dryRun) continue;
        const status = execCommand(cmd, args, opts.cwd);
        if (status !== 0) {
          process.exit(status);
        }
      }
    }
  }

  if (matchedCount === 0) {
    throw new Error(
      `${entry.id}: 未在清单中找到有效 --agent 目标 [${missingAgents.join(', ')}]（可用: ${availableAgents.join(', ')}）`,
    );
  }

  if (missingAgents.length > 0) {
    console.warn(
      `[warn] ${entry.id}: 未在清单中找到 agent [${missingAgents.join(', ')}] 的原生安装命令（支持: ${availableAgents.join(', ')}）`,
    );
  }

  if (entry.verify?.command) {
    console.log(`\n[verify] ${entry.verify.command}`);
  }
}

export function buildSkillsCliInvocations(entry, opts, platform = process.platform) {
  if (opts.discover) {
    return [{ label: 'Discovering', args: buildSkillsCliArgs(entry, opts) }];
  }

  // On native Windows, skills CLI requires installing devin without --global.
  if (platform === 'win32' && opts.global && opts.agents.includes('devin')) {
    const otherAgents = opts.agents.filter((a) => a !== 'devin');
    const invocations = [];
    if (otherAgents.length > 0) {
      invocations.push({
        label: `Syncing (${otherAgents.join(', ')})`,
        args: buildSkillsCliArgs(entry, opts, otherAgents, true),
      });
    }
    invocations.push({
      label: 'Syncing (devin, without --global on Windows)',
      args: buildSkillsCliArgs(entry, opts, ['devin'], false),
      note: '[note] Windows 下 devin 不支持 --global，已自动拆分为独立命令执行。',
    });
    return invocations;
  }

  return [{ label: 'Syncing', args: buildSkillsCliArgs(entry, opts) }];
}

function runSkillsCli(entry, opts) {
  if (opts.verifyOnly) {
    const results = verifySkillsCliInstall(entry, opts);
    const hasFailure = printVerificationReport(entry, results);
    if (hasFailure) {
      process.exit(1);
    }
    return;
  }

  if (opts.agents.length > 0 && Array.isArray(entry.supportedAgents)) {
    const unsupported = opts.agents.filter((a) => !entry.supportedAgents.includes(a));
    if (unsupported.length > 0) {
      console.warn(
        `[warn] ${entry.id}: agent(s) [${unsupported.join(', ')}] not in manifest supportedAgents (${entry.supportedAgents.join(', ')})`,
      );
    }
  }

  const invocations = buildSkillsCliInvocations(entry, opts);
  for (const { label, args, note } of invocations) {
    if (note) {
      console.log(note);
    }
    console.log(`\n==> [${entry.id} ${entry.version}] ${label} (cwd: ${opts.cwd})`);
    console.log(`$ ${formatCommand('npx', args)}`);

    if (opts.dryRun) {
      continue;
    }

    const status = execCommand('npx', args, opts.cwd);
    if (status !== 0) {
      if (opts.source === 'primary' && entry.install.fallbackSource) {
        console.error(
          `\n[hint] 主安装源失败，可重试 GitHub 备用源: node scripts/sync-external-skills.mjs --skill ${entry.id} --source github ...`,
        );
      }
      process.exit(status);
    }
  }

  if (!opts.discover && !opts.skipVerify) {
    if (opts.dryRun) {
      if (entry.verify?.command) {
        console.log(`    (安装后自动执行校验: ${entry.verify.command})`);
      }
    } else {
      const results = verifySkillsCliInstall(entry, opts);
      const hasFailure = printVerificationReport(entry, results);
      if (hasFailure) {
        process.exit(1);
      }
    }
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (shouldShowHelpByDefault(opts)) {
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

  for (const entry of entries) {
    if (entry.install?.method === 'plugin-per-harness') {
      runPluginPerHarness(entry, opts);
      continue;
    }

    if (entry.install?.method === 'skills-cli') {
      runSkillsCli(entry, opts);
      continue;
    }

    throw new Error(`Unsupported install method "${entry.install?.method}" for "${entry.id}"`);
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
