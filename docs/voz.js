// A voz da TV: um narrador só, com as falas já gravadas num arquivo (arte/vozes.mjs).
import { MARCA, VOZES } from './vozes/indice.js';

const FALAS = VOZES.narrador;

export function criarVoz(som, buscar = () => fetch(`vozes/narrador.mp3?${MARCA}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })) {
  let audio = null; // ArrayBuffer, ou true enquanto baixa
  let livre = 0, vez = 0, cala = null;
  return {
    /** Baixa antes da hora: uma fala que ainda não chegou só não toca. */
    preparar() {
      if (audio) return;
      audio = true;
      buscar().then((b) => { audio = b; }, () => { setTimeout(() => { audio = null; }, 10000); });
    },
    /** Fala quando a anterior acabar. Devolve em quantos segundos termina, com ou sem som. */
    falar(qual, espera = 0) {
      const onde = FALAS[qual];
      if (!onde) return 0;
      const agora = Date.now(), quando = Math.max(agora + espera * 1000, livre), minha = vez;
      livre = quando + onde[2] * 1000;
      setTimeout(() => {
        if (vez !== minha || !audio || audio === true) return;
        som.clipe(audio.slice(onde[0], onde[0] + onde[1]), (parar) => { if (vez === minha) cala = parar; else parar(); });
      }, quando - agora);
      return (livre - agora) / 1000;
    },
    calar() { vez++; livre = 0; cala?.(); cala = null; },
  };
}
