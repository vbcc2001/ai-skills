import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  buildSkillsCliInvocations,
  formatWindowsCommand,
  loadManifest,
  parseArgs,
  shouldShowHelpByDefault,
  verifySkillsCliInstall,
} from '../scripts/sync-external-skills.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const SCRIPT_PATH = path.join(REPO_ROOT, 'scripts', 'sync-external-skills.mjs');

test('shouldShowHelpByDefault guards accidental zero-arg execution', () => {
  assert.equal(shouldShowHelpByDefault(parseArgs([])), true);
  assert.equal(shouldShowHelpByDefault(parseArgs(['--global'])), true);
  assert.equal(shouldShowHelpByDefault(parseArgs(['--list'])), false);
  assert.equal(shouldShowHelpByDefault(parseArgs(['--all'])), false);
  assert.equal(shouldShowHelpByDefault(parseArgs(['--skill', 'archify'])), false);
  assert.equal(shouldShowHelpByDefault(parseArgs(['--verify'])), false);
  assert.equal(shouldShowHelpByDefault(parseArgs(['--discover'])), false);
});

test('parseArgs supports inline = values and normalizes/deduplicates agent aliases', () => {
  const opts = parseArgs([
    '--skill=archify',
    '--skill',
    'archify',
    '--agent=agy',
    '--agent',
    'antigravity',
    '--agent',
    'droid',
    '--agent',
    'claude',
    '--source=github',
    '--global',
    '-y',
    '--dry-run',
  ]);

  assert.deepEqual(opts.skills, ['archify']);
  assert.deepEqual(opts.agents, ['antigravity', 'factory-droid', 'claude-code']);
  assert.equal(opts.source, 'github');
  assert.equal(opts.global, true);
  assert.equal(opts.yes, true);
  assert.equal(opts.dryRun, true);
});

test('parseArgs rejects invalid options and values', () => {
  assert.throws(() => parseArgs(['--source', 'gitlab']), /--source must be/);
  assert.throws(() => parseArgs(['--skill']), /Missing value for --skill/);
  assert.throws(() => parseArgs(['--unknown-flag']), /Unknown argument/);
});

test('buildSkillsCliInvocations splits devin without --global on Windows only', () => {
  const manifest = loadManifest(path.join(REPO_ROOT, 'external-skills.json'));
  const archify = manifest.skills.find((s) => s.id === 'archify');
  const opts = parseArgs(['--skill', 'archify', '--agent', 'claude', '--agent', 'devin', '--global', '--yes']);

  const winInvocations = buildSkillsCliInvocations(archify, opts, 'win32');
  assert.equal(winInvocations.length, 2);
  assert.ok(winInvocations[0].args.includes('--global'));
  assert.ok(winInvocations[0].args.includes('claude-code'));
  assert.ok(!winInvocations[0].args.includes('devin'));
  assert.ok(!winInvocations[1].args.includes('--global'));
  assert.ok(winInvocations[1].args.includes('devin'));

  const linuxInvocations = buildSkillsCliInvocations(archify, opts, 'linux');
  assert.equal(linuxInvocations.length, 1);
  assert.ok(linuxInvocations[0].args.includes('--global'));
  assert.ok(linuxInvocations[0].args.includes('devin'));
});

test('formatWindowsCommand quotes spaces, quotes, and cmd metacharacters', () => {
  const formatted = formatWindowsCommand('npx', [
    '-y',
    'skills@latest',
    '--cwd',
    'C:\\My Projects\\demo & test',
    '%PATH%',
  ]);
  assert.equal(
    formatted,
    'npx -y skills@latest --cwd "C:\\My Projects\\demo & test" "%%PATH%%"',
  );
});

test('verifySkillsCliInstall checks version, companions, and doctor binary exit status', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-skills-verify-'));
  try {
    const manifest = loadManifest(path.join(REPO_ROOT, 'external-skills.json'));
    const archify = manifest.skills.find((s) => s.id === 'archify');

    const claudeSkillsRoot = path.join(tmpDir, '.claude', 'skills');
    const archifyDir = path.join(claudeSkillsRoot, 'archify');
    const archifyBinDir = path.join(archifyDir, 'bin');
    const archifyPrDir = path.join(claudeSkillsRoot, 'archify-pr');
    fs.mkdirSync(archifyBinDir, { recursive: true });
    fs.mkdirSync(archifyPrDir, { recursive: true });

    fs.writeFileSync(
      path.join(archifyDir, 'skill-release.json'),
      JSON.stringify({ version: '3.5.0' }),
      'utf8',
    );
    fs.writeFileSync(
      path.join(archifyBinDir, 'archify.mjs'),
      'process.exit(0);\n',
      'utf8',
    );

    const opts = parseArgs(['--skill', 'archify', '--agent', 'claude-code', '--cwd', tmpDir]);
    const passResults = verifySkillsCliInstall(archify, opts, {
      platform: 'linux',
      homeDir: tmpDir,
    });
    assert.equal(passResults.length, 1);
    assert.equal(passResults[0].status, 'PASS');
    assert.deepEqual(passResults[0].warnings, []);

    // Version mismatch + missing companion + failing doctor
    fs.rmSync(archifyPrDir, { recursive: true, force: true });
    fs.writeFileSync(
      path.join(archifyDir, 'skill-release.json'),
      JSON.stringify({ version: '3.4.0' }),
      'utf8',
    );
    fs.writeFileSync(
      path.join(archifyBinDir, 'archify.mjs'),
      'process.exit(2);\n',
      'utf8',
    );

    const failResults = verifySkillsCliInstall(archify, opts, {
      platform: 'linux',
      homeDir: tmpDir,
    });
    assert.equal(failResults.length, 1);
    assert.equal(failResults[0].status, 'FAIL');
    assert.equal(failResults[0].exitCode, 2);
    assert.ok(failResults[0].warnings.some((w) => w.includes('Missing companion')));
    assert.ok(failResults[0].warnings.some((w) => w.includes('Version mismatch')));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('CLI smoke: zero args prints help and --dry-run resolves aliases cleanly', () => {
  const helpRun = spawnSync(process.execPath, [SCRIPT_PATH], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
  assert.equal(helpRun.status, 0);
  assert.match(helpRun.stdout, /Usage: node scripts\/sync-external-skills\.mjs/);

  const dryRun = spawnSync(
    process.execPath,
    [SCRIPT_PATH, '--skill', 'superpowers', '--agent', 'agy', '--dry-run'],
    { cwd: REPO_ROOT, encoding: 'utf8' },
  );
  assert.equal(dryRun.status, 0);
  assert.match(dryRun.stdout, /agy plugin install https:\/\/github\.com\/obra\/superpowers/);

  const graphifyDry = spawnSync(
    process.execPath,
    [SCRIPT_PATH, '--skill', 'graphify', '--agent', 'agy', '--dry-run'],
    { cwd: REPO_ROOT, encoding: 'utf8' },
  );
  assert.equal(graphifyDry.status, 0);
  assert.match(graphifyDry.stdout, /graphify antigravity install/);

  const openspecRun = spawnSync(
    process.execPath,
    [SCRIPT_PATH, '--skill', 'openspec', '--agent', 'claude'],
    { cwd: REPO_ROOT, encoding: 'utf8' },
  );
  assert.equal(openspecRun.status, 0);
  assert.match(openspecRun.stdout, /openspec init/);
});
