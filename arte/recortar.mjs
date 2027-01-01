// Separa as falas de um áudio corrido, em que o narrador leu muitas seguidas.
//
// Cada fala tem uma referência: o mesmo texto dito por outra voz, num arquivo só
// dela. Os silêncios do áudio corrido são os cortes possíveis; fica a divisão em
// que cada pedaço mais se parece, no som, com a sua referência. A nota de cada
// pedaço diz o quanto parece: se o narrador pulou ou trocou uma fala, ela destoa.
import { execFileSync } from 'node:child_process';

const SR = 16000, PASSO = 160, JANELA = 400, FFT = 512, MEL = 24, CEP = 13;

/** Áudio em mono, 16 mil amostras por segundo. */
export function ler(arquivo) {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', arquivo, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  return new Float32Array(b.buffer, b.byteOffset, b.length >> 2).slice();
}

const filtros = (() => {
  const mel = (f) => 2595 * Math.log10(1 + f / 700), hz = (m) => 700 * (10 ** (m / 2595) - 1);
  const pontos = Array.from({ length: MEL + 2 }, (_, i) => (hz(mel(80) + ((mel(7600) - mel(80)) * i) / (MEL + 1)) * FFT) / SR);
  return Array.from({ length: MEL }, (_, m) => {
    const r = [];
    for (let k = Math.ceil(pontos[m]); k < pontos[m + 2]; k++) r.push([k, k < pontos[m + 1] ? (k - pontos[m]) / (pontos[m + 1] - pontos[m]) : (pontos[m + 2] - k) / (pontos[m + 2] - pontos[m + 1])]);
    return r;
  });
})();
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let t = 2; t <= n; t <<= 1) for (let i = 0; i < n; i += t) for (let k = 0; k < t / 2; k++) {
    const a = (-2 * Math.PI * k) / t, c = Math.cos(a), s = Math.sin(a), p = i + k, q = p + t / 2;
    const x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c;
    re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y;
  }
}
/** O som em quadros de 10 ms: volume, em dB, e timbre (13 números). */
export function quadros(x) {
  const n = Math.max(0, Math.floor((x.length - JANELA) / PASSO) + 1), db = new Float32Array(n), t = new Float32Array(n * CEP);
  const re = new Float64Array(FFT), im = new Float64Array(FFT), e = new Float64Array(MEL);
  for (let q = 0; q < n; q++) {
    re.fill(0); im.fill(0);
    let soma = 0;
    for (let i = 0; i < JANELA; i++) { const v = x[q * PASSO + i]; soma += v * v; re[i] = (v - 0.97 * (x[q * PASSO + i - 1] ?? 0)) * (0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (JANELA - 1))); }
    db[q] = 10 * Math.log10(soma / JANELA + 1e-10);
    fft(re, im);
    for (let m = 0; m < MEL; m++) { let s = 1e-8; for (const [k, w] of filtros[m]) s += w * (re[k] * re[k] + im[k] * im[k]); e[m] = Math.log(s); }
    for (let c = 0; c < CEP; c++) { let s = 0; for (let m = 0; m < MEL; m++) s += e[m] * Math.cos((Math.PI * (c + 1) * (m + 0.5)) / MEL); t[q * CEP + c] = s / (1 + (c + 1) * 0.02); }
  }
  return { n, db, t };
}
/** Um trecho, sem o timbre médio da voz: assim duas vozes diferentes se comparam. */
function trecho(s, a, b) {
  const n = b - a, r = s.t.slice(a * CEP, b * CEP);
  for (let c = 0; c < CEP; c++) { let m = 0, v = 0; for (let i = 0; i < n; i++) m += r[i * CEP + c]; m /= n; for (let i = 0; i < n; i++) v += (r[i * CEP + c] - m) ** 2; v = Math.sqrt(v / n) + 0.5; for (let i = 0; i < n; i++) r[i * CEP + c] = (r[i * CEP + c] - m) / v; }
  return { n, r };
}
/** O quanto dois trechos diferem, esticando um até o outro caber. Por volta de 2,5 é a mesma fala. */
function diferenca(a, b) {
  if (Math.min(a.n, b.n) < 5) return 9;
  let antes = new Float64Array(b.n + 1).fill(Infinity), agora = new Float64Array(b.n + 1);
  antes[0] = 0;
  const faixa = Math.max(12, Math.abs(a.n - b.n) * 0.3 + b.n * 0.25);
  for (let i = 1; i <= a.n; i++) {
    agora.fill(Infinity);
    const meio = (i * b.n) / a.n;
    for (let j = Math.max(1, Math.floor(meio - faixa)); j <= Math.min(b.n, Math.ceil(meio + faixa)); j++) {
      let d = 0;
      for (let c = 0; c < CEP; c++) { const v = a.r[(i - 1) * CEP + c] - b.r[(j - 1) * CEP + c]; d += v * v; }
      agora[j] = Math.min(antes[j - 1] + 2 * Math.sqrt(d), antes[j] + Math.sqrt(d), agora[j - 1] + Math.sqrt(d));
    }
    [antes, agora] = [agora, antes];
  }
  return antes[b.n] / (a.n + b.n);
}

/**
 * corrido: amostras. refs: amostras de cada fala, na ordem. Devolve, para cada uma,
 * { ini, fim } em segundos, { nota } e { ritmo } (1 é a duração da referência).
 * O que vier antes da primeira (o Gemini às vezes lê a instrução) fica de fora.
 */
export function recortar(corrido, refs, { pausa = 0.12 } = {}) {
  const s = quadros(corrido), pico = [...s.db].sort((a, b) => b - a)[Math.floor(s.n * 0.05)], lim = pico - 34;
  // Ilhas de fala entre os silêncios.
  const ilhas = [];
  for (let q = 0, quieto = 99; q < s.n; q++) {
    if (s.db[q] < lim) { quieto++; continue; }
    if (quieto >= pausa * 100) ilhas.push([q, q + 1]); else ilhas[ilhas.length - 1][1] = q + 1;
    quieto = 0;
  }
  const fala = ilhas.filter(([a, b]) => b - a >= 4);
  const R = refs.map((x) => { const t = quadros(x), p = Math.max(...t.db) - 34; let a = 0, b = t.n; while (a < b && t.db[a] < p) a++; while (b > a && t.db[b - 1] < p) b--; return trecho(t, a, b); });
  const N = R.length, M = fala.length, total = R.reduce((v, r) => v + r.n, 0), INF = 1e9;
  const melhor = Array.from({ length: N + 1 }, () => new Float64Array(M + 1).fill(INF)), de = Array.from({ length: N + 1 }, () => new Int32Array(M + 1).fill(-1));
  for (let m = 0; m <= M; m++) melhor[0][m] = Math.min(m, 6) * 0.4 + Math.max(0, m - 6) * 2;
  let feito = 0;
  const notas = new Map();
  for (let i = 1; i <= N; i++) {
    feito += R[i - 1].n;
    const onde = (feito / total) * M, folga = 12 + M * 0.12;
    for (let m = Math.max(1, Math.floor(onde - folga)); m <= Math.min(M, Math.ceil(onde + folga)); m++) {
      for (let k = m - 1; k >= Math.max(0, m - 9); k--) {
        if (melhor[i - 1][k] >= INF) continue;
        const a = fala[k][0], b = fala[m - 1][1], ritmo = (b - a) / R[i - 1].n;
        if (ritmo > 2.6) break;
        if (ritmo < 0.45) continue;
        const nota = diferenca(trecho(s, a, b), R[i - 1]), peso = Math.sqrt(R[i - 1].n / 100), custo = melhor[i - 1][k] + nota * peso + Math.abs(Math.log(ritmo)) * 0.5;
        if (custo < melhor[i][m]) { melhor[i][m] = custo; de[i][m] = k; notas.set(i * 1e5 + m, [nota, ritmo]); }
      }
    }
  }
  let m = M;
  for (let k = M; k >= Math.max(0, M - 4); k--) if (melhor[N][k] + (M - k) < melhor[N][m] + (M - m)) m = k;
  if (melhor[N][m] >= INF) throw new Error(`${M} trechos de fala não bastam para ${N} falas`);
  const r = [];
  for (let i = N; i > 0; i--) { const k = de[i][m], [nota, ritmo] = notas.get(i * 1e5 + m); r.unshift({ ini: fala[k][0] / 100, fim: fala[m - 1][1] / 100 + 0.015, nota, ritmo }); m = k; }
  return Object.assign(r, { sobrou: m, ilhas: M });
}
