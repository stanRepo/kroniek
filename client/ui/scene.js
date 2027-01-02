import { PHASES } from '../shared/rules/world.js';
import { $ } from './dom.js';

// [lucht boven, lucht onder, verste laag, midden, voorgrond, licht]
const SKY = {
  ochtend: ['#5e8f95', '#f3c9a5', '#8aa39a', '#4d7468', '#1d3b33', '#fff0cf'],
  dag: ['#4f93a8', '#cfe3cf', '#85ab9d', '#47776a', '#1c4237', '#fffbe6'],
  schemer: ['#1d4450', '#e5805f', '#5f6f70', '#2b5049', '#10231f', '#ffd9a0'],
  nacht: ['#081a20', '#234a52', '#234047', '#17322f', '#0a1815', '#e6efd8'],
};
const ridge = (y, amp, step, seed) => {
  let d = `M0 300V${y}`;
  for (let x = 0, i = 0; x < 1000; x += step, i++) { const h = y - amp * Math.abs(Math.sin(i * 1.7 + seed)); d += `Q${x + step * 0.3} ${h} ${x + step / 2} ${h + 6}T${x + step} ${y}`; }
  return d + 'V300Z';
};
const pine = (x, y, h, c) => `<path fill="${c}" d="M${x} ${y - h}l${h * 0.16} ${h * 0.4}h-${h * 0.06}l${h * 0.13} ${h * 0.32}h-${h * 0.07}l${h * 0.12} ${h * 0.34}h-${h * 0.56}l${h * 0.12}-${h * 0.34}h-${h * 0.07}l${h * 0.13}-${h * 0.32}h-${h * 0.06}z"/>`;
const house = (x, y, w, h, c, lit) => `<path fill="${c}" d="M${x} ${y}v-${h}l${w / 2}-${w * 0.55}l${w / 2} ${w * 0.55}v${h}z"/>${lit ? `<rect class="gloed" x="${x + w * 0.38}" y="${y - h * 0.75}" width="${w * 0.24}" height="${w * 0.3}" fill="#ffc46b"/>` : ''}`;

const LAND = {
  water: ([, glow, far, mid, near, light]) => `
    <path fill="${far}" d="${ridge(185, 50, 190, 1)}"/><path fill="${mid}" d="${ridge(200, 18, 110, 3)}"/>
    ${[610, 652, 700, 742, 800].map((x, i) => house(x, 202, 30 + (i % 2) * 8, 16 + (i % 3) * 6, near, i === 2)).join('')}
    <rect y="200" width="1000" height="100" fill="${mid}"/><path fill="${glow}" opacity=".35" d="M180 200h150l60 100H110z"/>
    <path stroke="${light}" opacity=".35" stroke-width="2" d="M210 222h90M170 246h130M420 232h80M560 262h150M690 226h60"/>
    <path stroke="${near}" stroke-width="2" fill="none" d="M0 190Q500 236 1000 186"/>
    <path fill="${near}" d="M400 236h170l-16 20H416zM470 236v-52h5v52z"/><circle class="gloed" cx="473" cy="188" r="7" fill="#ffc46b"/>
    <path fill="${near}" d="M440 236v-22q0-9 7-9t7 9v22z"/><path fill="${near}" d="M0 300v-28q120-26 260 28z"/>`,
  bos: ([, , far, mid, near]) => `<path fill="${far}" d="${ridge(190, 45, 210, 2)}"/>
    ${Array.from({ length: 26 }, (_, i) => pine(i * 41, 232 + (i % 3) * 6, 90 + ((i * 37) % 50), mid)).join('')}
    <path fill="${near}" d="M0 300v-60q260-20 480 20t520-24v64z"/>
    ${[30, 110, 205, 800, 880, 965].map((x, i) => pine(x, 292, 190 + ((i * 53) % 60), near)).join('')}`,
  straat: ([, , far, mid, near]) => `<path fill="${far}" d="${ridge(200, 30, 260, 1)}"/>
    ${Array.from({ length: 15 }, (_, i) => house(i * 70 - 10, 250, 62, 40 + ((i * 47) % 60), mid, i % 4 === 1)).join('')}
    <path fill="${mid}" d="M520 250V120l24-84 24 84v130z"/>
    ${Array.from({ length: 11 }, (_, i) => house(i * 98 - 30, 310, 92, 34 + ((i * 31) % 40), near, i % 3 === 0)).join('')}`,
  binnen: ([, , far, mid, near]) => `<path fill="${far}" d="${ridge(210, 20, 180, 1)}"/>${[330, 395, 470, 560, 625].map((x, i) => house(x, 232, 54, 30 + ((i * 29) % 34), mid, i === 3)).join('')}
    <path fill="${near}" fill-rule="evenodd" d="M0 0h1000v300H0zM300 40v190h400V40z"/><path stroke="${near}" stroke-width="9" d="M500 40v190M300 120h400"/>
    <path fill="#0a1815" d="M280 230h440v12H280zM60 300v-66h150v66zM80 234v-18h60v18z"/><path fill="#0a1815" d="M820 300V150h8v150zM800 150l12-34h24l12 34z"/><circle class="gloed" cx="824" cy="156" r="7" fill="#ffc46b"/>`,
  schuilplaats: () => `<rect width="1000" height="300" fill="#0e201d"/><path fill="#21443c" d="M500 60L250 300h500z" class="gloed"/><path stroke="#0a1815" stroke-width="4" d="M500 0v52"/><path fill="#0a1815" d="M470 62l16-16h28l16 16z"/><circle class="gloed" cx="500" cy="66" r="9" fill="#ffe0a0"/>
    <path fill="#0a1815" d="M90 110h190v8H90zM90 180h190v8H90zM90 250h190v8H90zM110 84h22v26h-22zM140 90h18v20h-18zM200 150h30v30h-30zM120 156h40v24h-40zM700 300v-70h160v70zM720 230v-34h60v34z"/><path fill="#0a1815" d="M430 300v-40q0-16 14-16t14 16v40zM560 300v-34q0-14 12-14t12 14v34z"/>`,
};

export function sceneSvg(terrain, time) {
  const c = SKY[time] ?? SKY.schemer, night = time === 'nacht';
  const stars = night ? Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 197) % 1000}" cy="${(i * 61) % 150}" r="${1 + (i % 3) * 0.5}" fill="${c[5]}"/>`).join('') : '';
  return `<svg viewBox="0 0 1000 300" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="lucht" x2="0" y2="1"><stop stop-color="${c[0]}"/><stop offset=".75" stop-color="${c[1]}"/></linearGradient></defs>
    <rect width="1000" height="300" fill="url(#lucht)"/>${stars}<circle cx="255" cy="${time === 'dag' ? 60 : night ? 70 : 140}" r="${night ? 24 : 34}" fill="${c[5]}"/>${(LAND[terrain] ?? LAND.straat)(c)}</svg>`;
}

let drawn = '';
export function renderScene({ day, phase, me }) {
  const { title, terrain, time } = me.place;
  $('sceneTitle').textContent = title;
  $('when').textContent = `Dag ${day}, ${PHASES[phase].toLowerCase()}`;
  const key = terrain + time;
  if (key !== drawn) { drawn = key; $('picture').innerHTML = sceneSvg(terrain, time); } // alleen eigen tekening, geen spelerstekst
}

const FOLDED = 'kroniek-afbeelding-dicht';
/** Klapt de afbeelding in tot een smalle balk. De keuze blijft op dit apparaat bewaard. */
export function startScene() {
  const show = (folded) => { $('scene').classList.toggle('dicht', folded); $('fold').setAttribute('aria-expanded', String(!folded)); };
  let folded = false;
  try { folded = localStorage.getItem(FOLDED) === '1'; } catch { /* opslag kan uitstaan */ }
  show(folded);
  $('fold').onclick = () => {
    folded = !folded;
    show(folded);
    try { localStorage.setItem(FOLDED, folded ? '1' : '0'); } catch { /* dan alleen voor nu */ }
  };
}
