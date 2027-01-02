import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * Opslag: load(code) -> state|null, save(code, state) -> Promise, flush() -> Promise als alles is weggeschreven.
 * Een andere opslag (bijvoorbeeld Postgres) heeft alleen deze drie functies nodig.
 */
export function fileStorage(dir) {
  const queue = new Map();
  const path = (code) => join(dir, `wereld-${code}.json`);
  return {
    async load(code) {
      try { return JSON.parse(await readFile(path(code), 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
    },
    save(code, state) {
      const run = (queue.get(code) ?? Promise.resolve()).catch(() => {}).then(async () => {
        await mkdir(dir, { recursive: true });
        await writeFile(path(code) + '.tmp', JSON.stringify(state));
        await rename(path(code) + '.tmp', path(code));
      });
      queue.set(code, run);
      return run;
    },
    async flush() { await Promise.allSettled(queue.values()); },
  };
}
