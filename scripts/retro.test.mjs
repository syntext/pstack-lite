import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { loadBundle } from '../plugin/bundle.mjs';

test('retro is registered once as an explicit-only skill with resolvable local references', async () => {
  const { skills } = await loadBundle();
  const matches = skills.filter(skill => skill.id === 'retro');
  assert.equal(matches.length, 1);
  const [retro] = matches;
  assert.equal(retro.name, 'retro');
  assert.equal(retro.autoinvoke, false);
  assert.ok(retro.description);
  assert.ok(retro.content);
  const links = [...retro.content.matchAll(/\]\(([^)]+)\)/g)].map(match => match[1]);
  const local = links.filter(link => !/^https?:/.test(link));
  assert.ok(local.includes('../reflect/SKILL.md'));
  assert.ok(local.includes('LICENSE'));
  for (const link of local) await access(resolve(dirname(retro.path), link));
  const license = await readFile(resolve(dirname(retro.path), 'LICENSE'), 'utf8');
  assert.match(license, /Copyright \(c\) 2026 Matt Pocock/);
  assert.match(license, /Permission is hereby granted, free of charge/);
});
