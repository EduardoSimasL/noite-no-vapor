// A história do jogo: quem era o Coronel, e por que cada um faria isso. É só
// história: não muda as regras nem dá pista. O motivo aparece no fim.
import { CORONEL } from './arte.js';
import { carta } from './regras.js';

export const CASO = {
  titulo: 'A morte do Coronel', arte: CORONEL,
  conta: 'O Coronel Teodoro, dono do vapor, foi encontrado morto durante a viagem. Ninguém entrou e ninguém saiu do barco.',
  pergunta: 'Quem foi, com o quê e onde?',
};

const MOTIVOS = {
  zuleica: ['O Coronel ia trocar o show dela por uma vitrola.', 'Ele devia um ano de cachê e ria quando ela cobrava.', 'Ele vendeu as músicas dela e assinou como se fossem dele.'],
  barto: ['O Coronel ia fechar a cozinha e servir só pão com banha.', 'Ele jogou no rio a moqueca do concurso, diante de todos.', 'Ele roubou a receita da família e registrou no nome dele.'],
  jandira: ['O Coronel ia entregar o comando do barco ao sobrinho.', 'Ele mandou navegar na tempestade e pôs a culpa nela.', 'O barco era do pai dela, e ela achou a escritura falsa.'],
  tico: ['O Coronel sabia que a caldeira ia explodir e proibiu o conserto.', 'Ele ficou com o dinheiro do motor que Tico inventou.', 'Ele descontava do salário cada pedaço de carvão.'],
  quiteria: ['O Coronel vendia as rendas dela por dez vezes o que pagava.', 'Ele tomou a casa da irmã dela por uma dívida que não existia.', 'Ela guardava um segredo dele, e ele ameaçou a família dela.'],
  evaristo: ['O Coronel o obrigava a vender água com açúcar como remédio.', 'Ele descobriu que o diploma era falso e cobrava pelo silêncio.', 'Ele jogou fora os remédios da vila para levar mais carga.'],
  nina: ['Ela fotografou o contrabando do Coronel, e ele queimou os negativos.', 'Ele ia acabar com o jornal em que ela trabalhava.', 'Ele mandou prender o irmão dela por um crime que não cometeu.'],
  zeca: ['O Coronel sujou o rio, e os peixes sumiram.', 'Ele afundou a canoa de Zeca para não dividir o porto.', 'Ele cobrava aluguel por um pedaço de rio que é de todos.'],
};
/** Cada partida usa o motivo seguinte, para a mesma pessoa não repetir logo. */
export const VERSOES = 3;

export const FEZ = {
  serrote: 'atacou o Coronel com o serrote', rede: 'pegou o Coronel de surpresa com a corda', carrinho: 'acertou o Coronel com o remo',
  farinha: 'pôs veneno no café do Coronel', guardachuva: 'acertou o Coronel com o lampião', cobertor: 'atacou o Coronel com a faca de peixe',
};
/** Como foi, com as três cartas do envelope. */
export const comoFoi = (s) => `${carta(s.quem).nome} ${FEZ[s.objeto]}, ${carta(s.lugar).em}.`;
export const porque = (s, versao) => MOTIVOS[s.quem][(versao ?? 0) % VERSOES];
