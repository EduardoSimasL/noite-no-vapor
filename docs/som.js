// Os sons do jogo, montados na hora com Web Audio: nada para baixar e nada de
// terceiros. `testes/sons.html` toca um por um.

/** As peças de que todo som é feito: uma nota ou um sopro de ruído, com volume que sobe e some. */
function oficina(ctx, saida) {
  const ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = ruido.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const passar = (fonte, t, dura, vol, ataque, filtro) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    if (filtro) {
      const f = ctx.createBiquadFilter();
      f.type = filtro.tipo;
      f.Q.value = filtro.q;
      f.frequency.setValueAtTime(filtro.f, t);
      f.frequency.exponentialRampToValueAtTime(filtro.ate, t + dura);
      fonte.connect(f).connect(g);
    } else fonte.connect(g);
    g.connect(saida);
  };
  return {
    tom(t, f, dura, vol, { forma = 'sine', ate = f, ataque = 0.004, corte } = {}) {
      const o = ctx.createOscillator();
      o.type = forma;
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(ate, t + dura);
      passar(o, t, dura, vol, ataque, corte && { tipo: 'lowpass', q: 0.8, f: corte, ate: corte });
      o.start(t);
      o.stop(t + dura + 0.02);
    },
    sopro(t, dura, vol, { f, ate = f, q = 1, tipo = 'bandpass', ataque = 0.003 }) {
      const s = ctx.createBufferSource();
      s.buffer = ruido;
      s.loop = true;
      passar(s, t, dura, vol, ataque, { tipo, q, f, ate });
      s.start(t, Math.random() * 0.8);
      s.stop(t + dura + 0.02);
    },
  };
}

/** Osso na madeira: o dado batendo. */
const toque = (k, t, vol, f = 420) => {
  k.sopro(t, 0.05, vol * 1.5, { f: 2500, q: 1.1 });
  k.tom(t, f, 0.08, vol * 0.8, { forma: 'triangle', ate: f * 0.45 });
};
/** Sino de navio: uma nota com parciais que somem em tempos diferentes. */
const sino = (k, t, f, vol, dura) => {
  for (const [vezes, forca, resto] of [[1, 1, 1], [2.01, 0.5, 0.7], [2.98, 0.28, 0.45], [4.1, 0.14, 0.3], [5.4, 0.1, 0.2]]) k.tom(t, f * vezes, dura * resto, vol * forca, { ataque: 0.003 });
};
const metal = (k, t, f, dura, vol, mais) => k.tom(t, f, dura, vol, { forma: 'sawtooth', corte: 1500, ataque: 0.03, ...mais });

/** `passa` é quanto esperar, em segundos, antes do som seguinte da mesma jogada. */
export const SONS = {
  entrou: { diz: 'Alguém entrou na sala', passa: 0.2, faz(k, t) { k.tom(t, 523, 0.14, 0.45, { forma: 'triangle' }); k.tom(t + 0.09, 784, 0.22, 0.45, { forma: 'triangle' }); } },
  apito: { diz: 'A partida começa: apito do vapor', passa: 1.5, faz(k, t) {
    for (const [f, v] of [[147, 0.27], [185, 0.22], [220, 0.19], [440, 0.08]]) k.tom(t, f, 1.5, v, { forma: 'sawtooth', corte: 1100, ataque: 0.12, ate: f * 0.985 });
    k.sopro(t, 1.4, 0.1, { f: 1400, q: 0.6, ataque: 0.1 });
  } },
  vez: { diz: 'Sua vez, no celular', passa: 0.8, faz(k, t) { sino(k, t, 784, 0.26, 1); sino(k, t + 0.19, 1047, 0.28, 1.5); } },
  virou: { diz: 'A vez passou, na TV', passa: 0.5, faz(k, t) { sino(k, t, 587, 0.25, 1.1); } },
  // As batidas caem nos quiques da animação (docs/dado.js, 1,4 s).
  dado: { diz: 'Dado rolando', passa: 1.4, faz(k, t) {
    for (const x of [0.06, 0.13, 0.21]) toque(k, t + x, 0.24, 560);
    for (const [x, v] of [[0.24, 0.75], [0.6, 0.56], [0.82, 0.4], [0.94, 0.2], [1, 0.28]]) toque(k, t + x * 1.4, v);
  } },
  passos: { diz: 'Peça andando', passa: 0.5, faz(k, t, { n = 3 } = {}) {
    for (let i = 0; i < n; i++) {
      const q = t + 0.12 + i * 0.26, f = i % 2 ? 210 : 240;
      k.sopro(q, 0.08, 0.7, { f: 520, q: 0.7 });
      k.tom(q, f, 0.1, 0.45, { forma: 'triangle', ate: f * 0.5 });
    }
  } },
  palpite: { diz: 'Alguém deu um palpite', passa: 0.65, faz(k, t) { [294, 349, 415].forEach((f, i) => { k.tom(t + i * 0.13, f, 0.32, 0.34, { forma: 'triangle' }); k.tom(t + i * 0.13, f * 2, 0.16, 0.1); }); } },
  pedido: { diz: 'Querem ver uma carta sua', passa: 0.6, faz(k, t) { for (const [x, v] of [[0, 0.52], [0.15, 0.45], [0.3, 0.62]]) { k.sopro(t + x, 0.05, v, { f: 1000, q: 0.9 }); k.tom(t + x, 330, 0.11, v, { forma: 'triangle', ate: 170 }); } } },
  carta: { diz: 'Uma carta foi mostrada', passa: 0.5, faz(k, t) { k.sopro(t, 0.2, 0.85, { f: 900, ate: 5200, q: 0.9, ataque: 0.07 }); k.sopro(t + 0.17, 0.04, 0.95, { f: 3200, q: 1.2 }); k.tom(t + 0.19, 1319, 0.35, 0.22); } },
  ninguem: { diz: 'Ninguém tinha nenhuma das três', passa: 1.2, faz(k, t) { [220, 311, 466].forEach((f, i) => metal(k, t + i * 0.16, f, 1.3 - i * 0.16, 0.23, { corte: 1200, ataque: 0.2, ate: f * 1.03 })); } },
  passou: { diz: 'Alguém não tinha nenhuma das três', passa: 0.5, faz(k, t) { k.sopro(t, 0.05, 0.6, { f: 700, q: 0.9 }); k.tom(t, 220, 0.14, 0.5, { forma: 'triangle', ate: 120 }); } },
  reacao: { diz: 'Uma cara apareceu', passa: 0.2, faz(k, t) { k.tom(t, 420, 0.11, 0.3, { ate: 980 }); k.tom(t + 0.09, 1250, 0.09, 0.14); } },
  tique: { diz: 'Tempo acabando, últimos 5 segundos', passa: 0.1, faz(k, t) { k.tom(t, 1250, 0.08, 0.5, { forma: 'triangle' }); k.sopro(t, 0.03, 0.8, { f: 4000 }); } },
  erro: { diz: 'Acusação errada', passa: 1.7, faz(k, t) { [[392, 0.26], [370, 0.26], [349, 0.26], [311, 0.95]].forEach(([f, dura], i) => { metal(k, t + i * 0.27, f, dura, 0.3, { ate: i === 3 ? f * 0.86 : f }); metal(k, t + i * 0.27, f / 2, dura, 0.18); }); } },
  fim: { diz: 'Fim: alguém venceu', passa: 2.5, faz(k, t) {
    [523, 659, 784].forEach((f, i) => { metal(k, t + i * 0.14, f, 0.24, 0.2, { corte: 2600, ataque: 0.012 }); k.tom(t + i * 0.14, f, 0.24, 0.2, { forma: 'triangle' }); });
    for (const f of [523, 659, 784, 1047]) { metal(k, t + 0.44, f, 1.5, 0.12, { corte: 2600, ataque: 0.015 }); k.tom(t + 0.44, f, 1.5, 0.1, { forma: 'triangle' }); }
    sino(k, t + 0.46, 1047, 0.14, 2);
  } },
};

/** Prepara `ctx` (de verdade, ou de medição) e devolve quem toca nele, e o volume geral. */
export function montar(ctx) {
  const volume = ctx.createGain(), aperto = ctx.createDynamicsCompressor();
  aperto.threshold.value = -9;
  aperto.ratio.value = 8;
  aperto.attack.value = 0.002;
  volume.connect(aperto).connect(ctx.destination);
  const k = oficina(ctx, volume);
  return { volume, tocar: (nome, t, opc) => SONS[nome].faz(k, t, opc) };
}

/**
 * O som deste aparelho. O navegador só libera áudio depois de um toque na
 * página; até lá `pronto` é falso, e o que tocaria é perdido, não acumulado.
 */
export function criarSom({ mudo = false, aoMudar }) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  let ctx = null, mesa = null;
  // No iPhone, som de página obedece à chave do silencioso, a não ser que ela se
  // declare "playback", como um vídeo. Isso pausa a música de outro aplicativo;
  // por isso, com o jogo mudo, volta a "ambient", que convive com ela.
  const sessao = navigator.audioSession;
  const declarar = () => { try { if (sessao) sessao.type = mudo ? 'ambient' : 'playback'; } catch { /* fica como o aparelho quiser */ } };
  const som = {
    get mudo() { return mudo; },
    set mudo(v) { mudo = v; declarar(); if (mesa) mesa.volume.gain.setTargetAtTime(v ? 0 : 1, ctx.currentTime, 0.02); },
    get pronto() { return !!ctx && ctx.state === 'running'; },
    acordar() {
      if (!Ctx || som.pronto) return;
      if (!ctx) {
        declarar();
        ctx = new Ctx();
        mesa = montar(ctx);
        mesa.volume.gain.value = mudo ? 0 : 1;
        ctx.onstatechange = aoMudar;
      }
      ctx.resume().catch(() => {});
    },
    tocar(nome, espera = 0, opc) { if (som.pronto && !mudo) mesa.tocar(nome, ctx.currentTime + 0.01 + espera, opc); },
    /** Um áudio pronto, como a voz da TV. Decodificar leva um instante; `aoTocar` recebe como interromper. */
    clipe(bytes, aoTocar = () => {}) {
      if (!som.pronto || mudo) return;
      const toca = (audio) => {
        const fonte = ctx.createBufferSource();
        fonte.buffer = audio;
        fonte.connect(mesa.volume);
        fonte.start();
        aoTocar(() => { try { fonte.stop(); } catch { /* já acabou */ } });
      };
      ctx.decodeAudioData(bytes, toca, () => {})?.catch?.(() => {});
    },
    /** Toca vários sem um atropelar o outro. */
    seguir(nomes) { let t = 0; for (const n of nomes) { som.tocar(n, t); t += SONS[n].passa; } },
  };
  // No iPhone vale o fim do toque; no computador, o clique; na TV, o controle.
  for (const e of ['pointerdown', 'touchend', 'click', 'keydown']) document.addEventListener(e, som.acordar, true);
  // Declarado assim, o iPhone deixaria o jogo tocar com a tela bloqueada ou em
  // outro aplicativo. Fora da tela, ele se cala.
  if (sessao) {
    document.addEventListener('visibilitychange', () => {
      if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
    });
  }
  return som;
}
