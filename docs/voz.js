// As vozes da TV: falas já gravadas (arte/vozes.mjs), um arquivo por pessoa.
import { MARCA, VOZES } from './vozes/indice.js';

export function criarVoz(som, buscar = (quem) => fetch(`vozes/${quem}.mp3?${MARCA}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })) {
  const arquivos = {}; // quem: ArrayBuffer, ou true enquanto baixa
  let livre = 0, vez = 0, cala = null;
  return {
    /** Baixa antes da hora: uma fala que ainda não chegou só não toca. */
    preparar(quem) {
      if (arquivos[quem] || !VOZES[quem]) return;
      arquivos[quem] = true;
      buscar(quem).then((b) => { arquivos[quem] = b; }, () => { setTimeout(() => { delete arquivos[quem]; }, 10000); });
    },
    /** Fala quando a anterior acabar. Devolve em quantos segundos termina, com ou sem som. */
    falar(quem, qual, espera = 0) {
      const onde = VOZES[quem]?.[qual];
      if (!onde) return 0;
      const agora = Date.now(), quando = Math.max(agora + espera * 1000, livre), minha = vez;
      livre = quando + onde[2] * 1000;
      setTimeout(() => {
        const b = arquivos[quem];
        if (vez !== minha || !b || b === true) return;
        som.clipe(b.slice(onde[0], onde[0] + onde[1]), (parar) => { if (vez === minha) cala = parar; else parar(); });
      }, quando - agora);
      return (livre - agora) / 1000;
    },
    calar() { vez++; livre = 0; cala?.(); cala = null; },
  };
}
