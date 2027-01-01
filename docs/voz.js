// A voz da TV: um narrador só, com as falas já gravadas em arquivos (arte/vozes.mjs).
// Um arquivo tem as falas do barco; outro, só as que mudam na estação. O nome de
// cada pessoa fica num arquivo só dele: a TV baixa os de quem está na sala.
import { cenario } from './cenario.js';
import { acharNome } from './nomes.js';
import * as doBarco from './vozes/barco.js';
import * as daEstacao from './vozes/estacao.js';
import * as deNomes from './vozes/nomes.js';

const LIVROS = { barco: doBarco, estacao: daEstacao };
const baixar = (endereco) => fetch(`vozes/${endereco}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });

// Nome que não está gravado: quem fala é a voz do próprio aparelho, se houver uma
// em português que funcione sem internet. As outras mandariam o nome para fora.
const BOAS = /daniel|felipe|ant[oô]nio|luciana|francisca|maria/i, FRACAS = /eddy|flo|grand|reed|rocko|sandy|shelley/i;
const sintese = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
function vozDoAparelho() {
  const daqui = (sintese?.getVoices() ?? []).filter((v) => /^pt[-_]BR/i.test(v.lang) && v.localService && !FRACAS.test(v.name));
  return daqui.find((v) => BOAS.test(v.name)) ?? daqui[0] ?? null;
}
const DIZER = { nome: (n) => `${n}!`, vez: (n) => `Vez de ${n}.`, acha: (n) => `${n} acha:` };

export function criarVoz(som, buscar = baixar, aparelho = vozDoAparelho) {
  const audios = {}; // Por arquivo: ArrayBuffer, ou true enquanto baixa.
  let livre = 0, vez = 0, cala = null;
  const pedir = (arquivo) => {
    if (audios[arquivo]) return;
    audios[arquivo] = true;
    buscar(arquivo).then((b) => { audios[arquivo] = b; }, () => { setTimeout(() => { audios[arquivo] = null; }, 10000); });
  };
  const doLivro = (qual) => {
    const livro = LIVROS[cenario()].FALAS[qual] ? LIVROS[cenario()] : doBarco, onde = livro.FALAS[qual];
    return onde && { arquivo: livro.ARQUIVO, ini: onde[0], tam: onde[1], dura: onde[2] };
  };
  const arquivoDoNome = (k) => `nomes/${k}.mp3?${deNomes.NOMES[k][0]}`;
  /** Uma fala com o nome da pessoa: gravada, dita pelo aparelho ou, sem nenhum dos dois, com o personagem. */
  function comNome(qual, { nome, quem }) {
    const k = acharNome(nome, deNomes.NOMES);
    if (k) {
      const n = deNomes.NOMES[k], i = ['nome', 'vez', 'acha'].indexOf(qual);
      let ini = 0;
      for (let j = 0; j < i; j++) ini += n[1 + j * 2];
      return [{ arquivo: arquivoDoNome(k), ini, tam: n[1 + i * 2], dura: n[2 + i * 2] }];
    }
    const dele = aparelho(), texto = DIZER[qual](nome.replace(/^Robô /, ''));
    if (dele) return [{ texto, dele, dura: 0.5 + texto.length * 0.075 }];
    return { nome: [`quem.${quem}`], vez: ['agora', `quem.${quem}`], acha: ['palpite'] }[qual].map(doLivro);
  }
  function tocar(f) {
    if (f.texto) {
      if (!som.pronto || som.mudo) return;
      const u = new SpeechSynthesisUtterance(f.texto);
      u.voice = f.dele;
      u.lang = f.dele.lang;
      sintese.speak(u);
      cala = () => sintese.cancel();
      return;
    }
    const audio = audios[f.arquivo], minha = vez;
    if (!audio || audio === true) return;
    som.clipe(audio.slice(f.ini, f.ini + f.tam), (parar) => { if (vez === minha) cala = parar; else parar(); });
  }
  return {
    /** Baixa antes da hora: uma fala que ainda não chegou só não toca. */
    preparar(pessoas = []) {
      pedir(doBarco.ARQUIVO);
      pedir(LIVROS[cenario()].ARQUIVO);
      for (const x of pessoas) { const k = acharNome(x.nome, deNomes.NOMES); if (k) pedir(arquivoDoNome(k)); }
      if (pessoas.length) aparelho(); // O navegador só monta a lista de vozes depois da primeira pergunta.
    },
    /** Fala quando a anterior acabar. Devolve em quantos segundos termina, com ou sem som. `de` é a pessoa de quem se fala: { nome, quem }. */
    falar(qual, espera = 0, de = null) {
      const agora = Date.now(), minha = vez, falas = (de ? comNome(qual, de) : [doLivro(qual)]).filter(Boolean);
      if (!falas.length) return 0;
      let quando = Math.max(agora + espera * 1000, livre);
      for (const f of falas) {
        setTimeout(() => { if (vez === minha) tocar(f); }, quando - agora);
        quando += f.dura * 1000;
      }
      livre = quando;
      return (livre - agora) / 1000;
    },
    calar() { vez++; livre = 0; cala?.(); cala = null; },
  };
}
