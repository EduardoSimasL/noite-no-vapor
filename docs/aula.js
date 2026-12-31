// O vídeo de como se joga: uma animação feita com os desenhos do jogo, numa
// linha do tempo só. Dá para pausar, repetir e gravar em arquivo (arte/video.mjs).
import { CARRANCA, ENVELOPE, barco, figura, peao, retrato } from './arte.js';
import { caso } from './casos.js';
import { face } from './dado.js';
import { carta } from './regras.js';
import { caminho, medidas } from './tabuleiro.js';

const PALCO = { emPe: [800, 1000], deitado: [1280, 672] };
const CENAS = [
  { ini: 0, fim: 6, diz: () => `${caso().resumo} <b>${caso().pergunta}</b>` },
  { ini: 6, fim: 13.5, diz: 'Três cartas vão para o <b>envelope</b>, em segredo. O resto é dividido. As suas ficam <b>só no seu celular</b>.' },
  { ini: 13.5, fim: 21, diz: 'Na sua vez, <b>role o dado</b> e ande pelo tabuleiro até um cômodo.' },
  { ini: 21, fim: 27, diz: 'Entrou? <b>Dê um palpite:</b> uma pessoa e um objeto, ali onde você está.' },
  { ini: 27, fim: 34.5, diz: 'Quem tiver uma dessas cartas <b>mostra só para você</b>. Se você viu, ela não está no envelope.' },
  { ini: 34.5, fim: 41, diz: '<b>Risque no caderno.</b> Se ninguém tiver nenhuma das três, é uma pista e tanto.' },
  { ini: 41, fim: 50, diz: 'Descobriu? <b>Acuse!</b> Se acertar, você vence. Se errar, sai da investigação e só mostra cartas.' },
];
export const TOTAL = 50;

const CASA = ['quiteria', 'farinha', 'cozinha'], PALPITE = ['zeca', 'serrote', 'cozinha'];
const CAMINHO = caminho('b2', 'cozinha'), DADO = CAMINHO.length - 1;
const LINHAS = [['quem', ['zeca', 'nina', 'quiteria', 'tico']], ['objeto', ['serrote', 'farinha', 'rede', 'carrinho']], ['lugar', ['mirante', 'porao', 'farmacia', 'cozinha']]];

/** Sons da aula: [segundo, nome, opções]. */
export const SONS_DA_AULA = [
  [0.5, 'carta'], [1.3, 'carta'], [2.1, 'carta'], [6.5, 'carta'], [6.9, 'carta'], [7.3, 'carta'], [9, 'carta'], [9.6, 'carta'], [10.2, 'carta'],
  [14, 'dado'], [17.2, 'passos', { n: DADO }], [22, 'palpite'], [28.6, 'carta'], [31.4, 'ninguem'],
  ...[35.3, 35.8, 36.3, 36.8, 37.3, 37.8, 38.3, 38.8, 39.3].map((t) => [t, 'tique']),
  [42.4, 'carta'], [43.2, 'carta'], [44, 'carta'], [44.9, 'fim'],
];

const naMesa = (c, classe = '') => `<div class="carta ${classe}">${figura(c)}<span>${carta(c).nome}</span></div>`;
const virada = (c, classe = '') => `<div class="a-vira ${classe}">${naMesa(c)}<div class="verso">${CARRANCA}</div></div>`;
const costas = (classe) => `<div class="a-costas ${classe}">${CARRANCA}</div>`;
const fone = (quem, classe, miolo) => `<div class="a-fone ${classe}">${retrato(quem)}<div>${miolo}</div></div>`;

const QUADROS = [
  () => `<div class="a-morto">${caso().arte}</div><div class="a-tres">${['Quem?', 'Com o quê?', 'Onde?'].map((x, i) => `<div class="a-coisa k${i}">${costas('')}<b>${x}</b></div>`).join('')}</div>`,
  () => `<div class="a-env">${ENVELOPE}</div>${[0, 1, 2].map((i) => costas(`vai v${i}`)).join('')}
    ${fone('barto', 'f0', costas('') + costas(''))}${fone('nina', 'f1', virada('zeca', 'm0') + virada('carrinho', 'm1'))}${fone('evaristo', 'f2', costas('') + costas(''))}<b class="a-voce">Você</b>`,
  () => `<div class="a-barco">${barco(true)}</div><div class="a-dado">${[2, 6, 3, 5, DADO].map((n, i) => `<div class="d${i}">${face(n)}</div>`).join('')}</div>`,
  () => `<div class="a-fala">${retrato('nina')}<p>“Foi ${carta('zeca').nome}, com ${carta('serrote').com}, ${carta('cozinha').em}?”</p></div><div class="a-tres">${PALPITE.map((c, i) => `<div class="a-coisa k${i}">${naMesa(c)}</div>`).join('')}</div>`,
  () => `<div class="a-fala dele">${retrato('barto')}<p>“Eu tenho uma!”</p></div>${fone('nina', 'grande', '')}<div class="a-passa">${virada('serrote')}</div><b class="a-selo">Fora do envelope</b>`,
  () => `<div class="a-caderno">${LINHAS.map(([t, cs]) => `<div><h4>${{ quem: 'Quem?', objeto: 'Com o quê?', lugar: 'Onde?' }[t]}</h4>${cs.map((c) => `<p class="${CASA.includes(c) ? 'sobra' : 'risca'}"><span>${carta(c).nome}</span></p>`).join('')}</div>`).join('')}</div>`,
  () => `<div class="a-env fim">${ENVELOPE}</div><div class="a-tres baixo">${CASA.map((c, i) => virada(c, `k${i}`)).join('')}</div><b class="a-selo certo">Acertou!</b>`,
];

/** Monta a aula dentro de `el`. Devolve o controle. */
export function montarAula(el, { som, aoFim = () => {}, deitada = innerWidth > innerHeight } = {}) {
  const [L, A] = PALCO[deitada ? 'deitado' : 'emPe'];
  el.innerHTML = `<div class="a-palco ${deitada ? 'deitada' : ''}" style="width:${L}px;height:${A}px"><div class="a-tela">${QUADROS.map((q) => `<div class="a-quadro">${q()}</div>`).join('')}</div>
    <div class="a-legendas">${CENAS.map((c) => `<p>${typeof c.diz === 'string' ? c.diz : c.diz()}</p>`).join('')}</div><div class="a-barra"><i></i></div></div>`;
  const $ = (s) => el.querySelector(s), $$ = (s) => [...el.querySelectorAll(s)], lista = [], usados = [];
  /** Uma animação na linha do tempo. A primeira de cada elemento já o deixa pronto antes da hora. */
  const anima = (alvo, ini, dura, quadros, easing = 'ease-out') => {
    const primeira = !usados.includes(alvo);
    if (primeira) usados.push(alvo);
    const a = alvo.animate(quadros, { delay: ini * 1000, duration: dura * 1000, easing, fill: primeira ? 'both' : 'forwards' });
    lista.push(a);
    return a;
  };
  const some = { opacity: 0 }, ve = { opacity: 1 };
  const pula = (alvo, ini, x = '') => anima(alvo, ini, 0.45, [{ transform: `${x} scale(0)` }, { transform: `${x} scale(1.12)`, offset: 0.7 }, { transform: `${x} scale(1)` }]);
  const vira = (alvo, ini) => anima(alvo, ini, 0.6, [{ transform: 'perspective(900px) rotateY(180deg)' }, { transform: 'perspective(900px) rotateY(0deg)' }], 'ease-in-out');

  const quadros = $$('.a-quadro'), legendas = $$('.a-legendas p');
  CENAS.forEach((c, i) => {
    for (const x of [quadros[i], legendas[i]]) {
      anima(x, c.ini, 0.35, [i ? some : ve, ve]);
      if (i < CENAS.length - 1) anima(x, c.fim - 0.25, 0.25, [ve, some]);
    }
  });
  // 1. O que descobrir.
  [0, 1, 2].forEach((i) => pula(quadros[0].querySelector(`.k${i}`), 0.4 + i * 0.8));
  // 2. O envelope e as mãos.
  pula(quadros[1].querySelector('.a-env'), 6.1);
  [0, 1, 2].forEach((i) => anima($(`.vai.v${i}`), 6.5 + i * 0.4, 0.7, [{ transform: `translate(${(i - 1) * 230}px, 250px) scale(1)` }, { transform: 'translate(0, 20px) scale(0)' }], 'ease-in'));
  ['.f0', '.f1', '.f2'].forEach((f, i) => anima($(f), 8.7 + i * 0.25, 0.5, [{ transform: 'translateY(420px)' }, { transform: 'translateY(0)' }]));
  anima($('.a-voce'), 9.8, 0.3, [some, ve]);
  vira($('.f1 .m0'), 10); vira($('.f1 .m1'), 10.5);
  // 3. O dado e o caminho.
  const m = medidas(true), pontos = CAMINHO.map((n) => m.ponto(n)), peoes = $('.a-barco .peoes');
  peoes.innerHTML = `<g class="a-peao">${peao('nina')}</g>`;
  const dado = $('.a-dado'), px = ({ x, y }) => ({ transform: `translate(${x}px, ${y}px)` });
  anima(dado, 14, 1.4, [{ transform: 'translate(-420px, -330px) rotate(-540deg)' }, { transform: 'translate(-160px, 0) rotate(-250deg)', offset: 0.35 }, { transform: 'translate(-70px, -110px) rotate(-120deg)', offset: 0.55 }, { transform: 'translate(0, 0) rotate(-20deg)', offset: 0.8 }, { transform: 'translate(0, 0) rotate(0deg)' }], 'linear');
  anima(dado, 16.5, 0.4, [{ transform: 'none' }, { transform: 'translate(285px, 205px) scale(.5)' }], 'ease-in-out');
  [0, 1, 2, 3].forEach((i) => anima($(`.d${i}`), 14.3 + i * 0.25, 0.01, [ve, some]));
  anima($('.a-peao'), 17.2, 0.45 * DADO, pontos.map(px), 'linear');
  const luz = $('.a-barco .comodo[data-no="cozinha"] .luz');
  if (luz) anima(luz, 17.3 + 0.45 * DADO, 0.4, [{ opacity: 0, fill: '#ffd24a' }, { opacity: 0.55, fill: '#ffd24a' }]);
  // 4. O palpite.
  pula(quadros[3].querySelector('.a-fala'), 21.3);
  [0, 1, 2].forEach((i) => pula(quadros[3].querySelector(`.k${i}`), 22.2 + i * 0.5));
  // 5. A carta mostrada.
  pula(quadros[4].querySelector('.a-fala'), 27.3);
  anima($('.a-passa'), 28.6, 0.9, [{ transform: 'translate(-420px, -120px) scale(.4)' }, { transform: 'translate(0, 0) scale(1)' }], 'ease-in-out');
  vira($('.a-passa .a-vira'), 29.7);
  pula(quadros[4].querySelector('.a-selo'), 31.4, 'rotate(-7deg)');
  // 6. O caderno.
  $$('.a-caderno .risca').forEach((x, i) => {
    anima(x, 35.3 + i * 0.5, 0.3, [{ opacity: 1 }, { opacity: 0.45 }]);
    anima(x.firstElementChild, 35.3 + i * 0.5, 0.3, [{ backgroundSize: '0% 5px' }, { backgroundSize: '100% 5px' }]);
  });
  $$('.a-caderno .sobra').forEach((x, i) => anima(x, 39.7 + i * 0.12, 0.35, [{ background: 'rgba(255, 210, 74, 0)', transform: 'scale(1)' }, { background: 'rgb(255, 210, 74)', transform: 'scale(1.12)', offset: 0.6 }, { background: 'rgb(255, 210, 74)', transform: 'scale(1.05)' }]));
  // 7. A acusação.
  const fim = quadros[6];
  pula(fim.querySelector('.a-env'), 41.2);
  anima(fim.querySelector('.lacre'), 41.7, 0.3, [{ opacity: 1 }, { opacity: 0 }]);
  anima(fim.querySelector('.aba.frente'), 41.8, 0.35, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], 'ease-in');
  anima(fim.querySelector('.aba:not(.frente)'), 42.1, 0.3, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(-.8)' }]);
  [0, 1, 2].forEach((i) => anima(fim.querySelector(`.k${i}`), 42.3 + i * 0.8, 1, [
    { transform: `perspective(900px) translate(${(1 - i) * 235}px, -260px) scale(0) rotateY(180deg)` },
    { transform: 'perspective(900px) translate(0, 0) scale(1.06) rotateY(180deg)', offset: 0.5 },
    { transform: 'perspective(900px) translate(0, 0) scale(1) rotateY(0deg)' }]));
  pula(fim.querySelector('.a-selo'), 45, 'rotate(-7deg)');
  const relogio = anima($('.a-barra i'), 0, TOTAL, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 'linear');

  let antes = 0, acabou = false;
  const agora = () => (relogio.currentTime ?? 0) / 1000;
  const vigia = setInterval(() => {
    const t = agora();
    if (relogio.playState === 'running' && t > antes && t - antes < 1) for (const [s, nome, opc] of SONS_DA_AULA) if (s > antes && s <= t) som?.tocar(nome, 0, opc);
    antes = t;
    if (t >= TOTAL && !acabou) { acabou = true; aoFim(); }
  }, 60);
  return {
    largura: L, altura: A, agora,
    get parada() { return relogio.playState !== 'running'; },
    get acabou() { return acabou; },
    pausar() { lista.forEach((a) => { if (a.playState === 'running') a.pause(); }); },
    seguir() { lista.forEach((a) => { if (a.playState === 'paused') a.play(); }); },
    repetir() { acabou = false; antes = 0; lista.forEach((a) => { a.currentTime = 0; a.play(); }); },
    /** Para gravar: põe a aula inteira neste segundo. */
    ir(s) { lista.forEach((a) => { a.pause(); a.currentTime = s * 1000; }); },
    fechar() { clearInterval(vigia); lista.forEach((a) => a.cancel()); el.innerHTML = ''; },
  };
}
