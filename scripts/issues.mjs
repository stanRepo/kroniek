// Zet docs/backlog.json om in GitHub-issues. Titels die al bestaan worden overgeslagen.
import { readFileSync } from 'node:fs';
import { areas, github } from './lib.mjs';

const backlog = JSON.parse(readFileSync(new URL('../docs/backlog.json', import.meta.url), 'utf8'));
const pages = (path) => { const all = []; for (let p = 1; ; p++) { const page = github('GET', `${path}per_page=100&page=${p}`); all.push(...page); if (page.length < 100) return all; } };

const labels = new Set(pages('/labels?').map((l) => l.name));
for (const [name, a] of Object.entries(areas)) if (!labels.has(`gebied:${name}`)) github('POST', '/labels', { name: `gebied:${name}`, description: a.about, color: '33564c' });
const known = new Set(pages('/issues?state=all&').map((i) => i.title));
for (const i of backlog.filter((x) => !known.has(x.title))) {
  const body = `**Gebied:** \`${i.areas.join(',')}\`\n\n**Doel**\n${i.goal}\n\n**Klaar als**\n${i.done.map((d) => `- [ ] ${d}`).join('\n')}${i.note ? `\n\n${i.note}` : ''}\n\nOppakken: \`npm run work claim <nummer van dit issue> ${i.areas.join(',')}\``;
  console.log(github('POST', '/issues', { title: i.title, body, labels: i.areas.map((a) => `gebied:${a}`) }).html_url);
}
