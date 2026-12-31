// Tudo o que o narrador da TV diz. Usado para gravar (vozes.mjs) e para ouvir (testes/vozes.html).
import { LUGARES, OBJETOS, SUSPEITOS } from '../docs/regras.js';
import { VERSOES, caso, fez, porque } from '../docs/casos.js';
import { cenario, usarCenario } from '../docs/cenario.js';

const ELA = ['zuleica', 'jandira', 'quiteria', 'nina'];
const o = (s) => `${ELA.includes(s.id) ? 'a' : 'o'} ${s.nome}`, da = (s) => `d${o(s)}`, O = (s) => `${o(s)[0].toUpperCase()}${o(s).slice(1)}`;

/** A voz do Google (Chirp 3 HD) e o ritmo. */
export const VOZ = 'Charon', RITMO = 1.06;

/** Todas as falas de uma partida num cenário. */
export function falas(qual) {
  const antes = cenario();
  usarCenario(qual);
  const r = {
    caso: caso().conta,
    outra: caso().outra,
    pergunta: caso().pergunta,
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
    // Palpite: "O Tico acha:" "Quitéria," "com a corda," "nos Camarotes.", uma carta virando a cada pedaço.
    r[`acha.${s.id}`] = `${O(s)} acha:`;
    r[`quem.${s.id}`] = `${s.nome},`;
    for (const x of SUSPEITOS) r[`acusou.${s.id}.${x.id}`] = x === s ? `${O(s)} se acusou,` : `${O(s)} acusou ${o(x)},`;
    r[`mostre.${s.id}`] = `${s.nome}, mostre uma carta.`;
    r[`mostrou.${s.id}`] = `${O(s)} mostrou uma carta.`;
    r[`acusa.${s.id}`] = `Silêncio! ${O(s)} vai acusar.`;
    r[`errou.${s.id}`] = `Errou! ${O(s)} está fora da investigação.`;
    r[`venceu.${s.id}`] = `Caso resolvido! Vitória ${da(s)}!`;
    r[`restou.${s.id}`] = `Só sobrou ${o(s)}. Vitória ${da(s)}!`;
    r[`nome.${s.id}`] = `${O(s)}!`;
    for (const x of OBJETOS) r[`fez.${s.id}.${x.id}`] = `${s.nome} ${fez(x.id)},`;
    for (let v = 0; v < VERSOES; v++) r[`motivo.${s.id}.${v}`] = porque({ quem: s.id }, v);
  }
  for (const x of OBJETOS) r[`com.${x.id}`] = `com ${x.com},`;
  for (const l of LUGARES) r[`em.${l.id}`] = `${l.em}.`;
  usarCenario(antes);
  return r;
}

export const FALAS = falas('barco');
/** Na estação só se grava o que muda; o resto vem do barco. */
export const FALAS_ESTACAO = Object.fromEntries(Object.entries(falas('estacao')).filter(([nome, texto]) => texto !== FALAS[nome]));
