import assert from 'node:assert/strict';
import { access, readdir, readFile } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadBundle } from '../plugin/bundle.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

/** @param {string} path */
async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

/**
 * @param {string} dir
 * @param {string[]} extensions
 * @returns {Promise<string[]>}
 */
async function files(dir, extensions) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules') continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await files(path, extensions)));
    else if (extensions.some(extension => entry.name.endsWith(extension))) found.push(path);
  }
  return found;
}

/** @param {string} content */
function localLinks(content) {
  return [...content.matchAll(/\]\(([^)]+)\)/g)]
    .map(match => match[1])
    .filter(target => !/^(https?:|mailto:|#)/.test(target))
    .map(target => target.split('#')[0]);
}

const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const forbidden = [
  '~/.cursor',
  '.cursor/',
  'pstack-models.mdc',
  'subagent_type',
  'run_in_background',
  'generalPurpose',
  'AskQuestion',
  'cursor-team-kit',
  '/deslop',
  'agent-transcripts',
  '/visualize',
  '/loop',
  'claude-opus-5',
  'claude-fable-5',
  'gemini-4',
  'grok-4',
  'figure-it-out',
  '**architect**',
  'Babysit',
  'Autopilot',
  'worker.md',
  'plugins/cache',
].map(token => ({ token, regex: new RegExp(escape(token)) }));

const cursorWordAllowed = new Set([
  'skills/poteto-mode/references/opencode.md',
  'skills/setup-pstack/references/model-configuration.md',
]);

test('every bundled skill is registered once under its folder name, and only setup-pstack loads itself', async () => {
  const { skills } = await loadBundle();
  const ids = skills.map(skill => skill.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const skill of skills) {
    assert.equal(skill.name, skill.id, skill.id);
    assert.ok(skill.description, skill.id);
    assert.ok(skill.content, skill.id);
    assert.equal(skill.autoinvoke, skill.id === 'setup-pstack', skill.id);
  }
  for (const file of [
    ...(await files(join(root, 'skills'), ['.md'])),
    ...(await files(join(root, 'agents'), ['.md'])),
  ]) {
    assert.doesNotMatch(await readFile(file, 'utf8'), /disable-model-invocation/, relative(root, file));
  }
});

test('local links in every SKILL.md resolve', async () => {
  const { skills } = await loadBundle();
  for (const skill of skills) {
    const links = localLinks(skill.content);
    if (skill.id === 'retro') assert.ok(links.includes('../reflect/SKILL.md'));
    for (const link of links) {
      assert.ok(await exists(resolve(dirname(skill.path), link)), `${skill.id} links to missing ${link}`);
    }
  }
});

test('vendored skills keep their MIT license', async () => {
  const { skills } = await loadBundle();
  const licensed = [];
  for (const skill of skills) {
    const license = join(dirname(skill.path), 'LICENSE');
    if (!(await exists(license))) continue;
    licensed.push(skill.id);
    const text = await readFile(license, 'utf8');
    assert.match(text, /Permission is hereby granted, free of charge/, skill.id);
    if (skill.id === 'retro') assert.match(text, /Copyright \(c\) 2026 Matt Pocock/);
  }
  assert.ok(licensed.includes('retro'));
});

test('no Cursor-only text ships in skills, agents, or docs', async () => {
  const scanned = [
    ...(await files(join(root, 'skills'), ['.md', '.mjs', '.js', '.sh', '.json', '.tsv'])),
    ...(await files(join(root, 'agents'), ['.md', '.mjs', '.js', '.sh', '.json', '.tsv'])),
    ...(await files(join(root, 'docs'), ['.md', '.mjs', '.js', '.sh', '.json', '.tsv'])),
  ];
  const hits = [];
  for (const file of scanned) {
    const rel = relative(root, file).split(sep).join('/');
    const lines = (await readFile(file, 'utf8')).split('\n');
    lines.forEach((line, index) => {
      for (const { token, regex } of forbidden) {
        if (regex.test(line)) hits.push(`${rel}:${index + 1} ${token}`);
      }
      if (!cursorWordAllowed.has(rel) && /\bCursor\b/.test(line)) hits.push(`${rel}:${index + 1} Cursor`);
    });
  }
  assert.equal(hits.length, 0, hits.join('\n'));
});
