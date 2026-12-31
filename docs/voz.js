// A voz da TV: um narrador só, com as falas já gravadas em arquivos (arte/vozes.mjs).
// Um arquivo tem todas as falas do barco; o outro, só as que mudam na estação.
import { cenario } from './cenario.js';
import * as doBarco from './vozes/indice.js';
import * as daEstacao from './vozes/estacao.js';

const LIVROS = {
  barco: { arquivo: 'narrador', marca: doBarco.MARCA, falas: doBarco.VOZES.narrador },
  estacao: { arquivo: 'estacao', marca: daEstacao.MARCA, falas: daEstacao.FALAS },
};
const baixar = ({ arquivo, marca }) => fetch(`vozes/${arquivo}.mp3?${marca}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });

export function criarVoz(som, buscar = baixar) {
  const audios = {}; // Por cenário: ArrayBuffer, ou true enquanto baixa.
  let livre = 0, vez = 0, cala = null;
  const pedir = (qual) => {
    if (audios[qual]) return;
    audios[qual] = true;
    buscar(LIVROS[qual]).then((b) => { audios[qual] = b; }, () => { setTimeout(() => { audios[qual] = null; }, 10000); });
  };
  return {
    /** Baixa antes da hora: uma fala que ainda não chegou só não toca. */
    preparar() { pedir('barco'); pedir(cenario()); },
    /** Fala quando a anterior acabar. Devolve em quantos segundos termina, com ou sem som. */
    falar(qual, espera = 0) {
      const livro = LIVROS[cenario()].falas[qual] ? cenario() : 'barco', onde = LIVROS[livro].falas[qual];
      if (!onde) return 0;
      const agora = Date.now(), quando = Math.max(agora + espera * 1000, livre), minha = vez;
      livre = quando + onde[2] * 1000;
      setTimeout(() => {
        const audio = audios[livro];
        if (vez !== minha || !audio || audio === true) return;
        som.clipe(audio.slice(onde[0], onde[0] + onde[1]), (parar) => { if (vez === minha) cala = parar; else parar(); });
      }, quando - agora);
      return (livre - agora) / 1000;
    },
    calar() { vez++; livre = 0; cala?.(); cala = null; },
  };
}
