// O barco visto de cima: um cômodo na proa, um na popa e seis no meio, com um
// corredor central e um convés de cada lado. O mapa é um só; o desenho muda
// conforme a tela: em pé no celular (proa para cima), deitado na TV (proa à
// direita).

export const LUGARES = [
  { id: 'comando', nome: 'Comando', em: 'no Comando' },
  { id: 'mirante', nome: 'Mirante', em: 'no Mirante' },
  { id: 'palco', nome: 'Palco', em: 'no Palco' },
  { id: 'camarotes', nome: 'Camarotes', em: 'nos Camarotes' },
  { id: 'farmacia', nome: 'Farmácia', em: 'na Farmácia' },
  { id: 'cozinha', nome: 'Cozinha', em: 'na Cozinha' },
  { id: 'porao', nome: 'Porão', em: 'no Porão' },
  { id: 'maquinas', nome: 'Máquinas', em: 'nas Máquinas' },
];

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

const EM_PE = {
  L: 400, A: 462, sobra: [44, 34], // Água desenhada além do quadro.
  fixos: { comando: { x: 130, y: 38, l: 140, a: 50 }, maquinas: { x: 108, y: 376, l: 184, a: 54 } },
  sala: (fila, lado) => ({ x: lado ? 226 : 44, y: 119 + (fila - 1) * 77, l: 130, a: 72 }),
  pontos: {
    a0: [52, 104], a1: [200, 104], a2: [348, 104], b0: [40, 360], b1: [200, 360], b2: [360, 360],
    e: [25, null], m: [200, null], d: [375, null],
  },
};
const DEITADO = {
  L: 860, A: 600, sobra: [70, 60],
  fixos: { comando: { x: 690, y: 218, l: 104, a: 164 }, maquinas: { x: 56, y: 190, l: 108, a: 220 } },
  sala: (fila, lado) => ({ x: 218 + (3 - fila) * 140, y: lado ? 336 : 70, l: 134, a: 194 }),
  pontos: {
    a0: [664, 66], a1: [664, 300], a2: [664, 534], b0: [191, 45], b1: [191, 300], b2: [191, 555],
    e: [null, 45], m: [null, 300], d: [null, 555],
  },
};

/** Medidas do desenho numa das duas formas. */
export function medidas(deitado) {
  const f = deitado ? DEITADO : EM_PE;
  const comodo = (id) => f.fixos[id] ?? f.sala(...LADO[id]);
  const ponto = (no) => {
    // Os peões ficam na parte de baixo do cômodo, longe da placa e dos móveis.
    if (ehLugar(no)) { const r = comodo(no); return { x: r.x + r.l / 2, y: r.y + r.a - (deitado ? 42 : no === 'maquinas' ? 28 : 24) }; }
    const p = f.pontos[no];
    if (p) return { x: p[0], y: p[1] };
    const [x, y] = f.pontos[no[0]], r = f.sala(+no[1], 0);
    return { x: x ?? r.x + r.l / 2, y: y ?? r.y + r.a / 2 };
  };
  // Na TV as peças são maiores, para enxergar do sofá.
  return { deitado, L: f.L, A: f.A, sobra: f.sobra, comodo, ponto, peao: deitado ? 1.28 : 1 };
}
