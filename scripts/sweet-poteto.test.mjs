import assert from 'node:assert/strict';
import { access, readdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { loadBundle } from '../plugin/bundle.mjs';

test('sweet-poteto is a single explicit-only skill that defers to poteto-mode assets', async () => {
  const { skills } = await loadBundle();
  const matches = skills.filter(skill => skill.id === 'sweet-poteto');
  assert.equal(matches.length, 1);
  const [mode] = matches;
  assert.equal(mode.name, 'sweet-poteto');
  assert.equal(mode.autoinvoke, false);
  assert.ok(mode.description);
  assert.ok(mode.content);

  const base = dirname(mode.path);
  assert.equal((await readdir(base)).length, 1);

  const refs = [...mode.content.matchAll(/`(\.\.[^`]+\.md)`/g)].map(match => match[1]);
  assert.ok(refs.length > 0);
  for (const ref of new Set(refs)) await access(resolve(base, ref));

  const linkedPlaybooks = new Set(refs.filter(ref => /playbooks\/[^/]+\.md$/.test(ref)).map(ref => ref.split('/').pop()));
  const potetoPlaybooks = await readdir(resolve(base, '../poteto-mode/playbooks'));
  assert.deepEqual([...linkedPlaybooks].sort(), potetoPlaybooks.filter(name => name.endsWith('.md')).sort());

  const prose = await readFile(mode.path, 'utf8');
  assert.match(prose, /## Delegation/);
  assert.match(prose, /\*\*Default is none\.\*\*/);
  assert.doesNotMatch(prose, /Defaults for every `subagent` call/);
});
