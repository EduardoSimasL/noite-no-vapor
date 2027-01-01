// Tudo o que o narrador da TV diz. Usado para gravar (vozes.mjs) e para ouvir (testes/vozes.html).
//
// A história e as cartas são gravadas com o Gemini, que dá poucos pedidos por dia:
// por isso vão em blocos, um pedido por bloco, e recortar.mjs separa cada fala.
// "Foi o Tico... com a corda... na Cozinha." sai inteira, com a entonação de uma
// frase de verdade, e vira três falas que o jogo combina como quiser.
//
// O nome das pessoas (nomes.mjs) e o que vem colado nele são gravados um a um, com
// a mesma voz no Google Cloud: a frase "Quem vai acusar é... Edu" tem um som só.
//
// Mudar uma letra de um bloco muda o pedido, e o bloco inteiro é gravado de novo.
import { NOMES, tresFalas } from './nomes.mjs';
import { LUGARES, OBJETOS, SUSPEITOS } from '../docs/regras.js';
import { VERSOES, caso, fez, oNome, porque } from '../docs/casos.js';
import { cenario, usarCenario } from '../docs/cenario.js';

const O = (s) => `${s[0].toUpperCase()}${s.slice(1)}`;
export const VOZ = 'Charon', RITMO = 1.06;

const no = (qual, f) => { const antes = cenario(); usarCenario(qual); const r = f(); usarCenario(antes); return r; };
/** Uma linha do bloco: as falas que saem dela, [nome, texto], na ordem em que são ditas. */
const linha = (onde, ...partes) => ({ onde, partes });

function chamadas() {
  const r = [
    linha('barco', ['pergunta', 'Quem foi, com o quê e onde?']),
    linha('barco', ['ninguem.0', 'Ninguém tinha nenhuma das três!']),
    linha('barco', ['ninguem.1', 'Ninguém mostrou nada. Que pista!']),
    linha('barco', ['acusa', 'Silêncio! Quem vai acusar é...']),
    linha('barco', ['errou', 'Errou! Está fora da investigação.']),
    linha('barco', ['envelope', 'Vamos abrir o envelope.']),
    linha('barco', ['venceu', 'Caso resolvido! A vitória é de...']),
    linha('barco', ['sobrou', 'Todos os outros erraram. Só sobrou...']),
    linha('barco', ['noite', 'E quem venceu a noite foi...']),
    linha('barco', ['empate', 'A noite terminou empatada!']),
    ...['Um', 'Dois', 'Três', 'Quatro', 'Cinco', 'Seis'].map((n, i) => linha('barco', [`dado.${i + 1}`, `Tirou ${n.toLowerCase()}!`])),
  ];
  for (const qual of ['barco', 'estacao']) no(qual, () => LUGARES.forEach((l, i) => {
    const s = SUSPEITOS[i], x = OBJETOS[(i + (qual === 'barco' ? 0 : 2)) % OBJETOS.length];
    // No barco a frase é de acusação; na estação, de palpite. Assim cada pessoa sai dos dois jeitos.
    const quem = qual === 'barco' ? [`foi.${s.id}`, `Foi ${oNome(s.id)},`] : [`quem.${s.id}`, `${s.nome},`];
    r.push(linha(qual, quem, [`com.${x.id}`, `com ${x.com},`], [`em.${l.id}`, `${l.em}.`]));
  }));
  return r;
}

function historias() {
  const r = [];
  for (const qual of ['barco', 'estacao']) no(qual, () => {
    r.push(linha(qual, ['caso', caso().conta]), linha(qual, ['outra', caso().outra]));
    for (const x of OBJETOS) r.push(linha(qual, [`fez.${x.id}`, `${fez(x.id)},`]));
    for (const s of SUSPEITOS) {
      if (qual === 'barco') r.push(linha(qual, [`culpa.${s.id}`, `Foi ${oNome(s.id)}.`]));
      for (let v = 0; v < VERSOES; v++) r.push(linha(qual, [`motivo.${s.id}.${v}`, porque({ quem: s.id }, v)]));
    }
  });
  return r;
}

/** Os blocos: um pedido ao Gemini para cada. O estilo muda com o que se conta. */
export const BLOCOS = [
  { nome: 'chamadas', estilo: 'Leia em português do Brasil, como o narrador de um jogo de mistério na TV: animado, claro, com suspense. Faça uma pausa de um segundo entre um parágrafo e outro:', linhas: chamadas() },
  { nome: 'historias', estilo: 'Leia em português do Brasil, como o narrador de um conto policial: voz envolvente, um pouco sombria, ritmo natural. Faça uma pausa de um segundo entre um parágrafo e outro:', linhas: historias() },
];
/** O texto de uma linha, como vai para o Gemini: reticências onde uma fala acaba e a outra começa. */
export const escrita = (l) => l.partes.map(([, t]) => t.replace(/,$/, '...')).join(' ');

/** O que se diz logo antes do nome de alguém, e duas que entram no lugar dele. Vale mais que a mesma fala num bloco. */
export const COM_NOME = {
  agora: 'Agora é com...', mostre: 'Quem tem uma delas é...', acusa: 'Silêncio! Quem vai acusar é...',
  venceu: 'Caso resolvido! A vitória é de...', sobrou: 'Todos os outros erraram. Só sobrou...', noite: 'E quem venceu a noite foi...',
  mostrou: 'A carta foi mostrada em segredo.', palpite: 'O palpite é...',
};

/** Tudo o que cada arquivo tem, { fala: texto }: o do barco, completo, e o da estação, só o que muda. */
export function livros() {
  const barco = { ...COM_NOME }, estacao = {}, ditas = BLOCOS.flatMap((b) => b.linhas.flatMap((l) => l.partes.map(([f, t]) => [l.onde, f, t])));
  for (const [onde, f, t] of ditas) if (onde === 'barco' && !(f in barco)) barco[f] = t;
  for (const [, f, t] of ditas) if (!(f in barco)) barco[f] = t; // Gravada numa frase da estação, mas igual nos dois.
  for (const [onde, f, t] of ditas) if (onde === 'estacao' && barco[f] !== t) estacao[f] = t;
  return { barco, estacao };
}
export { NOMES, tresFalas };
