// O que cada voz da TV diz. Usado para gravar (vozes.mjs) e para ouvir (testes/vozes.html).
import { LUGARES, OBJETOS, SUSPEITOS } from '../docs/regras.js';
import { CASO, FEZ, VERSOES, porque } from '../docs/casos.js';

const ELA = ['zuleica', 'jandira', 'quiteria', 'nina'];
const o = (s) => `${ELA.includes(s.id) ? 'a' : 'o'} ${s.nome}`, da = (s) => `d${o(s)}`, no = (s) => (ELA.includes(s.id) ? 'na' : 'no');

/** voz, ritmo, e as duas maneiras de cada um dar um palpite. */
const ELENCO = {
  zuleica: ['Aoede', 1.05, (s) => `Meu bem, foi ${o(s)},`, (s) => `Está na cara que foi ${o(s)},`],
  barto: ['Puck', 1.05, (s) => `Eu aposto ${no(s)} ${s.nome},`, (s) => `Isso tem o tempero ${da(s)},`],
  jandira: ['Kore', 1.05, (s) => `Atenção, tripulação: foi ${o(s)},`, (s) => `Eu digo que foi ${o(s)},`],
  tico: ['Fenrir', 1.05, (s) => `Pra mim, foi ${o(s)},`, (s) => `Ô, minha gente, foi ${o(s)},`],
  quiteria: ['Gacrux', 1.02, (s) => `Ai, minha gente, foi ${o(s)},`, (s) => `Eu acho que foi ${o(s)},`],
  evaristo: ['Rasalgethi', 1.05, (s) => `Meu diagnóstico: foi ${o(s)},`, (s) => `Tudo indica que foi ${o(s)},`],
  nina: ['Leda', 1.05, (s) => `Anota aí: foi ${o(s)},`, (s) => `Tenho quase certeza: foi ${o(s)},`],
  zeca: ['Algenib', 1.05, (s) => `Rapaz, foi ${o(s)},`, (s) => `Não é história de pescador: foi ${o(s)},`],
};

function falasDe(id) {
  const [, , um, dois] = ELENCO[id], r = {};
  for (const s of SUSPEITOS) {
    r[`acho.${s.id}.0`] = s.id === id ? 'E se fui eu,' : um(s);
    r[`acho.${s.id}.1`] = s.id === id ? 'Vai que fui eu,' : dois(s);
    r[`acuso.${s.id}`] = s.id === id ? 'Eu confesso! Fui eu,' : `Eu acuso ${o(s)}!`;
  }
  for (const x of OBJETOS) r[`com.${x.id}`] = `com ${x.com},`;
  for (const l of LUGARES) r[`em.${l.id}`] = `${l.em}.`;
  return r;
}

function falasDoNarrador() {
  const r = {
    caso: CASO.conta,
    outra: 'Mais uma investigação no vapor.',
    pergunta: CASO.pergunta,
    'ninguem.0': 'Ninguém tinha nenhuma das três!',
    'ninguem.1': 'Ninguém mostrou nada. Que pista!',
    envelope: 'Vamos abrir o envelope.',
    sobrou: 'Todos os outros erraram.',
    noite: 'E quem venceu a noite foi...',
    empate: 'A noite terminou empatada!',
  };
  for (let n = 1; n <= 6; n++) r[`dado.${n}`] = `${['Um', 'Dois', 'Três', 'Quatro', 'Cinco', 'Seis'][n - 1]}!`;
  for (const s of SUSPEITOS) {
    r[`vez.${s.id}.0`] = `Vez ${da(s)}.`;
    r[`vez.${s.id}.1`] = `Agora é com ${o(s)}.`;
    r[`mostre.${s.id}`] = `${s.nome}, mostre uma carta.`;
    r[`mostrou.${s.id}`] = `${o(s)[0].toUpperCase()}${o(s).slice(1)} mostrou uma carta.`;
    r[`acusa.${s.id}`] = `Silêncio! ${o(s)[0].toUpperCase()}${o(s).slice(1)} vai acusar.`;
    r[`errou.${s.id}`] = `Errou! ${o(s)[0].toUpperCase()}${o(s).slice(1)} está fora da investigação.`;
    r[`venceu.${s.id}`] = `Caso resolvido! Vitória ${da(s)}!`;
    r[`restou.${s.id}`] = `Só sobrou ${o(s)}. Vitória ${da(s)}!`;
    r[`nome.${s.id}`] = `${o(s)[0].toUpperCase()}${o(s).slice(1)}!`;
    for (const x of OBJETOS) r[`fez.${s.id}.${x.id}`] = `${s.nome} ${FEZ[x.id]},`;
    for (let v = 0; v < VERSOES; v++) r[`motivo.${s.id}.${v}`] = porque({ quem: s.id }, v);
  }
  for (const l of LUGARES) r[`em.${l.id}`] = `${l.em}.`;
  return r;
}

export const FALAS = { narrador: ['Charon', 1.06, falasDoNarrador()], ...Object.fromEntries(Object.entries(ELENCO).map(([id, [voz, ritmo]]) => [id, [voz, ritmo, falasDe(id)]])) };
