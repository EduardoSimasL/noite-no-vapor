// O mapa da estação: os mesmos caminhos e portas do barco, com outros lugares e
// outras medidas. O trem fica entre duas plataformas; do outro lado da
// plataforma principal, o prédio da estação, que também dá para a rua.
import { VIZINHOS as DO_BARCO, medidas as medidasDoJogo } from '../docs/tabuleiro.js';

/** Quem ocupa a posição de quem no mapa do barco. */
export const NO_LUGAR_DE = {
  relogio: 'comando', locomotiva: 'mirante', espera: 'palco', restaurante: 'camarotes',
  bilheteria: 'farmacia', leitos: 'cozinha', correio: 'porao', deposito: 'maquinas',
};
const DE_VOLTA = Object.fromEntries(Object.entries(NO_LUGAR_DE).map(([novo, velho]) => [velho, novo]));
export const LUGARES = Object.keys(NO_LUGAR_DE).map((id) => ({ id }));
const novo = (no) => DE_VOLTA[no] ?? no;
export const VIZINHOS = Object.fromEntries(Object.entries(DO_BARCO).map(([no, vs]) => [novo(no), vs.map(novo)]));
export const ehLugar = (no) => no in NO_LUGAR_DE;
export const portaDe = (lugar) => VIZINHOS[lugar][0];
export const PORTAS = LUGARES.map((l) => [l.id, portaDe(l.id)]);
export const CORREDORES = Object.entries(VIZINHOS).flatMap(([a, vs]) => vs.filter((b) => !ehLugar(a) && !ehLugar(b) && a < b).map((b) => [a, b]));

export const NO_TREM = ['locomotiva', 'restaurante', 'leitos'];

/** As medidas que o jogo usa, pelos nomes daqui: a imagem e o jogo não podem divergir. */
export function medidas(deitado) {
  const m = medidasDoJogo(deitado, 'estacao'), velho = (no) => NO_LUGAR_DE[no] ?? no;
  return { ...m, comodo: (id) => m.comodo(velho(id)), ponto: (no) => m.ponto(velho(no)) };
}
