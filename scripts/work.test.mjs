import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { areaOf, git } from './lib.mjs';

const repo = fileURLToPath(new URL('..', import.meta.url));
const env = { ...process.env, GH_TOKEN: 'ongeldig', GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t', GIT_CONFIG_GLOBAL: '/dev/null' };
delete env.NODE_TEST_CONTEXT;

test('elk bestand hoort bij een gebied', () => {
  assert.equal(areaOf('server/storage/files.js'), 'opslag');
  assert.equal(areaOf('server/app.js'), 'server');
  assert.equal(areaOf('client/ui/verhaal.css'), 'verhaal');
  assert.equal(areaOf('package.json'), 'werkwijze');
});

test('claims: gelijktijdig, scope en vrijgeven', { timeout: 60000 }, async (t) => {
  const tmp = mkdtempSync(join(tmpdir(), 'werk-'));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const g = (cwd, ...a) => execFileSync('git', a, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const work = (cwd, ...a) => new Promise((r) => execFile('node', [join(cwd, 'scripts/work.mjs'), ...a], { cwd, env }, (err, out, e) => r({ ok: !err, out: out + e })));
  g(tmp, 'init', '-q', '--bare', '-b', 'main', 'remote.git');
  const a = join(tmp, 'a'), b = join(tmp, 'b');
  g(tmp, 'clone', '-q', 'remote.git', 'a'); g(a, 'checkout', '-q', '-B', 'main');
  cpSync(join(repo, 'scripts'), join(a, 'scripts'), { recursive: true });
  for (const f of ['areas.json', '.gitignore']) cpSync(join(repo, f), join(a, f));
  rmSync(join(a, 'scripts/work.test.mjs'));
  writeFileSync(join(a, 'package.json'), '{"type":"module","scripts":{"test":"node -e 0"}}');
  g(a, 'add', '-A'); g(a, 'commit', '-qm', 'start'); g(a, 'push', '-q', 'origin', 'main');
  g(tmp, 'clone', '-q', 'remote.git', 'b');

  mkdirSync(join(a, 'node_modules')); mkdirSync(join(b, 'node_modules')); // worden gedeeld met de werkmap

  // Zelfde issue, tegelijk: precies één wint.
  const race = await Promise.all([work(a, 'claim', '1', 'engine'), work(b, 'claim', '1', 'engine')]);
  assert.equal(race.filter((r) => r.ok).length, 1, JSON.stringify(race));
  const [win, lose] = race[0].ok ? [a, b] : [b, a];
  assert.equal(existsSync(join(lose, '.worktrees/issue-1')), false);

  // Ander issue, zelfde gebied: geweigerd, en niets blijft half geclaimd achter.
  const clash = await work(lose, 'claim', '2', 'engine,regels');
  assert.equal(clash.ok, false); assert.match(clash.out, /bezet door #1/);
  const free = await work(lose, 'claim', '2', 'regels'); assert.ok(free.ok, free.out);

  // Buiten het gebied werken wordt tegengehouden, binnen het gebied niet.
  const dir = join(win, '.worktrees/issue-1');
  appendFileSync(join(dir, 'areas.json'), '\n'); g(dir, 'commit', '-qam', 'te breed');
  const wide = await work(dir, 'finish'); assert.equal(wide.ok, false); assert.match(wide.out, /Buiten je gebied/);
  const ext = await work(dir, 'extend', 'werkwijze'); assert.ok(ext.ok, ext.out);
  const done = await work(dir, 'finish'); assert.ok(done.ok, done.out);
  assert.match((await work(lose, 'status')).out, /werkwijze\s+bezet\s+#1/);

  // Na vrijgeven kan een ander verder.
  const rel = await work(win, 'release', '1', '--drop'); assert.ok(rel.ok, rel.out);
  const next = await work(lose, 'claim', '3', 'engine,werkwijze'); assert.ok(next.ok, next.out);
});
