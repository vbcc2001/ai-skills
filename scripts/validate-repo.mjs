#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, '..');

function stripFencedCodeBlocks(markdown) {
  return markdown.replace(/^```[\s\S]*?^```/gm, '');
}

function parseFrontmatter(markdown) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) {
    return null;
  }
  const fields = {};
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
      fields[key] = blockLines.filter(Boolean).join(val === '>' ? ' ' : '\n');
      continue;
    }
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (val === 'true') {
      fields[key] = true;
    } else if (val === 'false') {
      fields[key] = false;
    } else {
      fields[key] = val;
    }
  }
  return fields;
}

function parseOpenAiYaml(content) {
  const result = {};
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const kv = trimmed.match(/^([A-Za-z0-9_-]+):\s*(.+)$/);
    if (!kv) continue;
    let val = kv[2].trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (val === 'true') {
      result[kv[1]] = true;
    } else if (val === 'false') {
      result[kv[1]] = false;
    } else {
      result[kv[1]] = val;
    }
  }
  return result;
}

function extractRelativeMarkdownLinks(markdown) {
  const cleaned = stripFencedCodeBlocks(markdown);
  const links = [];
  const regex = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let match;
  while ((match = regex.exec(cleaned)) !== null) {
    const href = match[1];
    if (
      !href ||
      href.startsWith('http://') ||
      href.startsWith('https://') ||
      href.startsWith('mailto:') ||
      href.startsWith('#')
    ) {
      continue;
    }
    const withoutAnchor = href.split('#')[0];
    if (withoutAnchor) {
      links.push(withoutAnchor);
    }
  }
  return links;
}

function extractSkillToolTargets(markdown) {
  const cleaned = stripFencedCodeBlocks(markdown);
  const targets = [];

  // Match: Call the Skill tool with "foo" / `foo`
  const singleRegex = /Call the Skill tool with\s+["'`]([a-z0-9-]+)["'`]/g;
  let match;
  while ((match = singleRegex.exec(cleaned)) !== null) {
    targets.push(match[1]);
  }

  // Match: Call the Skill tool twice, for "foo" and "bar"
  const multiRegex = /Call the Skill tool twice,\s+for\s+["'`]([a-z0-9-]+)["'`]\s+and\s+["'`]([a-z0-9-]+)["'`]/g;
  while ((match = multiRegex.exec(cleaned)) !== null) {
    targets.push(match[1], match[2]);
  }

  return targets;
}

function collectMarkdownFiles(dirPath) {
  const results = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectMarkdownFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      results.push(full);
    }
  }
  return results;
}

export function validateRepo(repoRoot = DEFAULT_REPO_ROOT) {
  const errors = [];
  const stats = {
    builtinSkills: 0,
    externalEntries: 0,
    checkedLinks: 0,
  };

  const skillsDir = path.join(repoRoot, 'skills');
  if (!fs.existsSync(skillsDir)) {
    errors.push(`Missing skills directory: ${skillsDir}`);
    return { errors, stats };
  }

  const skillEntries = fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name));

  const skillMetaMap = new Map();

  for (const entry of skillEntries) {
    const skillName = entry.name;
    const skillPath = path.join(skillsDir, skillName);
    const skillMdPath = path.join(skillPath, 'SKILL.md');
    const openAiYamlPath = path.join(skillPath, 'agents', 'openai.yaml');

    if (!fs.existsSync(skillMdPath)) {
      errors.push(`skills/${skillName}: missing SKILL.md`);
      continue;
    }

    const mdContent = fs.readFileSync(skillMdPath, 'utf8');
    const fm = parseFrontmatter(mdContent);
    if (!fm) {
      errors.push(`skills/${skillName}/SKILL.md: missing or invalid YAML frontmatter`);
      continue;
    }

    if (fm.name !== skillName) {
      errors.push(
        `skills/${skillName}/SKILL.md: frontmatter name "${fm.name}" does not match directory name "${skillName}"`,
      );
    }
    if (!fm.description || typeof fm.description !== 'string' || !fm.description.trim()) {
      errors.push(`skills/${skillName}/SKILL.md: frontmatter description is empty`);
    }

    const explicitOnly = fm['disable-model-invocation'] === true;
    skillMetaMap.set(skillName, { explicitOnly, mdContent, skillPath });

    if (!fs.existsSync(openAiYamlPath)) {
      errors.push(`skills/${skillName}: missing agents/openai.yaml`);
    } else {
      const yamlMeta = parseOpenAiYaml(fs.readFileSync(openAiYamlPath, 'utf8'));
      if (!yamlMeta.display_name) {
        errors.push(`skills/${skillName}/agents/openai.yaml: missing display_name`);
      }
      if (!yamlMeta.short_description) {
        errors.push(`skills/${skillName}/agents/openai.yaml: missing short_description`);
      }
      const yamlExplicitOnly = yamlMeta.allow_implicit_invocation === false;
      if (explicitOnly !== yamlExplicitOnly) {
        errors.push(
          `skills/${skillName}: invocation mismatch (SKILL.md disable-model-invocation=${explicitOnly}, openai.yaml allow_implicit_invocation=${yamlMeta.allow_implicit_invocation ?? 'unset'})`,
        );
      }
    }

    for (const mdFile of collectMarkdownFiles(skillPath)) {
      const content = fs.readFileSync(mdFile, 'utf8');
      for (const relLink of extractRelativeMarkdownLinks(content)) {
        stats.checkedLinks += 1;
        const resolved = path.resolve(path.dirname(mdFile), relLink);
        if (!fs.existsSync(resolved)) {
          const displayFile = path.relative(repoRoot, mdFile);
          errors.push(`${displayFile}: broken relative link "${relLink}"`);
        }
      }
    }
  }

  stats.builtinSkills = skillMetaMap.size;

  // Validate Skill tool call targets across built-in skills.
  for (const [skillName, info] of skillMetaMap.entries()) {
    const targets = extractSkillToolTargets(info.mdContent);
    for (const target of targets) {
      const targetMeta = skillMetaMap.get(target);
      if (!targetMeta) {
        errors.push(
          `skills/${skillName}/SKILL.md: references missing skill "${target}" via Skill tool`,
        );
      } else if (targetMeta.explicitOnly) {
        errors.push(
          `skills/${skillName}/SKILL.md: invokes "${target}" via Skill tool, but "${target}" has disable-model-invocation: true`,
        );
      }
    }
  }

  // Validate external-skills.json.
  const manifestPath = path.join(repoRoot, 'external-skills.json');
  const externalIds = [];
  if (!fs.existsSync(manifestPath)) {
    errors.push('Missing external-skills.json at repo root');
  } else {
    let manifest;
    try {
      manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    } catch (err) {
      errors.push(`external-skills.json: invalid JSON (${err.message})`);
    }

    if (manifest) {
      if (manifest.schemaVersion !== 1) {
        errors.push(`external-skills.json: expected schemaVersion 1, got ${manifest.schemaVersion}`);
      }
      if (!Array.isArray(manifest.skills) || manifest.skills.length === 0) {
        errors.push('external-skills.json: "skills" must be a non-empty array');
      } else {
        const seenIds = new Set();
        const requiredFields = [
          'id',
          'name',
          'description',
          'repository',
          'license',
          'version',
          'upstreamCommit',
          'upstreamUpdatedAt',
          'recordedAt',
        ];

        for (const item of manifest.skills) {
          for (const field of requiredFields) {
            if (!item[field] || typeof item[field] !== 'string') {
              errors.push(`external-skills.json [${item.id || '?'}]: missing required string field "${field}"`);
            }
          }
          if (item.id) {
            if (seenIds.has(item.id)) {
              errors.push(`external-skills.json: duplicate skill id "${item.id}"`);
            }
            seenIds.add(item.id);
            externalIds.push(item.id);
          }
          if (!Array.isArray(item.includedSkills) || item.includedSkills.length === 0) {
            errors.push(`external-skills.json [${item.id}]: includedSkills must be a non-empty array`);
          }
          if (item.setupSkill && !skillMetaMap.has(item.setupSkill)) {
            errors.push(
              `external-skills.json [${item.id}]: setupSkill "${item.setupSkill}" not found under skills/`,
            );
          }
          if (!item.verify?.command) {
            errors.push(`external-skills.json [${item.id}]: missing verify.command`);
          }

          const method = item.install?.method;
          if (method === 'skills-cli') {
            if (!item.install.source) {
              errors.push(`external-skills.json [${item.id}]: skills-cli entry requires install.source`);
            }
            if (!Array.isArray(item.supportedAgents) || item.supportedAgents.length === 0) {
              errors.push(`external-skills.json [${item.id}]: supportedAgents must be a non-empty array`);
            }
          } else if (method === 'plugin-per-harness') {
            const map = item.install.harnessCommands;
            if (!map || typeof map !== 'object') {
              errors.push(`external-skills.json [${item.id}]: plugin-per-harness requires install.harnessCommands`);
            } else {
              const supportedSet = new Set(item.supportedAgents || []);
              const commandKeys = Object.keys(map);
              for (const agent of supportedSet) {
                if (!map[agent]) {
                  errors.push(
                    `external-skills.json [${item.id}]: supportedAgents contains "${agent}" missing from harnessCommands`,
                  );
                }
              }
              for (const key of commandKeys) {
                if (!supportedSet.has(key)) {
                  errors.push(
                    `external-skills.json [${item.id}]: harnessCommands contains "${key}" missing from supportedAgents`,
                  );
                }
                const spec = map[key];
                if (spec.type === 'cli') {
                  if (!Array.isArray(spec.commands) || spec.commands.length === 0) {
                    errors.push(
                      `external-skills.json [${item.id}]: harnessCommands.${key} (cli) must define non-empty commands`,
                    );
                  }
                } else if (spec.type === 'in-app') {
                  if (!Array.isArray(spec.instructions) || spec.instructions.length === 0) {
                    errors.push(
                      `external-skills.json [${item.id}]: harnessCommands.${key} (in-app) must define non-empty instructions`,
                    );
                  }
                } else {
                  errors.push(
                    `external-skills.json [${item.id}]: harnessCommands.${key} has invalid type "${spec.type}"`,
                  );
                }
              }
            }
          } else {
            errors.push(`external-skills.json [${item.id}]: unsupported install.method "${method}"`);
          }
        }
        stats.externalEntries = manifest.skills.length;
      }
    }
  }

  // Validate README.md index and relative links.
  const readmePath = path.join(repoRoot, 'README.md');
  if (!fs.existsSync(readmePath)) {
    errors.push('Missing README.md at repo root');
  } else {
    const readme = fs.readFileSync(readmePath, 'utf8');
    for (const skillName of skillMetaMap.keys()) {
      if (!readme.includes(`skills/${skillName}`)) {
        errors.push(`README.md: missing reference to built-in skill "skills/${skillName}"`);
      }
    }
    for (const extId of externalIds) {
      if (!readme.includes(`| \`${extId}\` |`)) {
        errors.push(`README.md: missing external-skills table row for "${extId}"`);
      }
    }
    for (const relLink of extractRelativeMarkdownLinks(readme)) {
      stats.checkedLinks += 1;
      const resolved = path.resolve(repoRoot, relLink);
      if (!fs.existsSync(resolved)) {
        errors.push(`README.md: broken relative link "${relLink}"`);
      }
    }
  }

  return { errors, stats };
}

function main() {
  const { errors, stats } = validateRepo();
  if (errors.length > 0) {
    console.error(`Repository validation FAILED (${errors.length} error(s)):`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `Repository validation PASSED: ${stats.builtinSkills} built-in skills, ${stats.externalEntries} external entries, ${stats.checkedLinks} relative links verified.`,
  );
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMainModule) {
  main();
}
