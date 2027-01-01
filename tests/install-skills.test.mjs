import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  discoverBuiltinSkills,
  installSkills,
  MANAGED_MARKER,
  parseArgs,
} from '../scripts/install-skills.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const SCRIPT_PATH = path.join(REPO_ROOT, 'scripts', 'install-skills.mjs');

test('discoverBuiltinSkills discovers all repo skills including folded YAML descriptions', () => {
  const skills = discoverBuiltinSkills();
  assert.ok(skills.length >= 25);
  const grilling = skills.find((s) => s.name === 'grilling');
  assert.ok(grilling);
  assert.equal(grilling.explicitOnly, false);

  const ponytail = skills.find((s) => s.name === 'ponytail');
  assert.ok(ponytail);
  assert.equal(ponytail.explicitOnly, false);
  assert.match(ponytail.description, /Lazy senior dev mode/);

  const council = skills.find((s) => s.name === 'council');
  assert.ok(council);
  assert.equal(council.explicitOnly, false);

  const wayfinder = skills.find((s) => s.name === 'wayfinder');
  assert.ok(wayfinder);
  assert.equal(wayfinder.explicitOnly, true);

  const setupArchify = skills.find((s) => s.name === 'setup-archify');
  assert.ok(setupArchify);
  assert.equal(setupArchify.explicitOnly, true);
});

test('installSkills copies skills, writes managed marker, and updates idempotently', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-skills-copy-'));
  try {
    const opts = parseArgs([
      '--agent',
      'claude',
      '--cwd',
      tmpDir,
      '--only',
      'grilling',
      '--only',
      'tdd',
    ]);

    const first = installSkills(opts, { homeDir: tmpDir });
    assert.equal(first.installed, 2);
    assert.equal(first.updated, 0);
    assert.equal(first.conflicts, 0);

    const grillingDir = path.join(tmpDir, '.claude', 'skills', 'grilling');
    assert.ok(fs.existsSync(path.join(grillingDir, 'SKILL.md')));
    assert.ok(fs.existsSync(path.join(grillingDir, MANAGED_MARKER)));

    const second = installSkills(opts, { homeDir: tmpDir });
    assert.equal(second.installed, 0);
    assert.equal(second.updated, 2);
    assert.equal(second.conflicts, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('installSkills protects unmanaged directories unless --force is passed', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-skills-conflict-'));
  try {
    const customDir = path.join(tmpDir, '.cursor', 'skills', 'grilling');
    fs.mkdirSync(customDir, { recursive: true });
    const sentinelFile = path.join(customDir, 'custom.txt');
    fs.writeFileSync(sentinelFile, 'do not overwrite', 'utf8');

    const safeOpts = parseArgs(['--agent', 'cursor', '--cwd', tmpDir, '--only', 'grilling']);
    const blocked = installSkills(safeOpts, { homeDir: tmpDir });
    assert.equal(blocked.conflicts, 1);
    assert.equal(blocked.installed, 0);
    assert.equal(fs.readFileSync(sentinelFile, 'utf8'), 'do not overwrite');

    const forceOpts = parseArgs([
      '--agent',
      'cursor',
      '--cwd',
      tmpDir,
      '--only',
      'grilling',
      '--force',
    ]);
    const forced = installSkills(forceOpts, { homeDir: tmpDir });
    assert.equal(forced.conflicts, 0);
    assert.equal(forced.updated, 1);
    assert.ok(fs.existsSync(path.join(customDir, 'SKILL.md')));
    assert.equal(fs.existsSync(sentinelFile), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('installSkills link mode creates symlinks and reports unchanged on re-run', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-skills-link-'));
  try {
    const opts = parseArgs([
      '--agent',
      'agy',
      '--global',
      '--link',
      '--only',
      'grilling',
    ]);

    const first = installSkills(opts, { homeDir: tmpDir });
    assert.equal(first.installed, 1);
    const dest = path.join(tmpDir, '.gemini', 'antigravity', 'skills', 'grilling');
    assert.equal(fs.lstatSync(dest).isSymbolicLink(), true);

    const second = installSkills(opts, { homeDir: tmpDir });
    assert.equal(second.unchanged, 1);
    assert.equal(second.updated, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('installSkills dry-run performs no writes and respects --exclude', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-skills-dry-'));
  try {
    const allCount = discoverBuiltinSkills().length;
    const opts = parseArgs([
      '--agent',
      'codex',
      '--cwd',
      tmpDir,
      '--exclude',
      'setup-archify',
      '--dry-run',
    ]);
    const summary = installSkills(opts, { homeDir: tmpDir });
    assert.equal(summary.installed, allCount - 1);
    assert.equal(fs.existsSync(path.join(tmpDir, '.codex')), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('CLI smoke: zero args prints help and --list lists built-in skills', () => {
  const helpRun = spawnSync(process.execPath, [SCRIPT_PATH], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
  assert.equal(helpRun.status, 0);
  assert.match(helpRun.stdout, /Usage: node scripts\/install-skills\.mjs/);

  const listRun = spawnSync(process.execPath, [SCRIPT_PATH, '--list'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
  assert.equal(listRun.status, 0);
  assert.match(listRun.stdout, /grilling/);
  assert.match(listRun.stdout, /setup-archify/);
});
