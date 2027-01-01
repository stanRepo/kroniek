// Zet docs/backlog.json om in GitHub-issues. Titels die al bestaan worden overgeslagen.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { areas } from './lib.mjs';

const gh = (...a) => execFileSync('gh', a, { encoding: 'utf8' });
const backlog = JSON.parse(readFileSync(new URL('../docs/backlog.json', import.meta.url), 'utf8'));
for (const [name, a] of Object.entries(areas)) gh('label', 'create', `gebied:${name}`, '--description', a.about, '--color', '33564c', '--force');
const known = new Set(JSON.parse(gh('issue', 'list', '--state', 'all', '--limit', '500', '--json', 'title')).map((i) => i.title));
for (const i of backlog.filter((x) => !known.has(x.title))) {
  const body = `**Gebied:** \`${i.areas.join(',')}\`\n\n**Doel**\n${i.goal}\n\n**Klaar als**\n${i.done.map((d) => `- [ ] ${d}`).join('\n')}${i.note ? `\n\n${i.note}` : ''}\n\nOppakken: \`npm run work claim <nummer van dit issue> ${i.areas.join(',')}\``;
  console.log(gh('issue', 'create', '--title', i.title, '--body', body, ...i.areas.flatMap((a) => ['--label', `gebied:${a}`])).trim());
}
