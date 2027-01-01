import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

export const areas = JSON.parse(readFileSync(new URL('../areas.json', import.meta.url), 'utf8'));
export const BASE = 'origin/main';

export function git(args, opts = {}) {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts }).trim();
}
export const attempt = (fn) => { try { return fn(); } catch { return null; } };

/** Gebied van een bestand: het langste pad in areas.json wint. */
export function areaOf(file) {
  let best = null, len = -1;
  for (const [name, a] of Object.entries(areas)) for (const p of a.paths) if (file.startsWith(p) && p.length > len) { best = name; len = p.length; }
  return best;
}

/** Gebieden die een branch heeft geclaimd, uit de regels "Gebied:" in de commits. */
export function claimedAreas(ref, base = BASE) {
  const out = git(['log', '--format=%(trailers:key=Gebied,valueonly)', `${base}..${ref}`]);
  return [...new Set(out.split(/[\n,]/).map((s) => s.trim()).filter((s) => areas[s]))];
}

export function outOfScope(ref, base = BASE) {
  const claimed = claimedAreas(ref, base);
  const files = git(['diff', '--name-only', '--no-renames', '-z', `${base}...${ref}`]).split('\0').filter(Boolean);
  return { claimed, files, bad: files.filter((f) => !claimed.includes(areaOf(f))) };
}

/** "eigenaar/repo" uit de remote, of null als die niet op GitHub staat. */
export const repoSlug = () => git(['remote', 'get-url', 'origin']).match(/github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?\/?$/)?.[1] ?? null;

/** GitHub via REST. Cloudsessies van AI-clients mogen vaak geen GraphQL, en `gh pr` en `gh issue` gebruiken dat wel. */
export function github(method, path, body) {
  const args = ['api', '-X', method, `repos/${repoSlug()}${path}`, ...(body ? ['--input', '-'] : [])];
  const out = execFileSync('gh', args, { encoding: 'utf8', input: body ? JSON.stringify(body) : '', stdio: ['pipe', 'pipe', 'pipe'] });
  return out ? JSON.parse(out) : null;
}
