// O tabuleiro visto de cima. No barco: um cômodo na proa, um na popa e seis no
// meio, com um corredor central e um convés de cada lado. O mapa é um só, nos
// dois cenários; o desenho muda com o cenário e com a tela: em pé no celular
// (proa para cima), deitado na TV (proa à direita).
import { cenario, vestir } from './cenario.js';

export const LUGARES = vestir([
  { id: 'comando', nome: 'Comando', em: 'no Comando' },
  { id: 'mirante', nome: 'Mirante', em: 'no Mirante' },
  { id: 'palco', nome: 'Palco', em: 'no Palco' },
  { id: 'camarotes', nome: 'Camarotes', em: 'nos Camarotes' },
  { id: 'farmacia', nome: 'Farmácia', em: 'na Farmácia' },
  { id: 'cozinha', nome: 'Cozinha', em: 'na Cozinha' },
  { id: 'porao', nome: 'Porão', em: 'no Porão' },
  { id: 'maquinas', nome: 'Máquinas', em: 'nas Máquinas' },
]);

// --------------------------------------------------------------------- mapa

// Lanternas: a = travessa da proa, b = travessa da popa, e/m/d = convés
// esquerdo, corredor do meio e convés direito.
export const CORREDORES = [
  ['a0', 'a1'], ['a1', 'a2'], ['b0', 'b1'], ['b1', 'b2'],
  ['a0', 'e1'], ['e1', 'e2'], ['e2', 'e3'], ['e3', 'b0'],
  ['a1', 'm1'], ['m1', 'm2'], ['m2', 'm3'], ['m3', 'b1'],
  ['a2', 'd1'], ['d1', 'd2'], ['d2', 'd3'], ['d3', 'b2'],
];
// Uma porta por cômodo. Vizinhos de parede nem sempre são vizinhos de caminho.
export const PORTAS = [
  ['comando', 'a1'], ['mirante', 'e1'], ['palco', 'm1'], ['camarotes', 'm2'],
  ['farmacia', 'd2'], ['cozinha', 'e3'], ['porao', 'm3'], ['maquinas', 'b1'],
];
export const portaDe = (lugar) => PORTAS.find(([l]) => l === lugar)[1];

export const VIZINHOS = {};
for (const [a, b] of [...CORREDORES, ...PORTAS]) {
  VIZINHOS[a] = [...(VIZINHOS[a] ?? []), b];
  VIZINHOS[b] = [...(VIZINHOS[b] ?? []), a];
}

const LUGAR = new Set(LUGARES.map((l) => l.id));
export const ehLugar = (no) => LUGAR.has(no);

/** Um ponto de partida para cada personagem, quase todos a dois passos de uma porta. */
export const PARTIDAS = ['a0', 'a2', 'e2', 'd1', 'd3', 'b0', 'b2', 'm2'];

/** Distâncias e caminhos a partir de um ponto. Não se atravessa um cômodo. */
export function rotas(de) {
  const dist = { [de]: 0 }, antes = {}, fila = [de];
  while (fila.length) {
    const no = fila.shift();
    if (no !== de && ehLugar(no)) continue;
    for (const v of VIZINHOS[no]) {
      if (v in dist) continue;
      dist[v] = dist[no] + 1;
      antes[v] = no;
      fila.push(v);
    }
  }
  return { dist, antes };
}

export function alcance(de, passos) {
  const { dist } = rotas(de);
  return Object.keys(dist).filter((n) => n !== de && dist[n] <= passos);
}

export function caminho(de, ate) {
  const { antes, dist } = rotas(de);
  if (!(ate in dist)) return [de, ate];
  const r = [ate];
  while (r[0] !== de) r.unshift(antes[r[0]]);
  return r;
}

// ------------------------------------------------------------------- desenho

const LADO = { mirante: [1, 0], palco: [1, 1], camarotes: [2, 0], farmacia: [2, 1], cozinha: [3, 0], porao: [3, 1] };

// `pe`: a que altura do chão do cômodo ficam as peças, longe da placa e dos móveis.
const BARCO = { emPe: {
  L: 400, A: 462, sobra: [44, 34], // Água desenhada além do quadro.
  fixos: { comando: { x: 130, y: 38, l: 140, a: 50 }, maquinas: { x: 108, y: 376, l: 184, a: 54 } },
  pe: (no) => (no === 'maquinas' ? 28 : 24),
  sala: (fila, lado) => ({ x: lado ? 226 : 44, y: 119 + (fila - 1) * 77, l: 130, a: 72 }),
  pontos: {
    a0: [52, 104], a1: [200, 104], a2: [348, 104], b0: [40, 360], b1: [200, 360], b2: [360, 360],
    e: [25, null], m: [200, null], d: [375, null],
  },
}, deitado: {
  L: 860, A: 600, sobra: [70, 60],
  fixos: { comando: { x: 690, y: 218, l: 104, a: 164 }, maquinas: { x: 56, y: 190, l: 108, a: 220 } },
  pe: () => 42,
  sala: (fila, lado) => ({ x: 218 + (3 - fila) * 140, y: lado ? 336 : 70, l: 134, a: 194 }),
  pontos: {
    a0: [664, 66], a1: [664, 300], a2: [664, 534], b0: [191, 45], b1: [191, 300], b2: [191, 555],
    e: [null, 45], m: [null, 300], d: [null, 555],
  },
} };

// O trem fica entre duas plataformas, com a locomotiva na frente (em cima ou à
// direita); do outro lado da plataforma do meio, o prédio, que dá para a rua.
const ESTACAO = { emPe: {
  L: 400, A: 476, sobra: [44, 34],
  fixos: { comando: { x: 130, y: 46, l: 108, a: 54 }, maquinas: { x: 122, y: 396, l: 124, a: 54 } },
  pe: () => 23,
  sala: (fila, lado) => ({ x: lado ? 224 : 40, y: 138 + (fila - 1) * 77, l: lado ? 132 : 102, a: 72 }),
  pontos: {
    a0: [21, 114], a1: [184, 114], a2: [379, 114], b0: [21, 380], b1: [184, 380], b2: [379, 380],
    e: [21, null], m: [184, null], d: [379, null],
  },
}, deitado: {
  L: 860, A: 600, sobra: [70, 60],
  fixos: { comando: { x: 754, y: 166, l: 98, a: 156 }, maquinas: { x: 8, y: 166, l: 98, a: 156 } },
  pe: () => 36,
  sala: (fila, lado) => (lado ? { x: 151 + (3 - fila) * 182, y: 294, l: 180, a: 212 } : { x: 154 + (3 - fila) * 182, y: 52, l: 174, a: 146 }),
  pontos: {
    a0: [730, 27], a1: [730, 244], a2: [730, 547], b0: [130, 27], b1: [130, 244], b2: [130, 547],
    e: [null, 27], m: [null, 244], d: [null, 547],
  },
} };
const FORMAS = { barco: BARCO, estacao: ESTACAO };

/** Medidas do desenho numa das duas formas. */
export function medidas(deitado, qual = cenario()) {
  const f = FORMAS[qual][deitado ? 'deitado' : 'emPe'];
  const comodo = (id) => f.fixos[id] ?? f.sala(...LADO[id]);
  const ponto = (no) => {
    if (ehLugar(no)) { const r = comodo(no); return { x: r.x + r.l / 2, y: r.y + r.a - f.pe(no) }; }
    const p = f.pontos[no];
    if (p) return { x: p[0], y: p[1] };
    const [x, y] = f.pontos[no[0]], r = f.sala(+no[1], 0);
    return { x: x ?? r.x + r.l / 2, y: y ?? r.y + r.a / 2 };
  };
  // Na TV as peças são maiores, para enxergar do sofá.
  return { deitado, L: f.L, A: f.A, sobra: f.sobra, comodo, ponto, peao: deitado ? 1.28 : 1 };
}
