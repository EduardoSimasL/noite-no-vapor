// O dado: um cubo em CSS 3D que rola na tela e para no número sorteado.
const PINTAS = {
  1: [[50, 50]], 2: [[27, 27], [73, 73]], 3: [[25, 25], [50, 50], [75, 75]],
  4: [[27, 27], [73, 27], [27, 73], [73, 73]], 5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
  6: [[28, 23], [72, 23], [28, 50], [72, 50], [28, 77], [72, 77]],
};
/** Uma face desenhada, usada no cubo e parada no painel. */
export const face = (n) => `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="3" y="3" width="94" height="94" rx="16" fill="#fff8e6" stroke="#1b1230" stroke-width="6"/>${PINTAS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${n === 1 ? 14 : 9.500}" fill="${n === 1 ? '#e4503a' : '#1b1230'}"/>`).join('')}</svg>`;

// Onde cada face fica no cubo, e quanto girar o cubo para ela vir para a frente.
const LUGAR = { 1: '', 6: 'rotateY(180deg)', 3: 'rotateY(90deg)', 4: 'rotateY(-90deg)', 2: 'rotateX(90deg)', 5: 'rotateX(-90deg)' };
const FRENTE = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] };

const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const DURACAO = 1400;
/** Quanto o número fica na tela depois de parar; se a jogada já andou, só o mínimo. */
const SEGURA = 2400, MINIMO = 1500;

/**
 * Um dado dentro de `el`. `sacudir` começa no toque, antes de o número chegar;
 * `cair` termina a rolagem nele. `aoFim` avisa quando o dado some.
 */
export function criarDado(el) {
  el.innerHTML = `<div class="pulo"><div class="cubo">${[1, 2, 3, 4, 5, 6].map((n) => `<div class="face" style="transform:${LUGAR[n]} translateZ(calc(var(--d) / 2))">${face(n)}</div>`).join('')}</div></div><div class="chao"></div><p class="saiu"></p>`;
  const pulo = el.querySelector('.pulo'), cubo = el.querySelector('.cubo'), chao = el.querySelector('.chao'), saiu = el.querySelector('.saiu');
  let vez = 0, relogios = [], parou = 0;
  const parar = () => {
    relogios.forEach(clearTimeout);
    relogios = [];
    for (const x of [pulo, cubo, chao]) x.getAnimations?.().forEach((a) => a.cancel());
  };
  const mostrar = (meu) => { el.hidden = false; el.classList.toggle('meu', !!meu); el.classList.remove('parou'); saiu.textContent = ''; };
  const fim = () => { parar(); el.hidden = true; el.dataset.estado = ''; };
  return {
    get sacudindo() { return el.dataset.estado === 'sacudindo'; },
    fim,
    /** A pessoa já escolheu para onde ir: libera a tela assim que der para ler o número. */
    soltar() {
      if (el.dataset.estado !== 'caindo') return;
      const eu = vez;
      relogios.push(setTimeout(() => { if (eu === vez && el.dataset.estado === 'caindo') fim(); }, Math.max(0, parou + MINIMO - Date.now())));
    },
    sacudir() {
      parar();
      mostrar(true);
      el.dataset.estado = 'sacudindo';
      if (calmo()) return;
      cubo.animate?.([{ transform: 'rotateX(0) rotateY(0) rotateZ(0)' }, { transform: 'rotateX(720deg) rotateY(1080deg) rotateZ(360deg)' }], { duration: 1100, iterations: Infinity });
      pulo.animate?.([{ transform: 'translateY(0)' }, { transform: 'translateY(-34%)' }, { transform: 'translateY(0)' }], { duration: 330, iterations: Infinity, easing: 'ease-in-out' });
    },
    cair(n, texto, meu, aoFim) {
      parar();
      mostrar(meu);
      el.dataset.estado = 'caindo';
      const eu = ++vez, [x, y] = FRENTE[n];
      // Para um pouco inclinado, para continuar parecendo um cubo.
      const queda = (a, b) => `rotateX(-13deg) rotateY(-17deg) rotateX(${a}deg) rotateY(${b}deg)`, para = queda(x, y);
      cubo.style.transform = para;
      const dura = calmo() ? 0 : DURACAO;
      parou = Date.now() + dura;
      if (dura) {
        const sinal = Math.random() < 0.5 ? -1 : 1;
        cubo.animate?.([{ transform: queda(x + 1080, y + sinal * 1440) }, { transform: para }], { duration: dura * 0.86, easing: 'cubic-bezier(.16, .62, .3, 1)', fill: 'backwards' });
        // Entra quicando, cada pulo menor que o anterior.
        const q = [[0, -150, -190], [0.24, -70, 0], [0.42, -28, -78], [0.6, 0, 0], [0.71, 6, -26], [0.82, 3, 0], [0.88, 1, -7], [1, 0, 0]];
        pulo.animate?.(q.map(([offset, a, b], i) => ({ offset, transform: `translate(${a * sinal}%, ${b}%)`, easing: i % 2 ? 'ease-out' : 'ease-in' })), { duration: dura });
        chao.animate?.(q.map(([offset, a, b]) => ({ offset, transform: `translateX(${a * sinal}%) scale(${(1 + b / 320).toFixed(2)})`, opacity: (0.4 + b / 700).toFixed(2) })), { duration: dura });
      }
      relogios.push(setTimeout(() => { if (eu === vez) { el.classList.add('parou'); saiu.textContent = texto; } }, dura));
      relogios.push(setTimeout(() => { if (eu === vez) { fim(); aoFim?.(); } }, dura + SEGURA));
    },
  };
}
