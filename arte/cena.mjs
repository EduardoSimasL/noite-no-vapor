// O fundo do tabuleiro: o barco à noite, visto de cima. Sai daqui um SVG que
// desenhar.mjs transforma em imagem. As posições vêm do mapa do jogo, então
// mudar o mapa e desenhar de novo mantém os dois iguais.
import { CORREDORES, LUGARES, PORTAS, VIZINHOS, ehLugar, medidas } from '../docs/tabuleiro.js';
import * as M from './moveis.mjs';

const { T } = M;
const n1 = (v) => +v.toFixed(1);

/** Sorteio com semente, para o desenho sair sempre igual. */
export function sorte(s) { return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }

export const grad = (id, cores, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x2="${x2}" y2="${y2}">${cores.map((c, i) => `<stop offset="${n1(i / (cores.length - 1))}" stop-color="${c}"/>`).join('')}</linearGradient>`;
export const DEFS = `${grad('madeira', ['#d9995a', '#b3703a', '#8d5228'])}${grad('madeiraE', ['#9a5a30', '#6e3b1d', '#4e2814'])}${grad('metal', ['#f7fafc', '#c3ccd9', '#8d9bb3'], 1, 1)}${grad('latao', ['#fff0b0', '#efbb45', '#a96c14'], 1, 1)}
${grad('cobre', ['#ffc49a', '#d47c48', '#8a4322'])}${grad('ferro', ['#6b7191', '#434766', '#292b46'], 0.4, 1)}${grad('veludo', ['#d63350', '#a81f3c', '#7b1029'])}${grad('caldeira', ['#c9543a', '#8f2f22', '#551813'])}
${grad('parede', ['#fff3d6', '#e7c793', '#c39a63'])}${grad('borda', ['#f0634a', '#c93a28', '#8e1f1c'])}
<radialGradient id="luzQ"><stop offset="0" stop-color="#ffcf73" stop-opacity=".95"/><stop offset=".35" stop-color="#ffb04d" stop-opacity=".45"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>
<radialGradient id="luzF"><stop offset="0" stop-color="#ff9a3c" stop-opacity="1"/><stop offset=".4" stop-color="#ff5a1f" stop-opacity=".5"/><stop offset="1" stop-color="#ff4a10" stop-opacity="0"/></radialGradient>
<radialGradient id="claro"><stop offset="0" stop-color="#000"/><stop offset=".45" stop-color="#000" stop-opacity=".75"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<radialGradient id="fumo"><stop offset="0" stop-color="#cfd6ee" stop-opacity=".5"/><stop offset=".6" stop-color="#aeb8dd" stop-opacity=".22"/><stop offset="1" stop-color="#aeb8dd" stop-opacity="0"/></radialGradient>
<filter id="sombra" x="-40%" y="-40%" width="190%" height="190%"><feDropShadow dx="2.200" dy="3.200" stdDeviation="1.700" flood-color="#0d0720" flood-opacity=".62"/></filter>
<filter id="sombraP" x="-20%" y="-20%" width="150%" height="150%"><feDropShadow dx="3.500" dy="5" stdDeviation="3.200" flood-color="#080418" flood-opacity=".7"/></filter>
<filter id="b2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2"/></filter><filter id="b5" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter><filter id="b12" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="12"/></filter>
<filter id="espuma" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="3" seed="8"/><feDisplacementMap in="SourceGraphic" scale="15" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation=".7"/></filter>`;

// ------------------------------------------------------------------- pisos

/** Tábuas com emendas desencontradas, veio e pregos. */
export function tabuas({ x, y, l, a }, { cores, larga = 11, comp = 90, deitada = true, semente = 1, prego = true }) {
  const r = sorte(semente), W = deitada ? l : a, H = deitada ? a : l;
  let s = '';
  for (let v = 0; v < H; v += larga) {
    for (let u = -r() * comp; u < W;) {
      const c = comp * (0.6 + r() * 0.8), cor = cores[Math.floor(r() * cores.length)];
      const [px, py, pl, pa] = deitada ? [x + u, y + v, c, larga] : [x + v, y + u, larga, c];
      s += `<rect x="${n1(px)}" y="${n1(py)}" width="${n1(pl)}" height="${n1(pa)}" fill="${cor}" stroke="#2c1420" stroke-width=".8" stroke-opacity=".62"/>`;
      // Um fio de luz na beirada e dois veios por tábua.
      const veio = (k, w, o, cor2) => { const d = larga * k; s += `<path d="${deitada ? `M${n1(px + 2)} ${n1(py + d)}q${n1(c / 3)} ${n1((r() - 0.5) * 2.4)} ${n1(c / 2)} 0t${n1(c / 2 - 4)} 0` : `M${n1(px + d)} ${n1(py + 2)}q${n1((r() - 0.5) * 2.4)} ${n1(c / 3)} 0 ${n1(c / 2)}t0 ${n1(c / 2 - 4)}`}" stroke="${cor2}" stroke-width="${w}" fill="none" opacity="${o}"/>`; };
      veio(0.12, 0.7, 0.3, '#ffe9c4'); veio(0.36 + r() * 0.12, 0.6, 0.3, '#3a1a14'); veio(0.66 + r() * 0.12, 0.6, 0.26, '#3a1a14');
      if (prego) s += deitada ? `<circle cx="${n1(px + 2.6)}" cy="${n1(py + larga / 2)}" r=".7" fill="#1b1230" opacity=".6"/>` : `<circle cx="${n1(px + larga / 2)}" cy="${n1(py + 2.6)}" r=".7" fill="#1b1230" opacity=".6"/>`;
      u += c;
    }
  }
  return s;
}
export function ladrilho({ x, y, l, a }, c1, c2, t, junta) {
  const r = sorte(7); let s = `<rect x="${x}" y="${y}" width="${l}" height="${a}" fill="${junta}"/>`;
  for (let i = 0; i * t < l; i++) for (let j = 0; j * t < a; j++) s += `<rect x="${n1(x + i * t + 0.4)}" y="${n1(y + j * t + 0.4)}" width="${n1(t - 0.8)}" height="${n1(t - 0.8)}" rx=".8" fill="${(i + j) % 2 ? c1 : c2}" opacity="${n1(0.86 + r() * 0.14)}"/><path d="M${n1(x + i * t + 1)} ${n1(y + (j + 1) * t - 1)}V${n1(y + j * t + 1)}h${n1(t - 2)}" stroke="#fff" stroke-width=".6" opacity=".25" fill="none"/>`;
  return s;
}
/** Tacos em espinha de peixe. */
export function espinha({ x, y, l, a }, cores, t = 7) {
  const r = sorte(21); let s = `<rect x="${x}" y="${y}" width="${l}" height="${a}" fill="#4a2413"/>`;
  for (let i = -1; i * t * 2.83 < l + 30; i++) for (let j = -2; j * t * 1.415 < a + 30; j++) {
    const px = x + i * t * 2.83, py = y + j * t * 1.415;
    for (const lado of [0, 1]) s += `<rect x="0" y="0" width="${t * 2}" height="${t}" transform="translate(${n1(px + (lado ? t * 1.415 : 0))} ${n1(py + (lado ? t * 1.415 : 0))}) rotate(${lado ? -45 : 45})" fill="${cores[Math.floor(r() * cores.length)]}" stroke="#2c1420" stroke-width=".7" stroke-opacity=".6"/>`;
  }
  return s;
}
export function chapa({ x, y, l, a }) {
  let s = `<rect x="${x}" y="${y}" width="${l}" height="${a}" fill="#5e6079"/>`;
  for (let j = 0, k = 0; j < a; j += 5.5, k++) for (let i = (k % 2) * 4; i < l; i += 8) s += `<path d="M${n1(x + i)} ${n1(y + j)}l${k % 2 ? '3 2.400' : '3-2.400'}" stroke="#8f93b3" stroke-width="1.500" stroke-linecap="round"/>`;
  for (let i = 46; i < l; i += 46) s += `<path d="M${x + i} ${y}v${a}" stroke="${T}" stroke-width="1.300" opacity=".7"/>`;
  for (let j = 44; j < a; j += 44) s += `<path d="M${x} ${y + j}h${l}" stroke="${T}" stroke-width="1.300" opacity=".7"/>`;
  return s;
}
export function carpete({ x, y, l, a }, base, desenho, borda) {
  let s = `<rect x="${x}" y="${y}" width="${l}" height="${a}" fill="${base}"/>`;
  for (let i = 0, k = 0; i < l + 9; i += 9, k++) for (let j = (k % 2) * 8; j < a + 8; j += 16) s += `<path d="M${n1(x + i)} ${n1(y + j - 4.6)}l3.400 4.600-3.400 4.600-3.400-4.600z" fill="${desenho}" opacity=".6"/><circle cx="${n1(x + i)}" cy="${n1(y + j)}" r="1" fill="${borda}" opacity=".8"/>`;
  return `${s}<rect x="${x + 7}" y="${y + 7}" width="${l - 14}" height="${a - 14}" fill="none" stroke="${borda}" stroke-width="1.400" opacity=".7"/>`;
}

const PISOS = {
  comando: (r) => espinha(r, ['#a5642f', '#b57239', '#94562a', '#c08245']),
  mirante: (r, d) => tabuas(r, { cores: ['#cf9a63', '#d8a670', '#c58e57', '#dfb07c'], larga: 8, comp: 60, deitada: !d, semente: 31 }),
  palco: (r) => carpete(r, '#7e1c3a', '#a02c4c', '#e6ad4d'),
  camarotes: (r, d) => tabuas(r, { cores: ['#c9855a', '#bd7a50', '#d59468', '#b67249'], larga: 9, comp: 70, deitada: d, semente: 44, prego: false }),
  farmacia: (r) => ladrilho(r, '#a9d9b8', '#e9f6e6', 11, '#6da383'),
  cozinha: (r) => ladrilho(r, '#d9763f', '#ffe9bd', 11, '#a9713f'),
  porao: (r, d) => tabuas(r, { cores: ['#6f5672', '#7a6080', '#644c69', '#846a86'], larga: 10, comp: 64, deitada: d, semente: 52 }),
  maquinas: (r) => chapa(r),
};

// ------------------------------------------------------------------ cômodos

// [desenho, x, y, giro, escala], com x e y em fração do cômodo. `chao` fica
// colado no piso, sem sombra. `luz` são as fontes de luz: [x, y, raio, tipo].
const SALAS = {
  comando: {
    tv: { moveis: [[M.leme(), 0.7, 0.34, 0, 0.98], [M.mesaMapa(), 0.27, 0.27, -90, 0.72], [M.alavancas(), 0.86, 0.6, 90, 1], [M.bussola(), 0.84, 0.82, 0, 0.9], [M.cadeira('#2f8ea3'), 0.17, 0.88, 200, 1.1]], luz: [[0.34, 0.2, 62], [0.8, 0.5, 60]] },
    pe: { moveis: [[M.leme(), 0.5, 0.46, 0, 0.6], [M.mesaMapa(), 0.17, 0.48, 0, 0.66], [M.bussola(), 0.9, 0.4, 0, 0.78], [M.alavancas(), 0.72, 0.3, 0, 0.8]], luz: [[0.16, 0.4, 46], [0.84, 0.4, 44]] },
  },
  mirante: {
    tv: { chao: [[M.tapete(74, 46, '#2f7f96', '#f6e3b4'), 0.5, 0.46, 0, 1]], moveis: [[M.luneta(), 0.24, 0.2, 10, 1], [M.planta(18), 0.86, 0.13, 20, 1], [M.espreguicadeira(), 0.15, 0.52, 8, 1.05], [M.mesinha(), 0.5, 0.45, 0, 1.15], [M.espreguicadeira('#2b8fa6'), 0.85, 0.5, -8, 1.05], [M.boia(), 0.12, 0.86, 0, 0.85], [M.planta(14), 0.89, 0.87, 0, 1]], luz: [[0.5, 0.42, 78], [0.12, 0.08, 40]] },
    pe: { moveis: [[M.luneta(), 0.84, 0.3, 6, 0.66], [M.espreguicadeira(), 0.17, 0.5, 90, 0.66], [M.mesinha(), 0.5, 0.34, 0, 0.72], [M.planta(14), 0.91, 0.8, 0, 0.72], [M.boia(), 0.1, 0.84, 0, 0.6]], luz: [[0.5, 0.36, 54]] },
  },
  palco: {
    tv: { moveis: [[M.palco(), 0.8, 0.39, 90, 0.96], [M.piano(), 0.83, 0.86, 178, 0.74], [M.mesaBar(), 0.25, 0.25, 10, 0.98], [M.mesaBar(), 0.24, 0.6, 50, 0.98]], luz: [[0.7, 0.38, 84], [0.25, 0.25, 40], [0.24, 0.6, 40]] },
    pe: { moveis: [[M.palco(), 0.5, 0.38, 0, 0.62], [M.piano(), 0.13, 0.74, 90, 0.52], [M.mesaBar(), 0.87, 0.72, 0, 0.6]], luz: [[0.5, 0.3, 62], [0.87, 0.72, 28]] },
  },
  camarotes: {
    tv: { chao: [[M.tapete(48, 66, '#5d459e', '#ffd97a'), 0.5, 0.47, 0, 1]], moveis: [[M.cama(), 0.18, 0.29, 0, 1.08], [M.cama('#d1622e', '#ffb27a'), 0.82, 0.29, 0, 1.08], [M.abajur(), 0.5, 0.18, 0, 1.05], [M.bau(), 0.16, 0.57, 90, 1], [M.bau('#2f6f63'), 0.86, 0.58, 86, 0.9], [M.cadeira('#5d459e'), 0.13, 0.87, 130, 1.05]], luz: [[0.5, 0.18, 90]] },
    pe: { chao: [[M.tapete(56, 34, '#5d459e', '#ffd97a'), 0.52, 0.58, 0, 0.8]], moveis: [[M.cama(), 0.17, 0.4, -90, 0.68], [M.cama('#d1622e', '#ffb27a'), 0.8, 0.32, 90, 0.66], [M.abajur(), 0.48, 0.28, 0, 0.72], [M.bau(), 0.1, 0.84, 0, 0.62]], luz: [[0.48, 0.23, 58]] },
  },
  farmacia: {
    tv: { moveis: [[M.estante(112, 0), 0.5, 0.17, 0, 1], [M.balcao(), 0.58, 0.37, 0, 1.05], [M.estante(62, 3), 0.08, 0.46, 90, 1], [M.maca(), 0.83, 0.65, 0, 1], [M.cadeira('#3fae6a'), 0.2, 0.72, 20, 1.05], [M.planta(14), 0.12, 0.9, 0, 1]], luz: [[0.56, 0.3, 84], [0.1, 0.8, 40]] },
    pe: { moveis: [[M.estante(92, 0), 0.5, 0.24, 0, 0.94], [M.balcao(), 0.2, 0.58, 0, 0.66], [M.maca(), 0.83, 0.62, 90, 0.68], [M.planta(12), 0.08, 0.87, 0, 0.7]], luz: [[0.45, 0.35, 58]] },
  },
  cozinha: {
    tv: { moveis: [[M.fogao(), 0.79, 0.16, 0, 1.02], [M.pia(), 0.17, 0.12, 0, 1.05], [M.mesaCozinha(), 0.46, 0.45, 0, 1.18], [M.saco('#f3e6c4'), 0.11, 0.75, 10, 1], [M.saco('#e5cc92'), 0.2, 0.86, -20, 0.95], [M.barril(10), 0.9, 0.86, 0, 1.05], [M.barril(9), 0.89, 0.7, 0, 1]], luz: [[0.79, 0.16, 58, 'fogo'], [0.4, 0.4, 82]] },
    pe: { moveis: [[M.fogao(), 0.83, 0.36, 0, 0.68], [M.mesaCozinha(), 0.27, 0.42, 0, 0.72], [M.pia(), 0.56, 0.3, 0, 0.6], [M.barril(9), 0.92, 0.84, 0, 0.66], [M.saco('#f3e6c4'), 0.09, 0.82, 0, 0.62]], luz: [[0.83, 0.34, 36, 'fogo'], [0.34, 0.4, 56]] },
  },
  porao: {
    tv: { moveis: [[M.caixote(30), 0.17, 0.14, 0, 1], [M.caixote(22, 'url(#madeiraE)'), 0.14, 0.32, 12, 1], [M.caixote(26), 0.84, 0.13, -5, 1], [M.barril(12), 0.88, 0.32, 0, 1], [M.barril(11), 0.71, 0.29, 0, 1], [M.rede(), 0.5, 0.5, 0, 1.28], [M.saco(), 0.15, 0.7, 8, 1.1], [M.saco('#d9bd82'), 0.14, 0.86, -30, 1], [M.corda(), 0.86, 0.72, 0, 1], [M.barril(10), 0.88, 0.89, 0, 0.95]], luz: [[0.5, 0.4, 76]] },
    pe: { moveis: [[M.caixote(26), 0.1, 0.24, 0, 0.72], [M.caixote(22, 'url(#madeiraE)'), 0.25, 0.2, 9, 0.62], [M.rede(), 0.58, 0.32, 0, 0.66], [M.barril(12), 0.92, 0.22, 0, 0.72], [M.barril(11), 0.91, 0.52, 0, 0.68], [M.saco(), 0.09, 0.62, 0, 0.68], [M.corda(), 0.89, 0.83, 0, 0.6], [M.saco('#d9bd82'), 0.12, 0.86, -20, 0.6]], luz: [[0.5, 0.42, 56]] },
  },
  maquinas: {
    tv: { moveis: [[M.caldeira(), 0.34, 0.36, 90, 1], [M.fornalha(), 0.76, 0.2, 0, 1.05], [M.carvao(), 0.76, 0.37, 0, 0.95], [M.engrenagem(17, 12), 0.27, 0.66, 0, 1], [M.engrenagem(11, 9, 'url(#cobre)'), 0.52, 0.6, 12, 1], [M.alavancas(), 0.82, 0.9, 0, 0.95], [M.barril(9), 0.16, 0.89, 0, 0.95]], luz: [[0.76, 0.2, 76, 'fogo'], [0.4, 0.7, 60]] },
    pe: { moveis: [[M.caldeira(), 0.31, 0.44, 0, 0.72], [M.fornalha(), 0.09, 0.42, -90, 0.68], [M.engrenagem(15, 12), 0.75, 0.4, 0, 0.78], [M.engrenagem(10, 9, 'url(#cobre)'), 0.88, 0.56, 12, 0.78], [M.carvao(), 0.1, 0.82, 0, 0.56], [M.alavancas(), 0.92, 0.22, 0, 0.7]], luz: [[0.09, 0.44, 48, 'fogo'], [0.72, 0.4, 48]] },
  },
};

export const por = ([svg, x, y, g = 0, e = 1], r) => `<g transform="translate(${n1(r.x + r.l * (0.5 + (x - 0.5) * 0.94))} ${n1(r.y + r.a * (0.5 + (y - 0.5) * 0.95))}) rotate(${g}) scale(${e})">${svg}</g>`;

function comodo(id, r, tv) {
  const s = SALAS[id][tv ? 'tv' : 'pe'], e = tv ? 1 : 0.62;
  // A luz vem de cima e da esquerda: essas duas paredes fazem sombra no piso.
  return `<g clip-path="url(#c-${id})">${PISOS[id](r, tv)}
    ${(s.chao ?? []).map((m) => por(m, r)).join('')}
    <path d="M${r.x} ${r.y + r.a}V${r.y}H${r.x + r.l}" fill="none" stroke="#0a0520" stroke-width="${26 * e}" opacity=".6" filter="url(#b5)"/><rect x="${r.x}" y="${r.y}" width="${r.l}" height="${r.a}" fill="none" stroke="#0a0520" stroke-width="${10 * e}" opacity=".45" filter="url(#b2)"/>
    ${s.moveis.map((m) => `<g filter="url(#sombra)">${por(m, r)}</g>`).join('')}</g>`;
}

// ------------------------------------------------------------------- barco

const CASCO = {
  pe: 'M6 176C6 90 84 27 200 5C316 27 394 90 394 176V398Q394 434 352 436H48Q6 434 6 398z',
  tv: 'M616 20C730 20 806 168 846 300C806 432 730 580 616 580H96Q40 578 38 522V78Q40 22 96 20z',
};

export function vao(r, q) {
  const deLado = q.x < r.x || q.x > r.x + r.l, cx = r.x + r.l / 2, cy = r.y + r.a / 2;
  return { deLado, x: deLado ? (q.x < r.x ? r.x : r.x + r.l) : cx, y: deLado ? cy : (q.y < r.y ? r.y : r.y + r.a), s: deLado ? Math.sign(q.x - cx) : Math.sign(q.y - cy) };
}

export function cena(tv) {
  const m = medidas(tv), { L, A } = m, casco = CASCO[tv ? 'tv' : 'pe'], [bx, by] = m.sobra, r = sorte(tv ? 5 : 9);
  const W = L + bx * 2, H = A + by * 2, e = tv ? 1 : 0.62;
  const salas = LUGARES.map((l) => [l.id, m.comodo(l.id)]);
  const nos = Object.keys(VIZINHOS).filter((n) => !ehLugar(n)).map((n) => m.ponto(n));
  const p = (n) => m.ponto(n);
  const trilho = CORREDORES.map(([a, b]) => `M${n1(p(a).x)} ${n1(p(a).y)}L${n1(p(b).x)} ${n1(p(b).y)}`).join('');
  const ate = PORTAS.map(([l, n]) => { const d = vao(m.comodo(l), p(n)), q = p(n); return `M${n1(d.x)} ${n1(d.y)}L${n1(q.x)} ${n1(q.y)}`; }).join('');

  // --- água
  let ondas = '';
  for (let i = 0; i < (tv ? 210 : 130); i++) { const x = -bx + r() * W, y = -by + r() * H, c = 8 + r() * 26; ondas += `<path d="M${n1(x)} ${n1(y)}q${n1(c / 4)}-${n1(1.5 + r() * 2.5)} ${n1(c / 2)} 0t${n1(c / 2)} 0" stroke="${r() < 0.35 ? '#8fd0f2' : '#3c86b8'}" stroke-width="${n1(0.8 + r() * 1.3)}" opacity="${n1(0.25 + r() * 0.5)}" fill="none" stroke-linecap="round"/>`; }
  const agua = `<rect x="${-bx}" y="${-by}" width="${W}" height="${H}" fill="#14507d"/><rect x="${-bx}" y="${-by}" width="${W}" height="${H}" filter="url(#agua)" opacity=".9"/>${ondas}`;
  // A espuma contorna o casco e engrossa atrás das pás.
  const esteira = tv ? '<path d="M6 176Q-30 190-80 178M4 236Q-40 250-80 240M4 300H-80M4 364Q-40 350-80 360M6 424Q-30 410-80 422" stroke="#e6f7ff" stroke-width="13" fill="none" opacity=".5"/>'
    : '<path d="M112 458Q106 480 114 500M150 460Q146 484 152 500M200 460V500M250 460Q254 484 248 500M288 458Q294 480 286 500" stroke="#e6f7ff" stroke-width="10" fill="none" opacity=".5"/>';
  const espuma = `<g filter="url(#espuma)"><path d="${casco}" fill="none" stroke="#bfe9ff" stroke-width="${tv ? 30 : 20}" opacity=".32"/><path d="${casco}" fill="none" stroke="#f2fbff" stroke-width="${tv ? 19 : 14}" opacity=".6"/>${esteira}</g>`;

  // --- roda de pás
  const rod = tv ? { x: 2, y: 176, l: 34, a: 248 } : { x: 104, y: 434, l: 192, a: 26 };
  let pas = '';
  const passo = tv ? 15.5 : 12;
  for (let u = passo / 2; u < (tv ? rod.a : rod.l); u += passo) pas += tv ? `<rect x="${rod.x + 1}" y="${n1(rod.y + u - 4)}" width="${rod.l - 2}" height="8" rx="1.500" fill="url(#pa)" stroke="${T}" stroke-width="1.300"/>` : `<rect x="${n1(rod.x + u - 3.2)}" y="${rod.y + 1}" width="6.400" height="${rod.a - 2}" rx="1.200" fill="url(#pa)" stroke="${T}" stroke-width="1.100"/>`;
  const aros = tv ? [186, 262, 338, 414].map((y) => `<rect x="0" y="${y - 3}" width="38" height="6" rx="2" fill="url(#latao)" stroke="${T}" stroke-width="1.300"/>`).join('') : [112, 171, 229, 288].map((x) => `<rect x="${x - 2.4}" y="434" width="4.800" height="28" rx="2" fill="url(#latao)" stroke="${T}" stroke-width="1.100"/>`).join('');
  const roda = `<g filter="url(#sombraP)"><rect x="${rod.x}" y="${rod.y}" width="${rod.l}" height="${rod.a}" rx="4" fill="#2a1420" stroke="${T}" stroke-width="2"/>${pas}${aros}</g>`;

  // --- convés e caminho
  const conves = tabuas({ x: 0, y: 0, l: L, a: A }, { cores: ['#b5814f', '#be8a57', '#ab7646', '#c69562', '#a26d3f'], larga: tv ? 11 : 7.5, comp: tv ? 120 : 84, deitada: tv, semente: 3 });
  const faixa = (d, w) => `<path d="${d}" fill="none" stroke="#1b0d1c" stroke-width="${w + 4.6}" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/><path d="${d}" fill="none" stroke="#e8b456" stroke-width="${w + 2.4}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#8f2338" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#b83a4c" stroke-width="${w * 0.62}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#f2c76a" stroke-width="${n1(w * 0.2)}" stroke-linecap="round" stroke-dasharray="0 ${n1(w * 0.62)}"/>`;
  const caminho = faixa(ate + trilho, tv ? 17 : 11.5);
  const medalha = nos.map((q) => { const R = tv ? 14.5 : 10.5; return `<g transform="translate(${n1(q.x)} ${n1(q.y)})" filter="url(#sombra)"><circle r="${R}" fill="url(#latao)" stroke="${T}" stroke-width="1.700"/><circle r="${n1(R * 0.76)}" fill="#33204a" stroke="${T}" stroke-width="1"/><path d="M0-${n1(R * 0.68)}L${n1(R * 0.17)}-${n1(R * 0.17)} ${n1(R * 0.68)} 0 ${n1(R * 0.17)} ${n1(R * 0.17)} 0 ${n1(R * 0.68)}-${n1(R * 0.17)} ${n1(R * 0.17)}-${n1(R * 0.68)} 0-${n1(R * 0.17)}-${n1(R * 0.17)}z" fill="#f6cf74"/><circle r="${n1(R * 0.17)}" fill="#fff6d8"/></g>`; }).join('');

  // --- o que fica no convés
  const solta = (svg, x, y, g = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${g}) scale(${s})" filter="url(#sombra)">${svg}</g>`;
  const tralha = tv ? [
    solta(M.bote(), 108, 110, 0, 0.88), solta(M.bote(), 108, 490, 0, 0.88), solta(M.corda(), 140, 166, 0, 0.8), solta(M.caixote(20), 140, 434, 6, 0.95),
    solta(M.banco(), 285, 32, 0, 0.86), solta(M.banco(), 495, 32, 0, 0.86), solta(M.banco(), 355, 568, 180, 0.86), solta(M.banco(), 495, 568, 180, 0.86),
    solta(M.cabrestante(), 716, 160, 10, 1), solta(M.ancora(), 720, 446, 34, 0.95), solta(M.corda(), 758, 176, 0, 0.72), solta(M.cabeco(), 640, 36, 14, 0.9), solta(M.cabeco(), 640, 564, -14, 0.9),
    solta(M.barril(9), 754, 418, 0, 1), solta(M.cabeco(), 62, 62, 90, 0.9), solta(M.cabeco(), 62, 540, 90, 0.9),
  ].join('') : [
    solta(M.cabrestante(), 107, 78, 10, 0.55), solta(M.ancora(), 296, 78, 24, 0.55), solta(M.corda(), 88, 92, 0, 0.5), solta(M.barril(9), 314, 90, 0, 0.62),
    solta(M.cabeco(), 62, 420, 0, 0.6), solta(M.cabeco(), 338, 420, 0, 0.6), solta(M.caixote(18), 88, 398, 5, 0.7), solta(M.corda(), 318, 400, 0, 0.62), solta(M.barril(9), 86, 418, 0, 0.6), solta(M.cabeco(), 170, 26, -20, 0.5), solta(M.cabeco(), 230, 26, 20, 0.5),
  ].join('');
  const pedestal = tv ? [820, 300, 19] : [200, 21.5, 11.8];
  const vazio = `<g transform="translate(${pedestal[0]} ${pedestal[1]})" filter="url(#sombra)"><circle r="${pedestal[2]}" fill="url(#latao)" stroke="${T}" stroke-width="1.800"/><circle r="${n1(pedestal[2] * 0.78)}" fill="#171030" stroke="${T}" stroke-width="1"/></g>`;

  // --- paredes, portas e janelas
  const esp = tv ? 8 : 5.4;
  const paredes = salas.map(([, q]) => `<g filter="url(#sombraP)"><rect x="${q.x}" y="${q.y}" width="${q.l}" height="${q.a}" rx="1.500" fill="none" stroke="${T}" stroke-width="${esp + 3}"/></g><rect x="${q.x}" y="${q.y}" width="${q.l}" height="${q.a}" rx="1" fill="none" stroke="#dfbb85" stroke-width="${esp}"/><rect x="${n1(q.x - esp * 0.24)}" y="${n1(q.y - esp * 0.24)}" width="${q.l}" height="${q.a}" rx="1" fill="none" stroke="#fff1d2" stroke-width="${n1(esp * 0.4)}"/><rect x="${n1(q.x + esp * 0.32)}" y="${n1(q.y + esp * 0.32)}" width="${q.l}" height="${q.a}" rx="1" fill="none" stroke="#a87a48" stroke-width=".9" opacity=".8"/>`).join('');
  const portas = PORTAS.map(([l, n]) => {
    const d = vao(m.comodo(l), p(n)), v = tv ? 30 : 21, f = esp + 3.4, folha = v * 0.82;
    // Desenhada como porta de cima e girada para a parede certa. Abre para fora.
    const giro = d.deLado ? (d.s < 0 ? -90 : 90) : (d.s < 0 ? 0 : 180);
    return `<g transform="translate(${n1(d.x)} ${n1(d.y)}) rotate(${giro})"><rect x="${-v / 2}" y="${-f / 2}" width="${v}" height="${f}" fill="#7a2034" stroke="${T}" stroke-width="1.300"/><path d="M${-v / 2 + 3} 0H${v / 2 - 3}" stroke="#f2c76a" stroke-width="${n1(esp * 0.2)}" stroke-dasharray="3 2.200"/>
      <g filter="url(#sombra)"><rect x="${n1(-v / 2 - 1.4)}" y="${n1(-folha - f / 2 + 2)}" width="${n1(esp * 0.55)}" height="${n1(folha)}" rx="1" fill="url(#madeiraE)" stroke="${T}" stroke-width="1.100"/><circle cx="${n1(-v / 2 - 1.4 + esp * 0.55)}" cy="${n1(-folha - f / 2 + 6)}" r="1.200" fill="#ffd97a"/></g>
      <rect x="${n1(-v / 2 - 3)}" y="${n1(-f / 2 - 0.8)}" width="4" height="${n1(f + 1.6)}" rx="1" fill="url(#latao)" stroke="${T}" stroke-width="1"/><rect x="${n1(v / 2 - 1)}" y="${n1(-f / 2 - 0.8)}" width="4" height="${n1(f + 1.6)}" rx="1" fill="url(#latao)" stroke="${T}" stroke-width="1"/></g>`;
  }).join('');
  // Janelas nas paredes que dão para o convés de fora, fugindo das portas.
  const janelas = [];
  for (const [id, q] of salas) {
    const d = vao(q, p(PORTAS.find(([l]) => l === id)[1])), j = tv ? 24 : 15;
    const lado = (x, y, vert, s) => { if (Math.hypot(x - d.x, y - d.y) > j * 1.35) janelas.push({ x, y, vert, s, j }); };
    if (tv) {
      if (q.y < 200 && q.y < 100) for (const f of [0.2, 0.8]) lado(q.x + q.l * f, q.y, false, -1);
      if (q.y > 300) for (const f of [0.2, 0.8]) lado(q.x + q.l * f, q.y + q.a, false, 1);
      if (id === 'comando') for (const f of [0.17, 0.83]) lado(q.x + q.l, q.y + q.a * f, true, 1);
      if (id === 'maquinas') { for (const f of [0.3, 0.7]) { lado(q.x + q.l * f, q.y, false, -1); lado(q.x + q.l * f, q.y + q.a, false, 1); } }
    } else {
      if (id === 'comando') for (const f of [0.18, 0.82]) lado(q.x + q.l * f, q.y, false, -1);
      else if (id === 'maquinas') { lado(q.x, q.y + q.a / 2, true, -1); lado(q.x + q.l, q.y + q.a / 2, true, 1); } else for (const f of [0.24, 0.76]) lado(q.x < 200 ? q.x : q.x + q.l, q.y + q.a * f, true, q.x < 200 ? -1 : 1);
    }
  }
  const vidro = janelas.map(({ x, y, vert, j }) => `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${vert ? 90 : 0})"><rect x="${-j / 2}" y="${-esp / 2 - 0.4}" width="${j}" height="${esp + 0.8}" rx="1" fill="#ffd978" stroke="${T}" stroke-width="1.200"/><path d="M0 ${-esp / 2}v${esp}" stroke="${T}" stroke-width="1"/><path d="M${-j / 2 + 2} ${-esp / 4}H${j / 2 - 2}" stroke="#fffbe0" stroke-width="1.100"/></g>`).join('');
  const facho = (cor, o) => janelas.map(({ x, y, vert, s, j }) => { const c = tv ? 34 : 20, a = j / 2, b = j * 0.95; return `<path d="${vert ? `M${n1(x)} ${n1(y - a)}V${n1(y + a)}L${n1(x + s * c)} ${n1(y + b)}V${n1(y - b)}z` : `M${n1(x - a)} ${n1(y)}H${n1(x + a)}L${n1(x + b)} ${n1(y + s * c)}H${n1(x - b)}z`}" fill="${cor}" opacity="${o}"/>`; }).join('');

  // --- amurada
  const amurada = `<path d="${casco}" fill="none" stroke="#08041a" stroke-width="${tv ? 26 : 18}" opacity=".55" filter="url(#b5)" clip-path="url(#casco)"/><path d="${casco}" fill="none" stroke="${T}" stroke-width="${tv ? 14 : 10.5}" stroke-linejoin="round"/><path d="${casco}" fill="none" stroke="url(#borda)" stroke-width="${tv ? 10.4 : 7.4}" stroke-linejoin="round"/><path d="${casco}" fill="none" stroke="#ffd9b0" stroke-width="${tv ? 1.8 : 1.3}" stroke-linejoin="round" opacity=".8"/><path d="${casco}" fill="none" stroke="${T}" stroke-width="${tv ? 7 : 5}" stroke-linecap="round" stroke-dasharray="0 ${tv ? 24 : 17}"/><path d="${casco}" fill="none" stroke="#ffd97a" stroke-width="${tv ? 4.400 : 3.100}" stroke-linecap="round" stroke-dasharray="0 ${tv ? 24 : 17}"/>`;

  // --- noite: escurece o que está fora, menos onde chega luz
  const lamp = tv ? [[191, 172], [191, 428], [425, 300], [288, 300], [562, 300], [664, 168], [664, 432], [355, 45], [495, 45], [355, 555], [495, 555], [60, 200], [745, 205], [745, 395], [100, 60], [100, 545], [14, 225], [14, 300], [14, 375]] : [[200, 66 + 38], [200, 232], [200, 155], [200, 309], [200, 360], [25, 194], [375, 194], [25, 271], [375, 271], [120, 104], [280, 104], [90, 366], [310, 366], [25, 340], [375, 340], [135, 450], [200, 450], [265, 450]];
  const raio = tv ? 82 : 52;
  const escuro = `<mask id="noite" maskUnits="userSpaceOnUse" x="${-bx}" y="${-by}" width="${W}" height="${H}"><rect x="${-bx}" y="${-by}" width="${W}" height="${H}" fill="#fff"/>
    <g filter="url(#b2)">${salas.map(([, q]) => `<rect x="${q.x}" y="${q.y}" width="${q.l}" height="${q.a}" fill="#000" opacity=".93"/>`).join('')}</g>${lamp.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${raio}" fill="url(#claro)" opacity=".85"/>`).join('')}<g filter="url(#b5)">${facho('#000', 0.7)}</g></mask>`;
  const luzes = salas.map(([id, q]) => `<g clip-path="url(#c-${id})">${SALAS[id][tv ? 'tv' : 'pe'].luz.map(([x, y, R, t]) => `<circle cx="${n1(q.x + q.l * x)}" cy="${n1(q.y + q.a * y)}" r="${R}" fill="url(#${t ? 'luzF' : 'luzQ'})" opacity="${t ? 0.36 : 0.4}"/>`).join('')}</g>`).join('')
    + lamp.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${n1(raio * 0.72)}" fill="url(#luzQ)" opacity=".34"/>`).join('') + `<g filter="url(#b5)">${facho('#ffbe5c', 0.3)}</g>`;

  // --- fumaça das chaminés
  const cham = tv ? [[82, 160, 0.84], [82, 440, 0.84]] : [];
  const fumo = cham.map(([x, y]) => [[0, 0, 24], [-20, -14, 30], [-46, -22, 38], [-80, -34, 46]].map(([dx, dy, R]) => `<circle cx="${x + dx}" cy="${y + dy}" r="${R}" fill="url(#fumo)" opacity=".8"/>`).join('')).join('');

  const fim = '#141938';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-bx} ${-by} ${W} ${H}" width="${W}" height="${H}" style="display:block"><defs>${DEFS}${grad('pa', tv ? ['#ffcf73', '#d98a2c', '#8c4a18'] : ['#ffcf73', '#b8651f'], tv ? 0 : 1, tv ? 1 : 0)}
    <filter id="agua" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${tv ? '.010 .026' : '.022 .014'}" numOctaves="4" seed="4" result="t"/><feSpecularLighting in="t" surfaceScale="${tv ? 9 : 7}" specularConstant="1" specularExponent="17" lighting-color="#7cc4ee"><feDistantLight azimuth="230" elevation="34"/></feSpecularLighting></filter>
    <filter id="grao" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  1.500 0 0 0 -.4"/></filter>
    <clipPath id="casco"><path d="${casco}"/></clipPath>${salas.map(([id, q]) => `<clipPath id="c-${id}"><rect x="${q.x}" y="${q.y}" width="${q.l}" height="${q.a}"/></clipPath>`).join('')}${escuro}
    <linearGradient id="somX"><stop offset="0" stop-color="${fim}"/><stop offset="${n1(bx / W * 1000) / 1000}" stop-color="${fim}" stop-opacity=".1"/><stop offset=".5" stop-color="${fim}" stop-opacity="0"/><stop offset="${1 - n1(bx / W * 1000) / 1000}" stop-color="${fim}" stop-opacity=".1"/><stop offset="1" stop-color="${fim}"/></linearGradient>
    <linearGradient id="somY" x2="0" y2="1"><stop offset="0" stop-color="${fim}"/><stop offset="${n1(by / H * 1000) / 1000}" stop-color="${fim}" stop-opacity=".1"/><stop offset=".5" stop-color="${fim}" stop-opacity="0"/><stop offset="${1 - n1(by / H * 1000) / 1000}" stop-color="${fim}" stop-opacity=".1"/><stop offset="1" stop-color="${fim}"/></linearGradient></defs>
    ${agua}<path d="${casco}" transform="translate(${tv ? '10 15' : '6 10'})" fill="#030a1f" opacity=".75" filter="url(#b12)"/>${espuma}${roda}
    <g clip-path="url(#casco)">${conves}${caminho}${tralha}</g>${vazio}
    ${salas.map(([id, q]) => comodo(id, q, tv)).join('')}${paredes}${portas}${vidro}${amurada}${medalha}
    ${cham.map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})" filter="url(#sombraP)">${M.chamine()}</g>`).join('')}
    <g mask="url(#noite)" style="mix-blend-mode:multiply"><rect x="${-bx}" y="${-by}" width="${W}" height="${H}" fill="#6b7ac8"/></g>
    <g style="mix-blend-mode:screen">${luzes}</g>${fumo}
    <rect x="${-bx}" y="${-by}" width="${W}" height="${H}" filter="url(#grao)" opacity=".16" style="mix-blend-mode:soft-light"/>
    <rect x="${-bx}" y="${-by}" width="${W}" height="${H}" fill="url(#somX)"/><rect x="${-bx}" y="${-by}" width="${W}" height="${H}" fill="url(#somY)"/></svg>`;
}
