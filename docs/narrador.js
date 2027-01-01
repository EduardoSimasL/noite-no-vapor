// A TV conta a partida. `novidades` descobre o que aconteceu desde a última
// olhada; `criarPalco` passa as cenas uma de cada vez, sem uma atropelar a outra.
import { inicio } from './partida.js';

/** O que basta lembrar da mesa para saber, depois, o que mudou. */
export const foto = (mesa) => {
  const { pub } = mesa;
  return { partida: `${mesa.sala}.${mesa.partida}`, total: pub.total ?? pub.historia.length, fase: pub.fase, vez: pub.vez, noite: !!mesa.noite?.fim };
};

/** Lista do que contar, em ordem: caso, palpite, mostrou, acusacao, fim, noite, vez. */
export function novidades(antes, mesa) {
  const { pub } = mesa, agora = foto(mesa), r = [];
  if (!antes || antes.partida !== agora.partida) {
    if (agora.noite) return [{ t: 'noite' }];
    if (pub.fase === 'fim') return [{ t: 'fim' }];
    // A página abriu no meio da partida: não há o que repetir.
    if (!inicio(pub)) return [];
    return [{ t: 'caso' }, { t: 'vez' }];
  }
  const novos = agora.total - antes.total;
  (novos > 0 ? pub.historia.slice(-novos) : []).forEach((h, i) => {
    if (h.t === 'acusacao') return r.push({ t: 'acusacao', h });
    if (h.t !== 'palpite') return;
    if (i || antes.fase !== 'mostrar') r.push({ t: 'palpite', h });
    if (h.mostrou) r.push({ t: 'mostrou', h });
  });
  if (pub.palpite && (novos > 0 || antes.fase !== 'mostrar')) r.push({ t: 'palpite', h: pub.palpite });
  if (pub.fase === 'fim' && antes.fase !== 'fim') r.push({ t: 'fim' });
  if (agora.noite && !antes.noite) r.push({ t: 'noite' });
  if (pub.fase === 'rolar' && (antes.fase !== 'rolar' || antes.vez !== pub.vez)) r.push({ t: 'vez' });
  return r;
}

/**
 * Cena: { t, html, batidas, fica, leve }.
 * Batida: { som, fala, de, espera, dura, pausa, faz }, em segundos. A
 * batida dura o que a fala durar, no mínimo `dura`, e mais a pausa. `de` é a
 * pessoa de quem a fala diz o nome.
 * `fica`: depois de contada continua na tela até a próxima. `leve`: não cobre o
 * tabuleiro e some se outra coisa acontecer.
 */
export function criarPalco({ som, voz, por, bater = () => {}, tirar, aoLivrar = () => {} }) {
  let fila = [], atual = null, passo = 0, relogio = null, parada = false;
  function proxima() {
    clearTimeout(relogio);
    atual = fila.shift() ?? null;
    passo = 0;
    parada = false;
    if (!atual) { tirar(); return aoLivrar(); }
    por(atual);
    if (atual.leve) aoLivrar();
    batida();
  }
  function batida() {
    const cena = atual, b = cena.batidas[passo];
    if (!b) {
      if (!cena.fica || fila.length) return proxima();
      parada = true;
      return aoLivrar();
    }
    bater(cena, passo++);
    b.faz?.();
    if (b.som) som.tocar(b.som);
    const fala = b.fala ? voz.falar(b.fala, b.espera, b.de) : 0;
    // Quem fez a batida pode ter trocado a cena.
    if (atual === cena) relogio = setTimeout(batida, (Math.max(fala, b.dura ?? 0) + (b.pausa ?? 0)) * 1000);
  }
  return {
    get cena() { return atual; },
    /** Contando algo que os celulares precisam esperar. */
    get ocupado() { return !!atual && !atual.leve && !parada; },
    /** Há uma cena cobrindo o tabuleiro. */
    get coberto() { return !!atual && !atual.leve; },
    contar(cenas) {
      if (!cenas.length) return;
      fila = [...fila.filter((c) => !c.leve), ...cenas];
      if (!atual || atual.leve || parada) proxima();
    },
    /** Tira o aviso leve, porque algo mais importante vai aparecer no tabuleiro. */
    abrirCaminho() { if (atual?.leve) proxima(); },
    pular() {
      if (!atual || parada) return;
      clearTimeout(relogio);
      voz.calar();
      // O que a cena ainda ia mostrar aparece de uma vez.
      if (atual.fica) while (passo < atual.batidas.length) { bater(atual, passo); atual.batidas[passo++].faz?.(true); }
      else passo = atual.batidas.length;
      batida();
    },
    esvaziar() { clearTimeout(relogio); voz.calar(); fila = []; atual = null; parada = false; tirar(); },
  };
}
