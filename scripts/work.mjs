#!/usr/bin/env node
// Verdeelt werk over meerdere AI-clients en mensen. Zie AGENTS.md.
// De remote is de scheidsrechter: een claim is een branch plus een slot per gebied,
// in één atomaire push. Bestaat een van beide al, dan weigert git de hele push.
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, symlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { areas, attempt, claimedAreas, git, github, outOfScope, repoSlug } from './lib.mjs';

const root = dirname(resolve(git(['rev-parse', '--path-format=absolute', '--git-common-dir'])));
const die = (m) => { console.error(m); process.exit(1); };
const [cmd, ...args] = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf('--' + n); return i < 0 ? null : args.splice(i, 2)[1]; };
const agent = (flag('agent') || process.env.AGENT_NAME || attempt(() => git(['config', 'user.name'])) || 'onbekend').replace(/\s+/g, ' ');
const fetchAll = () => git(['fetch', '--prune', '--quiet', 'origin', '+refs/heads/*:refs/remotes/origin/*']);
const lockRef = (a) => `refs/heads/lock/${a}`;
const hasGh = () => repoSlug() !== null && attempt(() => github('GET', '')) !== null;
const issueNo = (v) => (/^\d+$/.test(v ?? '') ? v : die('Geef een issuenummer.'));
const areaList = (v) => {
  const list = [...new Set((v ?? '').split(',').map((s) => s.trim()).filter(Boolean))].sort();
  const wrong = list.filter((a) => !Object.hasOwn(areas, a));
  if (!list.length || wrong.length) die(`Kies een of meer gebieden: ${Object.keys(areas).join(', ')}${wrong.length ? `\nOnbekend: ${wrong.join(', ')}` : ''}`);
  return list;
};
const currentIssue = () => git(['branch', '--show-current']).match(/^issue\/(\d+)$/)?.[1] ?? die('Dit werkt alleen in de werkmap van een issue.');
// Het kenmerk maakt elke claim uniek. Zonder dat geven twee claims van dezelfde naam in
// dezelfde seconde dezelfde commit, en ziet git de tweede push als 'al bijgewerkt'.
const claimText = (n, list) => ['commit', '--quiet', '--allow-empty', '-m', `Claim #${n}`, '-m', `Gebied: ${list.join(', ')}\nAgent: ${agent}\nKenmerk: ${randomUUID()}`];

// Maakt refs alleen aan als ze nog niet bestaan, en allemaal of geen.
function pushNew(refs, cwd) {
  const leases = refs.map(([, to]) => `--force-with-lease=${to}:`);
  return attempt(() => git(['push', '--quiet', '--atomic', ...leases, 'origin', ...refs.map(([from, to]) => `${from}:${to}`)], { cwd })) !== null;
}
const locks = () => git(['for-each-ref', '--format=%(refname:lstrip=4)%09%(contents:subject)%09%(contents:trailers:key=Agent,valueonly,separator=)%09%(committerdate:relative)', 'refs/remotes/origin/lock/'])
  .split('\n').filter(Boolean).map((l) => { const [area, subject, who, age] = l.split('\t'); return { area, issue: subject.replace(/\D/g, ''), who, age }; });

const commands = {
  claim() {
    const n = issueNo(args[0]), list = areaList(args[1]);
    fetchAll();
    const dir = join(root, '.worktrees', `issue-${n}`), branch = `issue/${n}`;
    if (existsSync(dir)) die(`Hier bestaat al een werkmap voor #${n}: ${dir}`);
    if (attempt(() => git(['rev-parse', '--verify', '--quiet', `origin/${branch}`]))) die(`#${n} is al geclaimd. Kijk met: npm run work status`);
    // Een oude lokale branch kan nog werk bevatten dat nergens anders staat.
    if (attempt(() => git(['rev-parse', '--verify', '--quiet', `refs/heads/${branch}`]))) die(`Lokale branch ${branch} bestaat nog. Hernoem of verwijder die eerst.`);
    git(['worktree', 'add', '--quiet', '--no-track', '-b', branch, dir, 'origin/main']);
    git(claimText(n, list), { cwd: dir });
    if (!pushNew([['HEAD', `refs/heads/${branch}`], ...list.map((a) => ['HEAD', lockRef(a)])], dir)) {
      git(['worktree', 'remove', '--force', dir]); git(['branch', '-D', '--quiet', branch]);
      fetchAll();
      const busy = locks().filter((l) => list.includes(l.area));
      die(busy.length ? busy.map((l) => `Gebied ${l.area} is bezet door #${l.issue} (${l.who}, ${l.age}).`).join('\n') + '\nKies ander werk.' : `#${n} kon niet worden geclaimd. Is iemand je voor, of mis je schrijfrechten?`);
    }
    git(['branch', '--quiet', '--set-upstream-to', `origin/${branch}`], { cwd: dir });
    if (existsSync(join(root, 'node_modules')) && !existsSync(join(dir, 'node_modules'))) symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'), 'junction');
    console.log(`#${n} is van jou (${list.join(', ')}).\nWerk in: ${dir}`);
  },
  extend() {
    const n = currentIssue(), have = claimedAreas('HEAD');
    const list = areaList(args[0]).filter((a) => !have.includes(a));
    if (!list.length) die('Die gebieden heb je al.');
    fetchAll();
    const before = git(['rev-parse', 'HEAD']);
    if (git(['diff', '--cached', '--name-only'])) die('Commit eerst je klaargezette wijzigingen.');
    git(claimText(n, list));
    if (!pushNew(list.map((a) => ['HEAD', lockRef(a)]))) { git(['reset', '--soft', before]); die('Minstens één gebied is bezet. Kijk met: npm run work status'); }
    console.log(`Erbij geclaimd: ${list.join(', ')}`);
  },
  status() {
    fetchAll();
    const busy = new Map(locks().map((l) => [l.area, l]));
    for (const [a, { about }] of Object.entries(areas)) {
      const l = busy.get(a);
      console.log(`${a.padEnd(14)} ${l ? `bezet  #${l.issue}, ${l.who}, ${l.age}` : `vrij   ${about}`}`);
    }
    if (hasGh()) console.log('\nOpen issues:\n' + (attempt(() => github('GET', '/issues?state=open&per_page=100').filter((i) => !i.pull_request).map((i) => `#${i.number} ${i.title}`).join('\n')) ?? 'niet op te halen'));
  },
  sync() {
    currentIssue();
    if (git(['status', '--porcelain'])) die('Commit eerst je wijzigingen.');
    fetchAll();
    if (attempt(() => git(['merge', '--no-edit', 'origin/main'])) === null) die('Conflict met main. Los het op in deze werkmap, commit, en ga verder.');
    console.log('Bijgewerkt met main.');
  },
  finish() {
    const n = currentIssue();
    commands.sync();
    const { claimed, files, bad } = outOfScope('HEAD');
    if (!files.length) die('Er is nog niets gewijzigd.');
    if (bad.length) die(`Buiten je gebied (${claimed.join(', ')}):\n  ${bad.join('\n  ')}\nZet ze terug of claim erbij met: npm run work extend <gebied>`);
    execFileSync('npm', ['test', '--silent'], { stdio: 'inherit', shell: process.platform === 'win32' });
    git(['push', '--quiet', 'origin', 'HEAD']);
    if (!hasGh()) return console.log(`Gepusht. Open nu zelf een pull request van issue/${n} naar main, met "Closes #${n}" in de tekst.`);
    const title = git(['log', '--no-merges', '--format=%s', 'origin/main..HEAD']).split('\n').find((s) => !s.startsWith('Claim #')) ?? `Issue #${n}`;
    const body = `Closes #${n}\n\nGebied: ${claimed.join(', ')}\nAgent: ${agent}`;
    const owner = repoSlug().split('/')[0];
    const pr = github('GET', `/pulls?state=open&head=${owner}:issue/${n}`)[0]
      ?? github('POST', '/pulls', { title, body, head: `issue/${n}`, base: 'main' });
    console.log(`Pull request: ${pr.html_url}`);
    if (attempt(() => execFileSync('gh', ['pr', 'merge', String(pr.number), '--auto', '--squash'], { stdio: 'ignore' })) === null) console.log('Automatisch mergen kan hier niet. Merge de pull request (squash) als de controles groen zijn.');
  },
  release() {
    // Geeft sloten vrij en ruimt de werkmap op. De branch op GitHub blijft staan, tenzij --drop.
    const drop = args.includes('--drop');
    const n = issueNo(args.find((a) => a !== '--drop'));
    fetchAll();
    const refs = locks().filter((l) => l.issue === n).map((l) => `:${lockRef(l.area)}`);
    if (drop && attempt(() => git(['rev-parse', '--verify', '--quiet', `origin/issue/${n}`]))) refs.push(`:refs/heads/issue/${n}`);
    if (refs.length) git(['push', '--quiet', 'origin', ...refs]);
    const dir = join(root, '.worktrees', `issue-${n}`);
    if (existsSync(dir)) {
      if (attempt(() => git(['worktree', 'remove', dir])) === null) console.log(`Werkmap blijft staan, er zit niet-opgeslagen werk in: ${dir}`);
    }
    console.log(`#${n}: ${refs.length} verwijzing(en) vrijgegeven.`);
  },
};
if (!Object.hasOwn(commands, cmd ?? '')) die(`Gebruik: npm run work <opdracht>
  status                       wat is vrij, wie doet wat
  claim <nr> <gebied[,gebied]> issue en gebied vastzetten, eigen werkmap maken
  extend <gebied>              gebied erbij claimen
  sync                         main binnenhalen
  finish                       controleren, pushen, pull request openen
  release <nr> [--drop]        sloten vrijgeven (--drop: ook de branch weg)
Geef je naam mee met --agent of AGENT_NAME.`);
commands[cmd]();
