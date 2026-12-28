// QR code versão 4-L (até 78 letras), o bastante para o link da sala.
const N = 33, DADOS = 80, CORRECAO = 20;

const EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
const vezes = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

function correcao(dados) {
  let g = [1];
  for (let i = 0; i < CORRECAO; i++) {
    const n = [...g, 0];
    g.forEach((c, j) => { n[j + 1] ^= vezes(c, EXP[i]); });
    g = n;
  }
  const r = [...dados, ...Array(CORRECAO).fill(0)];
  for (let i = 0; i < dados.length; i++) {
    const f = r[i];
    if (f) g.forEach((c, j) => { r[i + j] ^= vezes(c, f); });
  }
  return r.slice(dados.length);
}

const MASCARAS = [
  (l, c) => (l + c) % 2, (l) => l % 2, (l, c) => c % 3, (l, c) => (l + c) % 3,
  (l, c) => ((l >> 1) + Math.floor(c / 3)) % 2, (l, c) => ((l * c) % 2) + ((l * c) % 3),
  (l, c) => (((l * c) % 2) + ((l * c) % 3)) % 2, (l, c) => (((l + c) % 2) + ((l * c) % 3)) % 2,
];

export function matriz(texto) {
  const bytes = [...new TextEncoder().encode(texto)];
  if (bytes.length > DADOS - 2) return null;
  const bits = [];
  const poe = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
  poe(4, 4); poe(bytes.length, 8); bytes.forEach((b) => poe(b, 8)); poe(0, 4);
  const dados = [];
  for (let i = 0; i < bits.length; i += 8) dados.push(parseInt(bits.slice(i, i + 8).join('').padEnd(8, '0'), 2));
  for (let k = 0; dados.length < DADOS; k++) dados.push(k % 2 ? 0x11 : 0xec);
  const fluxo = [...dados, ...correcao(dados)];

  const m = Array.from({ length: N }, () => Array(N).fill(null));
  const quadro = (l, c, raio) => {
    for (let a = -raio; a <= raio; a++) for (let b = -raio; b <= raio; b++) {
      const d = Math.max(Math.abs(a), Math.abs(b));
      if (m[l + a]?.[c + b] !== undefined) m[l + a][c + b] = raio === 2 ? +(d !== 1) : +(d !== 2 && d !== 4);
    }
  };
  quadro(3, 3, 4); quadro(3, N - 4, 4); quadro(N - 4, 3, 4); quadro(26, 26, 2);
  for (let i = 8; i < N - 8; i++) m[6][i] = m[i][6] = +(i % 2 === 0);
  const formato = [];
  for (let i = 0; i < 6; i++) formato.push([[8, i], [N - 1 - i, 8]]);
  formato.push([[8, 7], [N - 7, 8]], [[8, 8], [8, N - 8]], [[7, 8], [8, N - 7]]);
  for (let i = 9; i < 15; i++) formato.push([[14 - i, 8], [8, N - 15 + i]]);
  formato.flat().forEach(([l, c]) => { m[l][c] = 0; });
  m[N - 8][8] = 1;

  const livres = [];
  for (let c = N - 1, sobe = true; c > 0; c -= 2, sobe = !sobe) {
    if (c === 6) c--;
    for (let i = 0; i < N; i++) {
      const l = sobe ? N - 1 - i : i;
      for (const k of [c, c - 1]) if (m[l][k] === null) livres.push([l, k]);
    }
  }
  let melhor = null, menor = Infinity;
  MASCARAS.forEach((mascara, n) => {
    const r = m.map((l) => [...l]);
    livres.forEach(([l, c], i) => {
      const b = i < fluxo.length * 8 ? (fluxo[i >> 3] >> (7 - (i % 8))) & 1 : 0;
      r[l][c] = b ^ +(mascara(l, c) === 0);
    });
    const cinco = (1 << 3) | n; // 01 = nível L
    let resto = cinco << 10;
    for (let i = 14; i >= 10; i--) if ((resto >> i) & 1) resto ^= 0x537 << (i - 10);
    const f = ((cinco << 10) | resto) ^ 0x5412;
    formato.forEach((par, i) => par.forEach(([l, c]) => { r[l][c] = (f >> (14 - i)) & 1; }));
    let pena = 0;
    for (let a = 0; a < N; a++) for (const v of [(b) => r[a][b], (b) => r[b][a]]) {
      for (let b = 0, corrida = 0; b < N; b++) {
        corrida = b && v(b) === v(b - 1) ? corrida + 1 : 1;
        if (corrida === 5) pena += 3; else if (corrida > 5) pena++;
      }
    }
    for (let a = 1; a < N; a++) for (let b = 1; b < N; b++) if (r[a][b] === r[a - 1][b] && r[a][b] === r[a][b - 1] && r[a][b] === r[a - 1][b - 1]) pena += 3;
    if (pena < menor) { menor = pena; melhor = r; }
  });
  return melhor;
}

export function qr(texto) {
  const m = matriz(texto);
  if (!m) return '';
  let d = '';
  m.forEach((l, y) => l.forEach((v, x) => { if (v) d += `M${x + 3} ${y + 3}h1v1h-1z`; }));
  return `<svg class="qr" viewBox="0 0 ${N + 6} ${N + 6}" shape-rendering="crispEdges" role="img" aria-label="QR code para entrar na sala"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#141938"/></svg>`;
}
