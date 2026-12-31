// O segundo cenário: a estação numa noite de temporal, vista de cima. O trem
// está parado entre duas plataformas, e a ponte da frente caiu no rio.
import { DEFS, carpete, chapa, espinha, grad, ladrilho, por, sorte, tabuas, vao } from './cena.mjs';
import { CORREDORES, LUGARES, NO_TREM, PORTAS, VIZINHOS, ehLugar, medidas } from './mapa-estacao.mjs';
import * as B from './moveis.mjs';
import * as E from './moveis-estacao.mjs';

const { T } = B;
const n1 = (v) => +v.toFixed(1);
const noTrem = new Set(NO_TREM);

const MAIS = `${grad('cilindro', ['#1d2036', '#565d80', '#7f88ad', '#454b6c', '#191b2e'])}${grad('aro', ['#a96c14', '#ffe39a', '#efbb45', '#7d4c0c'])}${grad('verde', ['#3f9a7c', '#24705a', '#134636'])}${grad('tijolo', ['#d1714d', '#b5533a', '#8c3827'])}${grad('pedra', ['#c3cbdb', '#99a3ba', '#6d7793'])}
<radialGradient id="poca"><stop offset="0" stop-color="#3f6d9c"/><stop offset=".7" stop-color="#2a4a78"/><stop offset="1" stop-color="#1b3058" stop-opacity=".75"/></radialGradient>
<radialGradient id="luzV"><stop offset="0" stop-color="#ff5a3c" stop-opacity=".95"/><stop offset=".4" stop-color="#ff3a20" stop-opacity=".4"/><stop offset="1" stop-color="#ff2a10" stop-opacity="0"/></radialGradient>`;

// ------------------------------------------------------------------- pisos

/** Lajes desencontradas, com quina clara: plataformas e torre. */
function lajes({ x, y, l, a }, cores, w, h, semente = 5, junta = '#4d4a58') {
  const r = sorte(semente); let s = `<rect x="${x}" y="${y}" width="${l}" height="${a}" fill="${junta}"/>`;
  for (let j = 0; j * h < a; j++) for (let u = -(j % 2) * w * 0.5; u < l; u += w) {
    const px = x + Math.max(0, u), pl = Math.min(x + l, x + u + w) - px - 0.9, pa = Math.min(h, a - j * h) - 0.9;
    if (pl <= 1 || pa <= 1) continue;
    s += `<rect x="${n1(px + 0.4)}" y="${n1(y + j * h + 0.4)}" width="${n1(pl)}" height="${n1(pa)}" rx="1" fill="${cores[Math.floor(r() * cores.length)]}"/><path d="M${n1(px + 1.4)} ${n1(y + j * h + 1.3)}h${n1(pl - 2)}" stroke="#fff" stroke-width=".7" opacity=".28"/>`;
    if (r() < 0.12) s += `<path d="M${n1(px + pl * r())} ${n1(y + j * h + 1)}l${n1(r() * 5 - 2)} ${n1(pa * 0.4)} ${n1(r() * 6 - 3)} ${n1(pa * 0.4)}" stroke="#4d4a58" stroke-width=".7" fill="none" opacity=".7"/>`;
  }
  return s;
}
/** Paralelepípedos da rua, molhados. */
function paralelos({ x, y, l, a }, w, h, emPe, semente = 6) {
  const r = sorte(semente), W = emPe ? a : l, H = emPe ? l : a; let s = `<rect x="${x}" y="${y}" width="${l}" height="${a}" fill="#2b2a3d"/>`;
  for (let j = 0; j * h < H; j++) for (let u = -(j % 2) * w * 0.5; u < W; u += w) {
    const c = ['#5d6076', '#686b82', '#535669', '#737790', '#61586e'][Math.floor(r() * 5)], [px, py, pl, pa] = emPe ? [x + j * h, y + u, h - 1.1, w - 1.1] : [x + u, y + j * h, w - 1.1, h - 1.1];
    s += `<rect x="${n1(px)}" y="${n1(py)}" width="${n1(pl)}" height="${n1(pa)}" rx="1.500" fill="${c}"/>`;
    if (r() < 0.4) s += `<path d="M${n1(px + 1.4)} ${n1(py + 1.4)}h${n1(pl * 0.55)}" stroke="#c3d2f0" stroke-width=".8" opacity="${n1(0.2 + r() * 0.35)}" stroke-linecap="round"/>`;
  }
  return s;
}
/** Calçada de pedrinhas com ondas escuras. */
function ondas({ x, y, l, a }, emPe, passo, id) {
  const W = emPe ? a : l, H = emPe ? l : a; let s = '';
  for (let v = passo * 0.5; v < H + passo; v += passo) { let d = `M${-passo * 2} ${n1(v)}`; for (let u = -passo * 2; u < W + passo * 2; u += passo * 2) d += `q${n1(passo / 2)}-${n1(passo * 0.6)} ${n1(passo)} 0t${n1(passo)} 0`; s += `<path d="${d}" fill="none" stroke="#3c3a4c" stroke-width="${n1(passo * 0.36)}"/>`; }
  return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${l}" height="${a}"/></clipPath><g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${l}" height="${a}" fill="#d8cdb8"/><g transform="${emPe ? `translate(${x + l} ${y}) rotate(90)` : `translate(${x} ${y})`}">${s}</g><rect x="${x}" y="${y}" width="${l}" height="${a}" filter="url(#pedrinha)" opacity=".5"/></g>`;
}
/** Ladrilho hidráulico: uma flor por peça. */
function hidraulico({ x, y, l, a }, t) {
  let s = `<rect x="${x}" y="${y}" width="${l}" height="${a}" fill="#f0e2c4"/>`;
  for (let i = 0; i * t < l; i++) for (let j = 0; j * t < a; j++) {
    const px = x + i * t, py = y + j * t, c = t / 2;
    s += `<g transform="translate(${n1(px + c)} ${n1(py + c)})"><rect x="${n1(-c + 0.4)}" y="${n1(-c + 0.4)}" width="${n1(t - 0.8)}" height="${n1(t - 0.8)}" fill="${(i + j) % 2 ? '#f3e7cd' : '#e7d7b4'}"/><path d="M0-${n1(c * 0.7)}Q${n1(c * 0.55)} 0 0 ${n1(c * 0.7)}Q-${n1(c * 0.55)} 0 0-${n1(c * 0.7)}zM-${n1(c * 0.7)} 0Q0-${n1(c * 0.55)} ${n1(c * 0.7)} 0Q0 ${n1(c * 0.55)}-${n1(c * 0.7)} 0z" fill="${(i + j) % 2 ? '#c4553d' : '#2b6f8f'}" opacity=".85"/><circle r="${n1(c * 0.17)}" fill="#ffd97a"/></g>`;
  }
  for (let i = 0; i * t <= l; i++) for (let j = 0; j * t <= a; j++) s += `<circle cx="${n1(x + i * t)}" cy="${n1(y + j * t)}" r="${n1(t * 0.13)}" fill="#2f4f66"/>`;
  return s;
}

const PISOS = {
  relogio: (r, tv) => lajes(r, ['#8d86a3', '#9a93b0', '#827b98', '#a59ebb'], tv ? 21 : 15, tv ? 14 : 10, 8, '#4a4360'),
  locomotiva: (r) => chapa(r),
  restaurante: (r) => carpete(r, '#17525a', '#257680', '#e6bd62'),
  leitos: (r, tv) => tabuas(r, { cores: ['#c27a4c', '#b56e42', '#cf8a5a', '#a9643a'], larga: tv ? 9 : 7, comp: 74, deitada: tv, semente: 44, prego: false }),
  espera: (r, tv) => ladrilho(r, '#3a3350', '#efe3cc', tv ? 15 : 10, '#8a7d8c'),
  bilheteria: (r, tv) => hidraulico(r, tv ? 15 : 10),
  correio: (r, tv) => espinha(r, ['#c18a4d', '#b57c40', '#cd9a5e', '#a87036'], tv ? 7 : 5),
  deposito: (r, tv) => tabuas(r, { cores: ['#77694f', '#837458', '#6a5d45', '#8f8063'], larga: tv ? 10 : 7, comp: 60, deitada: !tv, semente: 52 }),
};

const passadeira = (l, a) => `${B.tapete(l, a, '#7e1c3a', '#f0c25c')}`;
const SALAS = {
  relogio: {
    tv: { chao: [[E.mostrador(38), 0.47, 0.31, 0, 1]], moveis: [[B.engrenagem(13, 11), 0.86, 0.13, 0, 1], [B.engrenagem(8, 8, 'url(#cobre)'), 0.9, 0.29, 14, 1], [E.caracol(17), 0.82, 0.88, 0, 1], [E.pendulo(), 0.13, 0.78, 0, 0.84], [B.engrenagem(8, 8, 'url(#cobre)'), 0.1, 0.09, 6, 1]], luz: [[0.47, 0.3, 66], [0.6, 0.8, 40]] },
    pe: { chao: [[E.mostrador(38), 0.5, 0.42, 0, 0.55]], moveis: [[B.engrenagem(13, 11), 0.17, 0.4, 0, 0.72], [B.engrenagem(8, 8, 'url(#cobre)'), 0.07, 0.72, 14, 0.7], [E.caracol(17), 0.86, 0.42, 0, 0.72]], luz: [[0.5, 0.42, 48]] },
  },
  locomotiva: {
    tv: { moveis: [[E.tender(34, 116), 0.12, 0.5, 0, 1], [E.cilindro(), 0.68, 0.42, 0, 1.04], [B.fornalha(), 0.32, 0.4, 90, 0.86], [E.painel(), 0.32, 0.83, 90, 0.62], [B.alavancas(), 0.32, 0.12, 0, 0.92], [B.cadeira('#b5482f'), 0.94, 0.9, 200, 0.9]], luz: [[0.3, 0.42, 70, 'fogo'], [0.68, 0.4, 62]] },
    pe: { moveis: [[E.tender(34, 116), 0.5, 0.9, 90, 0.62], [E.cilindro(), 0.6, 0.36, -90, 0.52], [B.fornalha(), 0.24, 0.44, 0, 0.66], [B.alavancas(), 0.88, 0.34, 0, 0.62], [E.painel(), 0.22, 0.14, 90, 0.42]], luz: [[0.24, 0.44, 42, 'fogo'], [0.6, 0.3, 36]] },
  },
  restaurante: {
    tv: { moveis: [[E.bar(92), 0.08, 0.45, 90, 1], [E.mesaJantar(), 0.33, 0.32, 0, 0.98], [E.mesaJantar('#ffd24a'), 0.6, 0.32, 0, 0.98], [E.mesaJantar('#b79cf2'), 0.87, 0.32, 0, 0.98], [E.carrinhoDoces(), 0.9, 0.82, 0, 1], [B.planta(11), 0.07, 0.9, 0, 1]], luz: [[0.33, 0.3, 42], [0.6, 0.3, 42], [0.87, 0.3, 42], [0.08, 0.4, 44]] },
    pe: { moveis: [[E.bar(92), 0.4, 0.11, 0, 0.62], [E.mesaJantar(), 0.17, 0.55, 90, 0.62], [E.mesaJantar('#ffd24a'), 0.66, 0.52, 90, 0.62], [E.carrinhoDoces(), 0.12, 0.88, 0, 0.62], [B.planta(11), 0.92, 0.12, 0, 0.62]], luz: [[0.2, 0.5, 32], [0.66, 0.5, 32], [0.4, 0.1, 30]] },
  },
  leitos: {
    tv: { chao: [[passadeira(158, 34), 0.5, 0.76, 0, 1]], moveis: [[B.cama(), 0.14, 0.3, 0, 1.06], [B.abajur(), 0.31, 0.15, 0, 0.94], [B.cama('#d1622e', '#ffb27a'), 0.48, 0.3, 0, 1.06], [B.abajur(), 0.65, 0.15, 0, 0.94], [B.cama('#5d459e', '#b79cf2'), 0.83, 0.3, 0, 1.06], [E.mala('#c9364f', 24, 16), 0.31, 0.4, 84, 1], [E.mala('#2f8f7a', 24, 16), 0.655, 0.41, 96, 1], [B.cadeira('#d1622e'), 0.95, 0.88, 220, 0.9]], luz: [[0.31, 0.15, 58], [0.65, 0.15, 58]] },
    pe: { chao: [[passadeira(100, 34), 0.62, 0.78, 0, 0.6]], moveis: [[B.cama(), 0.2, 0.23, -90, 0.62], [B.cama('#d1622e', '#ffb27a'), 0.2, 0.62, -90, 0.62], [B.cama('#5d459e', '#b79cf2'), 0.78, 0.23, 90, 0.62], [B.abajur(), 0.5, 0.17, 0, 0.66], [E.mala('#c9364f', 24, 16), 0.1, 0.9, 0, 0.6]], luz: [[0.5, 0.2, 48]] },
  },
  espera: {
    tv: { chao: [[B.tapete(112, 78, '#8f2f4a', '#ffd97a'), 0.44, 0.45, 0, 1]], moveis: [[E.bancoDuplo(82), 0.44, 0.27, 0, 1], [E.bancoDuplo(82), 0.44, 0.62, 0, 1], [E.estufa(), 0.88, 0.16, 0, 1.05], [E.banca(), 0.88, 0.5, 90, 0.95], [B.planta(15), 0.09, 0.12, 0, 1], [B.planta(15), 0.09, 0.9, 20, 1], [E.mala('#2f6f8f'), 0.13, 0.46, 80, 1], [E.mala('#e0a13c', 20, 15), 0.71, 0.45, 12, 1], [E.guardaChuva('#7d5cc6', '#f3e9ff', 14), 0.88, 0.85, 12, 1]], luz: [[0.44, 0.42, 88], [0.88, 0.16, 42, 'fogo']] },
    pe: { chao: [[B.tapete(100, 56, '#8f2f4a', '#ffd97a'), 0.47, 0.45, 0, 0.66]], moveis: [[E.bancoDuplo(82), 0.47, 0.4, 0, 0.64], [E.estufa(), 0.9, 0.24, 0, 0.66], [E.banca(), 0.9, 0.7, 90, 0.56], [B.planta(15), 0.08, 0.85, 0, 0.62], [E.mala('#2f6f8f'), 0.2, 0.83, 10, 0.62]], luz: [[0.47, 0.35, 54], [0.9, 0.24, 26, 'fogo']] },
  },
  bilheteria: {
    tv: { moveis: [[E.escaninhos(104), 0.6, 0.16, 0, 1], [E.guiche(126), 0.46, 0.42, 0, 1.02], [E.cofre(), 0.13, 0.13, 0, 1], [B.cadeira('#2f8ea3'), 0.31, 0.27, 180, 1], [B.cadeira('#2f8ea3'), 0.62, 0.27, 180, 1], [E.cordao(3, 30), 0.32, 0.61, 0, 1], [E.cordao(3, 30), 0.32, 0.8, 0, 1], [E.mapaLinhas(), 0.86, 0.68, 90, 0.96], [B.planta(13), 0.9, 0.91, 0, 1]], luz: [[0.24, 0.36, 60], [0.7, 0.36, 60], [0.5, 0.8, 50]] },
    pe: { moveis: [[E.escaninhos(76), 0.62, 0.27, 0, 0.72], [E.guiche(126), 0.4, 0.56, 0, 0.6], [E.cofre(), 0.12, 0.24, 0, 0.62], [E.mapaLinhas(), 0.88, 0.8, 0, 0.5], [E.cordao(3, 30), 0.3, 0.84, 0, 0.6]], luz: [[0.4, 0.42, 56]] },
  },
  correio: {
    tv: { moveis: [[E.escaninhos(118, true), 0.56, 0.15, 0, 1.02], [E.balcaoCorreio(104), 0.46, 0.39, 0, 1.04], [E.telegrafo(), 0.85, 0.63, 90, 1], [E.malote(), 0.11, 0.6, 10, 1.05], [E.malote(), 0.13, 0.76, -16, 1], [E.pacote(26, 20), 0.12, 0.92, 4, 1], [E.pacote(18, 15, '#d8a566'), 0.27, 0.92, -9, 1], [E.cartas(), 0.47, 0.62, 0, 1], [E.pacote(30, 22, '#b87a42'), 0.12, 0.16, 90, 0.95], [E.pacote(20, 16, '#e0b070'), 0.89, 0.91, 8, 1]], luz: [[0.46, 0.34, 86], [0.85, 0.62, 40]] },
    pe: { moveis: [[E.escaninhos(76, true), 0.6, 0.27, 0, 0.76], [E.balcaoCorreio(104), 0.5, 0.55, 0, 0.6], [E.malote(), 0.09, 0.28, 0, 0.66], [E.pacote(26, 20), 0.1, 0.84, 4, 0.6], [E.pacote(18, 15, '#d8a566'), 0.23, 0.88, -9, 0.6], [E.telegrafo(), 0.89, 0.82, 0, 0.5]], luz: [[0.5, 0.4, 56]] },
  },
  deposito: {
    tv: { moveis: [[E.pilhaMalas(), 0.24, 0.14, 0, 1], [B.caixote(28), 0.8, 0.12, 4, 1], [B.caixote(20, 'url(#madeiraE)'), 0.84, 0.28, -8, 1], [E.carrinhoMalas(false), 0.3, 0.4, 90, 0.86], [E.gaiola(), 0.3, 0.38, 0, 0.9], [B.barril(11), 0.16, 0.9, 0, 1], [B.saco(), 0.84, 0.91, 12, 0.95], [B.corda(), 0.13, 0.7, 0, 0.8]], luz: [[0.45, 0.4, 74]] },
    pe: { moveis: [[E.pilhaMalas(), 0.13, 0.36, 0, 0.66], [B.caixote(28), 0.89, 0.27, 4, 0.66], [B.caixote(20, 'url(#madeiraE)'), 0.74, 0.2, -8, 0.62], [E.gaiola(), 0.33, 0.3, 0, 0.66], [B.barril(11), 0.92, 0.76, 0, 0.66], [B.saco(), 0.1, 0.84, 12, 0.6], [B.corda(), 0.76, 0.6, 0, 0.5]], luz: [[0.45, 0.4, 54]] },
  },
};

function comodo(id, r, tv) {
  const s = SALAS[id][tv ? 'tv' : 'pe'], e = tv ? 1 : 0.62;
  return `<g clip-path="url(#c-${id})">${PISOS[id](r, tv)}
    ${(s.chao ?? []).map((m) => por(m, r)).join('')}
    <path d="M${r.x} ${r.y + r.a}V${r.y}H${r.x + r.l}" fill="none" stroke="#0a0520" stroke-width="${26 * e}" opacity=".6" filter="url(#b5)"/><rect x="${r.x}" y="${r.y}" width="${r.l}" height="${r.a}" fill="none" stroke="#0a0520" stroke-width="${10 * e}" opacity=".45" filter="url(#b2)"/>
    ${s.moveis.map((m) => `<g filter="url(#sombra)">${por(m, r)}</g>`).join('')}</g>`;
}

// ----------------------------------------------------------------- terreno

/** Trilho, plataformas, calçada e rua nas duas formas. */
const TERRENO = {
  tv: {
    trilho: { em: 125, vai: false, de: -70, ate: 806, brita: 44, bitola: 27, dorme: 38 },
    vala: { x: 104, y: 46, l: 652, a: 158 },
    plataformas: [{ x: 104, y: 6, l: 652, a: 40 }, { x: 104, y: 204, l: 652, a: 312 }, { x: -6, y: 200, l: 112, a: 150 }, { x: 754, y: 200, l: 110, a: 150 }],
    faixas: ['M112 40H748', 'M112 210H748'],
    calcada: { x: -70, y: 520, l: 1000, a: 54 }, rua: { x: -70, y: 574, l: 1000, a: 90 }, meioFio: 'M-70 574H930',
    passagens: [{ x: 114, y: 48, l: 32, a: 154 }, { x: 714, y: 48, l: 32, a: 154 }],
    rio: 'M796-60C806-10 792 44 812 96C826 140 868 158 934 176V-60z',
    margem: 'M796-60C806-10 792 44 812 96C826 140 868 158 934 176',
  },
  pe: {
    trilho: { em: 91, vai: true, de: 24, ate: 510, brita: 32, bitola: 19, dorme: 27 },
    vala: { x: 36, y: 100, l: 110, a: 294 },
    plataformas: [{ x: 5, y: 100, l: 31, a: 294 }, { x: 146, y: 100, l: 216, a: 294 }, { x: 122, y: 38, l: 124, a: 72 }, { x: 114, y: 384, l: 140, a: 74 }],
    faixas: ['M31 106V388', 'M151 106V388'],
    calcada: { x: 364, y: -34, l: 32, a: 544 }, rua: { x: 396, y: -34, l: 48, a: 544 }, meioFio: 'M396-34V510',
    passagens: [{ x: 38, y: 104, l: 108, a: 20 }, { x: 38, y: 370, l: 108, a: 20 }],
    rio: 'M-44 44C0 34 44 34 84 24C130 12 180 10 214-34H-44z',
    margem: 'M-44 44C0 34 44 34 84 24C130 12 180 10 214-34',
  },
};

function linhaDoTrem(t, sorteio) {
  const { em, vai, de, ate, brita, bitola, dorme } = t, dir = (u, v) => (vai ? `${n1(em + v)} ${n1(u)}` : `${n1(u)} ${n1(em + v)}`);
  const caixa = (u, v, lu, lv, resto) => (vai ? `<rect x="${n1(em + v)}" y="${n1(u)}" width="${n1(lv)}" height="${n1(lu)}" ${resto}/>` : `<rect x="${n1(u)}" y="${n1(em + v)}" width="${n1(lu)}" height="${n1(lv)}" ${resto}/>`);
  let pedras = '', dormentes = '';
  for (let i = 0; i < (ate - de) * brita / 26; i++) { const u = de + sorteio() * (ate - de), v = (sorteio() * 2 - 1) * brita * 0.98, k = 0.9 + sorteio() * 1.7; pedras += `<circle cx="${vai ? n1(em + v) : n1(u)}" cy="${vai ? n1(u) : n1(em + v)}" r="${n1(k)}" fill="${['#8a8798', '#6d6a7e', '#a09cae', '#585569'][Math.floor(sorteio() * 4)]}"/>`; }
  const passo = vai ? 11 : 15, larga = vai ? 5.4 : 7.4;
  for (let u = de + 4; u < ate - larga; u += passo) dormentes += caixa(u, -dorme, larga, dorme * 2, `rx="1" fill="#5f3d2a" stroke="${T}" stroke-width="1"`) + `<path d="M${dir(u + larga * 0.3, -dorme + 2)}L${dir(u + larga * 0.3, dorme - 2)}" stroke="#8d6142" stroke-width=".8" opacity=".8"/>`;
  const trilhos = [-bitola, bitola].map((v) => `<path d="M${dir(de, v)}L${dir(ate, v)}" stroke="${T}" stroke-width="${vai ? 5 : 6.6}"/><path d="M${dir(de, v)}L${dir(ate, v)}" stroke="#8790ad" stroke-width="${vai ? 2.8 : 3.8}"/><path d="M${dir(de, v - 0.7)}L${dir(ate, v - 0.7)}" stroke="#eaf0fb" stroke-width="1.100"/>`).join('');
  return `<path d="M${dir(de, -brita)}L${dir(ate, -brita)}L${dir(ate, brita)}L${dir(de, brita)}z" fill="#4c495c" filter="url(#rasgo)"/>${pedras}${dormentes}${trilhos}`;
}

export function cena(tv) {
  const m = medidas(tv), { L, A } = m, [bx, by] = m.sobra, r = sorte(tv ? 15 : 19), t = TERRENO[tv ? 'tv' : 'pe'];
  const W = L + bx * 2, H = A + by * 2, tudo = `x="${-bx}" y="${-by}" width="${W}" height="${H}"`;
  const salas = LUGARES.map((l) => [l.id, m.comodo(l.id)]);
  const p = (n) => m.ponto(n), nos = Object.keys(VIZINHOS).filter((n) => !ehLugar(n)).map(p);
  const trilha = CORREDORES.map(([a, b]) => `M${n1(p(a).x)} ${n1(p(a).y)}L${n1(p(b).x)} ${n1(p(b).y)}`).join('');
  const ate = PORTAS.map(([l, n]) => { const d = vao(m.comodo(l), p(n)), q = p(n); return `M${n1(d.x)} ${n1(d.y)}L${n1(q.x)} ${n1(q.y)}`; }).join('');
  const solta = (svg, x, y, g = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${g}) scale(${s})" filter="url(#sombra)">${svg}</g>`;
  const ret = (q, resto) => `<rect x="${q.x}" y="${q.y}" width="${q.l}" height="${q.a}" ${resto}/>`;

  // --- chão: grama molhada, com tufos
  let tufos = '';
  for (let i = 0; i < (tv ? 420 : 260); i++) { const x = -bx + r() * W, y = -by + r() * H, k = 2 + r() * 3; tufos += `<path d="M${n1(x)} ${n1(y)}l${n1(-k * 0.5)}-${n1(k)}M${n1(x)} ${n1(y)}l${n1(k * 0.2)}-${n1(k * 1.3)}M${n1(x)} ${n1(y)}l${n1(k * 0.8)}-${n1(k * 0.8)}" stroke="${['#5f9a4c', '#3f7a44', '#7bb35c'][Math.floor(r() * 3)]}" stroke-width="1" stroke-linecap="round" opacity=".7"/>`; }
  const grama = `<rect ${tudo} fill="#2f6340"/><rect ${tudo} filter="url(#mato)" opacity=".75"/>${tufos}`;

  // --- rio cheio e a ponte caída
  const rio = `<path d="${t.margem}" fill="none" stroke="#6b4b35" stroke-width="${tv ? 26 : 17}" filter="url(#rasgo)"/><clipPath id="rio"><path d="${t.rio}"/></clipPath><path d="${t.rio}" fill="#1c4f74"/><g clip-path="url(#rio)"><rect ${tudo} filter="url(#agua)" opacity=".95"/>${Array.from({ length: tv ? 46 : 30 }, () => { const x = (tv ? 790 : -44) + r() * (tv ? 150 : 260), y = (tv ? -60 : -34) + r() * (tv ? 240 : 80), c = 9 + r() * 18; return `<path d="M${n1(x)} ${n1(y)}q${n1(c / 4)}-3 ${n1(c / 2)} 0t${n1(c / 2)} 0" stroke="#a8dcf5" stroke-width="1.300" fill="none" opacity="${n1(0.3 + r() * 0.5)}" stroke-linecap="round"/>`; }).join('')}</g><path d="${t.margem}" fill="none" stroke="#eefaff" stroke-width="${tv ? 7 : 5}" opacity=".6" filter="url(#espuma)"/>`;
  const viga = (x, y, l, g, cor = 'url(#madeira)') => `<g transform="translate(${x} ${y}) rotate(${g})" filter="url(#sombra)"><rect x="${-l / 2}" y="-3.600" width="${l}" height="7.200" rx="1.200" fill="${cor}" stroke="${T}" stroke-width="1.400"/><path d="M${-l / 2 + 2}-1H${l / 2 - 2}" stroke="#ffd9a5" stroke-width=".9" opacity=".6"/></g>`;
  const solto = (x, y, g, k = 1) => `<g transform="translate(${x} ${y}) rotate(${g}) scale(${k})"><path d="M0 0Q18-2 30 6T48 18" fill="none" stroke="${T}" stroke-width="6"/><path d="M0 0Q18-2 30 6T48 18" fill="none" stroke="#97a1bd" stroke-width="3.400"/></g>`;
  const ponte = tv ? `${[[826, 98], [826, 152], [878, 104], [878, 156]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#eefaff" opacity=".45" filter="url(#espuma)"/>${solta(B.barril(6), x, y)}`).join('')}${viga(832, 112, 52, 14)}${viga(846, 140, 46, -24, 'url(#madeiraE)')}${viga(862, 92, 40, 62)}${viga(882, 132, 44, 8)}${viga(842, 60, 34, 38, 'url(#madeiraE)')}${viga(900, 60, 30, -20)}${solto(800, 98, 6)}${solto(800, 152, -30)}`
    : `${[[72, 16], [112, 12]].map(([x, y]) => solta(B.barril(4.5), x, y)).join('')}${viga(78, 14, 30, 70)}${viga(100, 8, 28, 24, 'url(#madeiraE)')}${viga(60, 4, 26, -30)}${viga(126, 0, 22, 60)}${solto(72, 30, -96, 0.6)}${solto(110, 30, -70, 0.6)}`;

  // --- plataformas, calçada e rua
  const cinza = ['#a59fae', '#b1abb9', '#9892a2', '#bab4c1'];
  const plat = t.plataformas.map((q, i) => `<g filter="url(#sombraP)">${ret(q, `rx="4" fill="#5b5668" stroke="${T}" stroke-width="${tv ? 5 : 3.6}"`)}</g>`).join('') + t.plataformas.map((q, i) => `<clipPath id="pl${i}">${ret(q, 'rx="3"')}</clipPath><g clip-path="url(#pl${i})">${lajes(q, cinza, tv ? 26 : 17, tv ? 17 : 11, 31 + i, '#5f5a6c')}</g>`).join('')
    + t.faixas.map((d) => `<path d="${d}" stroke="#4a4557" stroke-width="${tv ? 8 : 5.4}"/><path d="${d}" stroke="#f0c04a" stroke-width="${tv ? 5 : 3.2}" stroke-dasharray="${tv ? '16 3' : '10 2'}"/>`).join('');
  const calcada = `${ondas(t.calcada, !tv, tv ? 11 : 7.4, 'calc')}${paralelos(t.rua, tv ? 15 : 10, tv ? 9 : 6.4, !tv)}<path d="${t.meioFio}" stroke="${T}" stroke-width="${tv ? 7 : 5}"/><path d="${t.meioFio}" stroke="#b9bfd0" stroke-width="${tv ? 4 : 2.8}"/>`;
  const vala = `<g>${ret(t.vala, 'fill="#3a374a"')}</g>`;
  const passagens = t.passagens.map((q, i) => `<clipPath id="ps${i}">${ret(q, 'rx="1.500"')}</clipPath><g filter="url(#sombra)">${ret(q, `rx="1.500" fill="#6e3b1d" stroke="${T}" stroke-width="1.600"`)}</g><g clip-path="url(#ps${i})">${tabuas({ x: q.x + 1, y: q.y + 1, l: q.l - 2, a: q.a - 2 }, { cores: ['#b07a48', '#a06b3c', '#bd8853'], larga: tv ? 8 : 6, comp: 400, deitada: !tv, semente: 12 })}</g>`).join('');

  // --- caminho de azulejo
  const faixa = (d, w) => `<path d="${d}" fill="none" stroke="#1b0d1c" stroke-width="${w + 4.6}" stroke-linecap="round" stroke-linejoin="round" opacity=".5"/><path d="${d}" fill="none" stroke="#f3e3bb" stroke-width="${w + 2.4}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#17466b" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#2a719c" stroke-width="${n1(w * 0.62)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#ffd97a" stroke-width="${n1(w * 0.24)}" stroke-linecap="butt" stroke-dasharray="${n1(w * 0.24)} ${n1(w * 0.42)}"/>`;
  const caminho = faixa(ate + trilha, tv ? 17 : 11.5);
  const medalha = nos.map((q) => { const R = tv ? 14.5 : 10.5; return `<g transform="translate(${n1(q.x)} ${n1(q.y)})" filter="url(#sombra)"><circle r="${R}" fill="url(#latao)" stroke="${T}" stroke-width="1.700"/><circle r="${n1(R * 0.77)}" fill="#1d2f4d" stroke="${T}" stroke-width="1"/><g stroke="#f6cf74" stroke-width="${n1(R * 0.12)}">${B.volta(4, (g) => `<path d="M0-${n1(R * 0.66)}V${n1(R * 0.66)}" transform="rotate(${g / 2})"/>`)}</g><circle r="${n1(R * 0.62)}" fill="none" stroke="#f6cf74" stroke-width="${n1(R * 0.13)}"/><circle r="${n1(R * 0.24)}" fill="#fff6d8" stroke="${T}" stroke-width=".9"/></g>`; }).join('');

  // --- poças e o que fica lá fora
  const poca = (x, y, rx, ry, g = 0) => `<g transform="translate(${x} ${y}) rotate(${g})"><path d="M${-rx} 0C${-rx} ${n1(-ry * 0.9)} ${n1(-rx * 0.3)} ${n1(-ry * 1.1)} ${n1(rx * 0.2)} ${n1(-ry * 0.85)}S${rx} ${n1(-ry * 0.5)} ${rx} ${n1(ry * 0.1)} ${n1(rx * 0.4)} ${ry} ${n1(-rx * 0.1)} ${n1(ry * 0.9)} ${-rx} ${n1(ry * 0.8)} ${-rx} 0z" fill="url(#poca)" stroke="#0f1f3f" stroke-width="1" stroke-opacity=".5"/><path d="M${n1(-rx * 0.55)} ${n1(-ry * 0.3)}q${n1(rx * 0.35)}-${n1(ry * 0.35)} ${n1(rx * 0.8)}-${n1(ry * 0.1)}" stroke="#cfe6ff" stroke-width="1.300" fill="none" opacity=".7" stroke-linecap="round"/><ellipse cx="${n1(rx * 0.25)}" cy="${n1(ry * 0.15)}" rx="${n1(rx * 0.3)}" ry="${n1(ry * 0.36)}" fill="none" stroke="#bcd8f7" stroke-width=".9" opacity=".7"/><ellipse cx="${n1(rx * 0.25)}" cy="${n1(ry * 0.15)}" rx="${n1(rx * 0.14)}" ry="${n1(ry * 0.16)}" fill="none" stroke="#e8f4ff" stroke-width=".8" opacity=".8"/></g>`;
  const arvore = (x, y, R, s, c = 0) => `<g transform="translate(${x} ${y})" filter="url(#sombraP)">${E.arvore(R, s, c)}</g>`;
  const pocas = tv ? [poca(330, 598, 44, 11, -4), poca(600, 612, 58, 12, 3), poca(790, 590, 26, 9), poca(150, 604, 30, 9), poca(676, 226, 18, 7), poca(292, 226, 16, 6), poca(60, 420, 24, 12, 10), poca(480, 24, 16, 6)] : [poca(420, 120, 9, 26), poca(416, 330, 11, 34), poca(284, 420, 18, 8), poca(163, 215, 6, 11), poca(410, 460, 8, 18), poca(262, 52, 13, 6)];
  const fora = tv ? [
    arvore(-26, 26, 34, 3), arvore(40, -24, 30, 5, 1), arvore(300, -46, 26, 8, 2), arvore(420, -52, 30, 4), arvore(560, -48, 26, 9, 1), arvore(690, -46, 28, 2), arvore(200, -50, 28, 6),
    solta(E.caixaDagua(30), 42, 44), solta(B.caixote(18), 84, 74, 12, 0.8), solta(E.sinal(), -8, 178, 90, 0.9),
    arvore(-30, 392, 36, 7), arvore(26, 470, 34, 11, 1), arvore(-34, 486, 26, 5, 2), solta(E.arbusto(11, '#ff9fb4'), 84, 382), solta(E.arbusto(9), 72, 500), solta(E.arbusto(10, '#ffd24a'), 34, 396), solta(E.arbusto(9, '#fff3d6'), 88, 470),
    solta(E.fonte(33), 812, 432), arvore(894, 374, 30, 6), arvore(900, 490, 30, 13, 1), solta(E.arbusto(10, '#ff9fb4'), 766, 384), solta(E.arbusto(10, '#ffd24a'), 764, 488), solta(E.arbusto(9), 858, 384), solta(E.arbusto(9, '#fff3d6'), 860, 488),
    solta(E.barreira(64), 784, 125, 90, 1), solta(E.sinal('#ffb43c'), 772, 186, 0, 0.8),
    solta(E.carrinhoMalas(), 176, 268, 4, 0.84), solta(B.banco(), 364, 280, 180, 0.9), solta(B.banco(), 482, 280, 180, 0.9), solta(E.guardaChuva('#d8402c', '#fff3d6', 17), 690, 268, 10), solta(E.mala('#e0a13c', 22, 15), 668, 280, -12, 0.9), solta(E.relogioPoste(), 332, 226, 0, 0.92), solta(E.poste(), 514, 224, 0, 0.9), solta(E.sino(), 700, 222, 0, 0.8),
    solta(B.banco(), 332, 20, 0, 0.8), solta(E.poste(), 514, 14, 0, 0.8), solta(E.guardaChuva('#2b8fa6', '#e6f7ff', 13), 676, 20, 20),
    solta(E.calhambeque(), 232, 618, 0, 1), solta(E.calhambeque('#b5482f', '#4a3a5e'), 716, 616, 180, 0.94), solta(E.guardaChuva('#ffd24a', '#7a2034', 17), 470, 592, 15), solta(E.guardaChuva('#3fae6a', '#fff3d6', 15), 372, 570, 40), solta(E.poste(), 514, 566, 0, 0.9), solta(E.poste(), 150, 566, 0, 0.9), solta(E.poste(), 800, 548, 0, 0.9), solta(E.poste(), 40, 548, 0, 0.9), solta(E.arbusto(9), 640, 528, 0, 0.8),
  ].join('') : [
    arvore(10, 66, 20, 3), arvore(-22, 86, 18, 5, 1), solta(E.barreira(50), 91, 48, 0, 0.8), solta(E.sinal('#ffb43c'), 50, 88, 0, 0.55),
    arvore(268, 14, 20, 7), arvore(330, -8, 20, 2, 1), solta(E.fonte(26), 312, 62, 0, 0.8), solta(E.arbusto(9, '#ff9fb4'), 264, 84, 0, 0.7), solta(E.arbusto(9, '#ffd24a'), 352, 30, 0, 0.7), arvore(352, 86, 12, 9, 2),
    solta(E.caixaDagua(27), 24, 432, 0, 0.8), arvore(-18, 474, 20, 6), solta(E.arbusto(8), 52, 470, 0, 0.7), solta(E.sinal(), 58, 404, 0, 0.55),
    arvore(290, 454, 20, 11), arvore(336, 418, 18, 4, 1), arvore(344, 474, 16, 8, 2), solta(E.arbusto(9, '#ffd24a'), 268, 416, 0, 0.7), solta(E.arbusto(8, '#fff3d6'), 312, 400, 0, 0.6),
    solta(E.guardaChuva('#d8402c', '#fff3d6', 17), 206, 212, 10, 0.55), solta(E.carrinhoMalas(), 164, 290, 92, 0.48), solta(B.banco(), 210, 288, 90, 0.52), solta(E.relogioPoste(), 163, 346, 90, 0.52), solta(E.poste(), 163, 212, 0, 0.6), solta(E.poste(), 206, 340, 0, 0.6),
    solta(E.calhambeque(), 420, 218, 90, 0.62), solta(E.calhambeque('#b5482f', '#4a3a5e'), 418, 410, -90, 0.6), solta(E.guardaChuva('#ffd24a', '#7a2034', 17), 404, 296, 15, 0.6), solta(E.guardaChuva('#3fae6a', '#fff3d6', 15), 390, 150, 40, 0.55), solta(E.poste(), 390, 74, 0, 0.6), solta(E.poste(), 390, 420, 0, 0.6),
  ].join('');

  // --- paredes
  const esp = tv ? 8 : 5.4;
  const caixa = (q, resto, d = 0, rx = 1) => `<rect x="${n1(q.x + d)}" y="${n1(q.y + d)}" width="${q.l}" height="${q.a}" rx="${rx}" fill="none" ${resto}/>`;
  const JEITO = {
    trem: { rx: tv ? 9 : 6, cor: '#24705a', luz: '#7fd6b4', fio: '#f0c25c', traco: '' },
    predio: { rx: 1.5, cor: '#b5533a', luz: '#f3b595', fio: '#6d2a1f', traco: `stroke-dasharray="${tv ? '8 1.300' : '5.400 1'}"` },
    relogio: { rx: 2, cor: '#8f9ab5', luz: '#e6ecf8', fio: '#4b5470', traco: `stroke-dasharray="${tv ? '12 1.500' : '8 1.100'}"` },
    deposito: { rx: 1.5, cor: '#8d5a34', luz: '#dca873', fio: '#45240f', traco: `stroke-dasharray="${tv ? '5 1' : '3.600 .8'}"` },
  };
  const jeito = (id) => JEITO[noTrem.has(id) ? 'trem' : JEITO[id] ? id : 'predio'];
  const paredes = salas.map(([id, q]) => {
    const j = jeito(id);
    return `<g filter="url(#sombraP)">${caixa(q, `stroke="${T}" stroke-width="${esp + 3}"`, 0, j.rx)}</g>${j.traco ? caixa(q, `stroke="${j.fio}" stroke-width="${esp}"`, 0, j.rx) : ''}${caixa(q, `stroke="${j.cor}" stroke-width="${esp}" ${j.traco}`, 0, j.rx)}${caixa(q, `stroke="${j.luz}" stroke-width="${n1(esp * 0.24)}" opacity=".85"`, -esp * 0.3, j.rx)}${noTrem.has(id) ? caixa(q, `stroke="${j.fio}" stroke-width="${n1(esp * 0.24)}"`, esp * 0.12, j.rx) : caixa(q, `stroke="#fff0d2" stroke-width="${n1(esp * 0.2)}" opacity=".75"`, esp * 0.12, j.rx)}`;
  }).join('');
  const quinas = ['relogio'].map((id) => { const q = m.comodo(id), k = tv ? 15 : 10; return [[q.x, q.y], [q.x + q.l, q.y], [q.x, q.y + q.a], [q.x + q.l, q.y + q.a]].map(([x, y]) => `<g filter="url(#sombra)"><rect x="${x - k / 2}" y="${y - k / 2}" width="${k}" height="${k}" rx="2" fill="url(#pedra)" stroke="${T}" stroke-width="1.600"/><path d="M${x - k / 2} ${y - k / 2}l${k} ${k}M${x + k / 2} ${y - k / 2}l${-k} ${k}" stroke="${T}" stroke-width=".9" opacity=".6"/><circle cx="${x}" cy="${y}" r="${k * 0.17}" fill="url(#latao)" stroke="${T}" stroke-width=".9"/></g>`).join(''); }).join('');

  // --- o que faz dele um trem: focinho, engates, rodas e estribos
  const [loco, rest, leit] = NO_TREM.map((id) => m.comodo(id));
  const roda = (x, y, l, a) => `<rect x="${n1(x)}" y="${n1(y)}" width="${l}" height="${a}" rx="2" fill="#2a2740" stroke="${T}" stroke-width="1.300"/>`;
  const rodas = [loco, rest, leit].map((q, i) => (i === 0 ? [0.12, 0.42, 0.62, 0.82] : [0.13, 0.27, 0.73, 0.87]).map((k) => (tv ? roda(q.x + q.l * k - 11, q.y - 8, 22, 8) + roda(q.x + q.l * k - 11, q.y + q.a, 22, 8) : roda(q.x - 6, q.y + q.a * (1 - k) - 6, 6, 12) + roda(q.x + q.l, q.y + q.a * (1 - k) - 6, 6, 12))).join('')).join('');
  const sanfona = [[rest, loco], [leit, rest]].map(([a, b]) => { const w = tv ? 46 : 34, g = tv ? { x: a.x + a.l, y: a.y + a.a / 2 - w / 2, l: b.x - a.x - a.l, a: w } : { x: a.x + a.l / 2 - w / 2, y: b.y + b.a, l: w, a: a.y - b.y - b.a }; return `<rect x="${g.x - 5}" y="${g.y - (tv ? 0 : 5)}" width="${g.l + 10}" height="${g.a + (tv ? 0 : 10)}" rx="2" fill="#3a2f4d" stroke="${T}" stroke-width="1.600"/>`; }).join('');
  const nariz = tv
    ? `<g filter="url(#sombraP)"><path d="M${loco.x + loco.l + 1} ${loco.y + 34}h6q13 6 13 39t-13 39h-6z" fill="url(#cilindro)" stroke="${T}" stroke-width="2.200"/><path d="M${loco.x + loco.l + 15} ${loco.y + 40}q12 33 0 66" fill="none" stroke="#d8402c" stroke-width="4"/>${B.bola(loco.x + loco.l + 13, loco.y + 73, 7, 'url(#latao)', 1.5)}<circle cx="${loco.x + loco.l + 14}" cy="${loco.y + 73}" r="4.200" fill="#fffbe0"/></g>`
    : `<g filter="url(#sombraP)"><path d="M${loco.x + 24} ${loco.y - 1}v-5q4-9 27-9t27 9v5z" fill="url(#cilindro)" stroke="${T}" stroke-width="1.600"/><path d="M${loco.x + 28} ${loco.y - 11}q23-8 46 0" fill="none" stroke="#d8402c" stroke-width="2.600"/>${B.bola(loco.x + 51, loco.y - 10, 4.6, 'url(#latao)', 1.2)}<circle cx="${loco.x + 51}" cy="${loco.y - 10.6}" r="2.700" fill="#fffbe0"/></g>`;

  // --- portas
  const portas = PORTAS.map(([l, n]) => {
    const d = vao(m.comodo(l), p(n)), v = tv ? 30 : 21, f = esp + 3.4, folha = v * 0.82, giro = d.deLado ? (d.s < 0 ? -90 : 90) : (d.s < 0 ? 0 : 180);
    return `<g transform="translate(${n1(d.x)} ${n1(d.y)}) rotate(${giro})"><rect x="${-v / 2}" y="${-f / 2}" width="${v}" height="${f}" fill="#17466b" stroke="${T}" stroke-width="1.300"/><path d="M${-v / 2 + 3} 0H${v / 2 - 3}" stroke="#ffd97a" stroke-width="${n1(esp * 0.2)}" stroke-dasharray="3 2.200"/>
      <g filter="url(#sombra)"><rect x="${n1(-v / 2 - 1.4)}" y="${n1(-folha - f / 2 + 2)}" width="${n1(esp * 0.55)}" height="${n1(folha)}" rx="1" fill="${noTrem.has(l) ? 'url(#verde)' : 'url(#madeiraE)'}" stroke="${T}" stroke-width="1.100"/><circle cx="${n1(-v / 2 - 1.4 + esp * 0.55)}" cy="${n1(-folha - f / 2 + 6)}" r="1.200" fill="#ffd97a"/></g>
      <rect x="${n1(-v / 2 - 3)}" y="${n1(-f / 2 - 0.8)}" width="4" height="${n1(f + 1.6)}" rx="1" fill="url(#latao)" stroke="${T}" stroke-width="1"/><rect x="${n1(v / 2 - 1)}" y="${n1(-f / 2 - 0.8)}" width="4" height="${n1(f + 1.6)}" rx="1" fill="url(#latao)" stroke="${T}" stroke-width="1"/></g>`;
  }).join('');

  // --- janelas: os vagões têm várias, dos dois lados
  const janelas = [];
  for (const [id, q] of salas) {
    const d = vao(q, p(PORTAS.find(([l]) => l === id)[1])), trem = noTrem.has(id), j = tv ? (trem ? 19 : 26) : (trem ? 11 : 15);
    const lado = (x, y, vert, s) => { if (Math.hypot(x - d.x, y - d.y) > j * 0.5 + (tv ? 21 : 14)) janelas.push({ x, y, vert, s, j }); };
    const ks = trem ? [0.14, 0.32, 0.5, 0.68, 0.86] : id === 'relogio' || id === 'deposito' ? [0.28, 0.72] : [0.2, 0.8], predio = !trem && id !== 'relogio' && id !== 'deposito';
    for (const k of ks) {
      if (trem || !predio || !tv) { if (tv) { lado(q.x + q.l * k, q.y, false, -1); lado(q.x + q.l * k, q.y + q.a, false, 1); } else if (trem) { lado(q.x, q.y + q.a * k, true, -1); lado(q.x + q.l, q.y + q.a * k, true, 1); } else if (predio) { lado(q.x, q.y + q.a * k, true, -1); lado(q.x + q.l, q.y + q.a * k, true, 1); } else lado(q.x + q.l * k, id === 'relogio' ? q.y : q.y + q.a, false, id === 'relogio' ? -1 : 1); } else { lado(q.x + q.l * k, q.y, false, -1); lado(q.x + q.l * k, q.y + q.a, false, 1); }
    }
  }
  const vidro = janelas.map(({ x, y, vert, j }) => `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${vert ? 90 : 0})"><rect x="${-j / 2}" y="${-esp / 2 - 0.4}" width="${j}" height="${esp + 0.8}" rx="1" fill="#ffd978" stroke="${T}" stroke-width="1.200"/><path d="M0 ${-esp / 2}v${esp}" stroke="${T}" stroke-width="1"/><path d="M${-j / 2 + 2} ${-esp / 4}H${j / 2 - 2}" stroke="#fffbe0" stroke-width="1.100"/></g>`).join('');
  const facho = (cor, o) => janelas.map(({ x, y, vert, s, j }) => { const c = tv ? 30 : 18, a = j / 2, b = j * 0.95; return `<path d="${vert ? `M${n1(x)} ${n1(y - a)}V${n1(y + a)}L${n1(x + s * c)} ${n1(y + b)}V${n1(y - b)}z` : `M${n1(x - a)} ${n1(y)}H${n1(x + a)}L${n1(x + b)} ${n1(y + s * c)}H${n1(x - b)}z`}" fill="${cor}" opacity="${o}"/>`; }).join('');
  // Toldos listrados na fachada da rua.
  const toldos = tv ? [['correio', 0.2], ['correio', 0.8], ['bilheteria', 0.17], ['bilheteria', 0.83], ['espera', 0.2], ['espera', 0.8]].map(([id, k], i) => { const q = m.comodo(id); return solta(E.toldo(44, i % 4 < 2 ? '#2f7f6b' : '#c9364f'), q.x + q.l * k, q.y + q.a + 5, 0, 0.72); }).join('') : '';

  // --- noite, luzes e faróis
  const lamp = tv ? [[130, 27], [241, 27], [332, 14], [423, 27], [514, 14], [605, 27], [730, 27], [722, 125], [290, 618], [660, 616], [130, 244], [241, 244], [332, 226], [423, 244], [514, 224], [605, 244], [730, 244], [130, 547], [241, 547], [332, 547], [423, 547], [514, 566], [605, 547], [730, 547], [800, 548], [40, 548], [812, 432], [784, 125], [42, 60], [170, 125]]
    : [[21, 114], [184, 114], [379, 114], [21, 174], [21, 251], [21, 328], [21, 380], [184, 174], [184, 251], [184, 328], [184, 380], [379, 174], [379, 251], [379, 328], [379, 380], [390, 74], [390, 420], [312, 62], [91, 46], [91, 122], [184, 30], [24, 432], [420, 240], [418, 390]];
  const raio = tv ? 78 : 50;
  const farol = tv ? 'M716 125L792 92Q806 125 792 158z' : 'M91 126L70 62Q91 50 112 62z', carro = tv ? 'M282 610L388 590V646L282 626zM668 624L570 640V588L668 608z' : 'M412 248L402 306H438L428 248zM426 380L436 326H402L412 380z';
  const escuro = `<mask id="noite" maskUnits="userSpaceOnUse" ${tudo}><rect ${tudo} fill="#fff"/><g filter="url(#b2)">${salas.map(([, q]) => ret(q, 'fill="#000" opacity=".93"')).join('')}</g>${lamp.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${raio}" fill="url(#claro)" opacity=".85"/>`).join('')}<g filter="url(#b5)">${facho('#000', 0.7)}<path d="${farol}${carro}" fill="#000" opacity=".75"/></g></mask>`;
  const vermelhas = tv ? [[784, 98], [784, 152], [-8, 186], [779, 186]] : [[76, 48], [106, 48], [62, 404]];
  const luzes = salas.map(([id, q]) => `<g clip-path="url(#c-${id})">${SALAS[id][tv ? 'tv' : 'pe'].luz.map(([x, y, R, f]) => `<circle cx="${n1(q.x + q.l * x)}" cy="${n1(q.y + q.a * y)}" r="${R}" fill="url(#${f ? 'luzF' : 'luzQ'})" opacity="${f ? 0.36 : 0.4}"/>`).join('')}</g>`).join('')
    + lamp.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${n1(raio * 0.72)}" fill="url(#luzQ)" opacity=".34"/>`).join('') + vermelhas.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${tv ? 24 : 15}" fill="url(#luzV)" opacity=".7"/>`).join('') + `<g filter="url(#b5)">${facho('#ffbe5c', 0.3)}<path d="${farol}" fill="#ffe9a8" opacity=".5"/><path d="${carro}" fill="#ffe9a8" opacity=".34"/></g>`;

  // --- fumaça da locomotiva e chuva, que não entra nos cômodos
  const fumo = (tv ? [[738, 96, 20], [712, 70, 28], [674, 44, 36], [626, 22, 44], [570, 4, 50]] : [[112, 128, 12], [128, 112, 16], [146, 92, 22], [160, 66, 26]]).map(([x, y, R]) => `<circle cx="${x}" cy="${y}" r="${R}" fill="url(#fumo)" opacity=".8"/>`).join('');
  let gotas = '', pingos = '';
  for (let i = 0; i < (tv ? 620 : 420); i++) { const x = -bx + r() * (W + 30), y = -by + r() * H, c = (tv ? 11 : 7) + r() * (tv ? 14 : 9); gotas += `<path d="M${n1(x)} ${n1(y)}l${n1(-c * 0.3)} ${n1(c)}" stroke="${r() < 0.4 ? '#e9f5ff' : '#a9cdf0'}" stroke-width="${n1(0.7 + r() * 0.8)}" opacity="${n1(0.2 + r() * 0.4)}" stroke-linecap="round"/>`; }
  for (let i = 0; i < (tv ? 170 : 110); i++) { const x = -bx + r() * W, y = -by + r() * H, k = 1.6 + r() * 2.6; pingos += `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(k)}" ry="${n1(k * 0.55)}" fill="none" stroke="#dcefff" stroke-width=".8" opacity="${n1(0.3 + r() * 0.4)}"/>`; }
  const secos = `<mask id="chuva" maskUnits="userSpaceOnUse" ${tudo}><rect ${tudo} fill="#fff"/>${salas.map(([, q]) => ret({ x: q.x - esp / 2, y: q.y - esp / 2, l: q.l + esp, a: q.a + esp }, 'fill="#000"')).join('')}</mask>`;

  const fim = '#141938', b = (v, tot) => n1((v / tot) * 1000) / 1000;
  const some = (id, v, tot, eixo) => `<linearGradient id="${id}"${eixo}><stop offset="0" stop-color="${fim}"/><stop offset="${b(v, tot)}" stop-color="${fim}" stop-opacity=".1"/><stop offset=".5" stop-color="${fim}" stop-opacity="0"/><stop offset="${1 - b(v, tot)}" stop-color="${fim}" stop-opacity=".1"/><stop offset="1" stop-color="${fim}"/></linearGradient>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-bx} ${-by} ${W} ${H}" width="${W}" height="${H}" style="display:block"><defs>${DEFS}${MAIS}
    <filter id="agua" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${tv ? '.028 .012' : '.02 .034'}" numOctaves="4" seed="4" result="t"/><feSpecularLighting in="t" surfaceScale="9" specularConstant="1" specularExponent="15" lighting-color="#86c6ea"><feDistantLight azimuth="230" elevation="36"/></feSpecularLighting></filter>
    <filter id="mato" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="4" seed="11"/><feColorMatrix values="0 0 0 0 .08  0 0 0 0 .2  0 0 0 0 .14  1.900 0 0 0 -.62"/></filter>
    <filter id="rasgo" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="5"/><feDisplacementMap in="SourceGraphic" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter>
    <filter id="pedrinha" x="0" y="0" width="100%" height="100%"><feTurbulence type="turbulence" baseFrequency=".34" numOctaves="1" seed="3"/><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .18  0 0 0 0 .26  1.600 0 0 0 -.3"/></filter>
    <filter id="grao" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  1.500 0 0 0 -.4"/></filter>
    ${salas.map(([id, q]) => `<clipPath id="c-${id}">${ret(q, `rx="${jeito(id).rx * 0.8}"`)}</clipPath>`).join('')}${escuro}${secos}${some('somX', bx, W, '')}${some('somY', by, H, ' x2="0" y2="1"')}</defs>
    ${grama}${rio}${calcada}${vala}${linhaDoTrem(t.trilho, r)}${ponte}${plat}${passagens}${caminho}${pocas.join('')}${fora}
    ${rodas}${sanfona}${nariz}${salas.map(([id, q]) => comodo(id, q, tv)).join('')}${paredes}${quinas}${portas}${vidro}${toldos}${medalha}
    <g mask="url(#noite)" style="mix-blend-mode:multiply"><rect ${tudo} fill="#6273bd"/></g>
    <g style="mix-blend-mode:screen">${luzes}</g>${fumo}<g mask="url(#chuva)">${pingos}${gotas}</g>
    <rect ${tudo} filter="url(#grao)" opacity=".16" style="mix-blend-mode:soft-light"/><rect ${tudo} fill="url(#somX)"/><rect ${tudo} fill="url(#somY)"/></svg>`;
}
