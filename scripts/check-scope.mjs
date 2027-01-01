// Controleert dat een issue-branch alleen bestanden wijzigt in de gebieden die hij claimde.
import { areaOf, git, outOfScope } from './lib.mjs';

const ref = process.env.SCOPE_REF || 'HEAD';
const branch = process.env.SCOPE_BRANCH || git(['branch', '--show-current']);
if (!/^issue\/\d+$/.test(branch)) { console.log(`${branch || ref}: geen issue-branch, scope niet gecontroleerd.`); process.exit(0); }
const { claimed, files, bad } = outOfScope(ref);
if (!claimed.length) { console.error('Geen claim gevonden. Begin met: npm run work claim <nr> <gebied>'); process.exit(1); }
if (bad.length) {
  console.error(`Buiten het geclaimde gebied (${claimed.join(', ')}):`);
  for (const f of bad) console.error(`  ${f}  -> gebied ${areaOf(f)}`);
  console.error('Claim het gebied erbij met: npm run work extend <gebied>');
  process.exit(1);
}
console.log(`Scope in orde: ${files.length} bestand(en) binnen ${claimed.join(', ')}.`);
