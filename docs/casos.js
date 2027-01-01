// A história de cada cenário: quem morreu, e por que cada um faria isso. É só
// história: não muda as regras nem dá pista. O motivo aparece no fim.
import { CORONEL } from './arte.js';
import { COMENDADOR } from './arte-estacao.js';
import { cenario, CENARIOS } from './cenario.js';
import { carta } from './regras.js';

const HISTORIAS = {
  barco: {
    arte: CORONEL, vitima: 'Coronel',
    resumo: 'O Coronel foi encontrado morto no barco.',
    conta: 'O Coronel Teodoro, dono do vapor, foi encontrado morto durante a viagem. Ninguém entrou e ninguém saiu do barco.',
    outra: 'Mais uma investigação no vapor.',
    motivos: {
      zuleica: ['O Coronel ia trocar o show dela por uma vitrola.', 'Ele devia um ano de cachê e ria quando ela cobrava.', 'Ele vendeu as músicas dela e assinou como se fossem dele.'],
      barto: ['O Coronel ia fechar a cozinha e servir só pão com banha.', 'Ele jogou no rio a moqueca do concurso, diante de todos.', 'Ele roubou a receita da família e registrou no nome dele.'],
      jandira: ['O Coronel ia entregar o comando do barco ao sobrinho.', 'Ele mandou navegar na tempestade e pôs a culpa nela.', 'O barco era do pai dela, e ela achou a escritura falsa.'],
      tico: ['O Coronel sabia que a caldeira ia explodir e proibiu o conserto.', 'Ele ficou com o dinheiro do motor que Tico inventou.', 'Ele descontava do salário cada pedaço de carvão.'],
      quiteria: ['O Coronel vendia as rendas dela por dez vezes o que pagava.', 'Ele tomou a casa da irmã dela por uma dívida que não existia.', 'Ela guardava um segredo dele, e ele ameaçou a família dela.'],
      evaristo: ['O Coronel o obrigava a vender água com açúcar como remédio.', 'Ele descobriu que o diploma era falso e cobrava pelo silêncio.', 'Ele jogou fora os remédios da vila para levar mais carga.'],
      nina: ['Ela fotografou o contrabando do Coronel, e ele queimou os negativos.', 'Ele ia acabar com o jornal em que ela trabalhava.', 'Ele mandou prender o irmão dela por um crime que não cometeu.'],
      zeca: ['O Coronel sujou o rio, e os peixes sumiram.', 'Ele afundou a canoa de Zeca para não dividir o porto.', 'Ele cobrava aluguel por um pedaço de rio que é de todos.'],
    },
  },
  estacao: {
    arte: COMENDADOR, vitima: 'Comendador',
    resumo: 'O Comendador foi encontrado morto na estação.',
    conta: 'A chuva derrubou a ponte e prendeu todos na estação. A luz apagou. Quando voltou, o Comendador Aurélio, dono da ferrovia, estava morto.',
    outra: 'Mais uma investigação na estação.',
    motivos: {
      zuleica: ['O Comendador prometeu um teatro para ela e construiu um depósito.', 'Ele cancelou o trem da estreia dela só para viajar sozinho.', 'Ele chamou o show dela de barulho e a pôs no vagão de carga.'],
      barto: ['O Comendador ia trocar o restaurante do trem por marmita fria.', 'Ele espalhou que a feijoada fazia mal, só para não pagar a conta.', 'Ele vendia a comida da despensa e punha a culpa no cozinheiro.'],
      jandira: ['O Comendador ia fechar a estação e mandar todos embora.', 'Ela avisou que a ponte ia cair, e ele rasgou o aviso.', 'Ele ia dar o cargo dela ao genro.'],
      tico: ['O Comendador sabia que o freio estava gasto e proibiu a troca.', 'Ele pôs a culpa em Tico por um acidente que foi erro da ferrovia.', 'Ele descontava do salário cada minuto de atraso.'],
      quiteria: ['O Comendador passou os trilhos por cima da casa dela.', 'Ele perdeu a mala com um ano de renda e não pagou nada.', 'Ele ficou noivo da irmã dela e fugiu com as joias da família.'],
      evaristo: ['O Comendador segurava os remédios na estação para cobrar mais caro.', 'Ele descobriu uma receita errada e cobrava pelo silêncio.', 'Ele vendia xarope falso com o nome de Evaristo no rótulo.'],
      nina: ['Ela fotografou a ponte rachada, e ele mandou quebrar a câmera.', 'Ele comprou o jornal só para não publicar as fotos dela.', 'Ele acusou o pai dela de um roubo que ele mesmo fez no correio.'],
      zeca: ['O Comendador aterrou a lagoa de Zeca para passar os trilhos.', 'Ele deixou o peixe estragar no trem e não quis pagar.', 'Ele prometeu emprego ao filho de Zeca e deu a vaga a outro.'],
    },
  },
};

/** A história do cenário em uso. */
export const caso = () => ({ ...HISTORIAS[cenario()], titulo: CENARIOS.find((c) => c.id === cenario()).caso, pergunta: 'Quem foi, com o quê e onde?' });

/** Cada partida usa o motivo seguinte, para a mesma pessoa não repetir logo. */
export const VERSOES = 3;

/** O que aconteceu com a vítima, sem dizer quem foi: o narrador deixa isso para o fim. */
const FEZ = { serrote: 'foi atacado', rede: 'foi pego de surpresa', carrinho: 'foi derrubado', farinha: 'tomou café', guardachuva: 'foi derrubado', cobertor: 'foi atacado' };
export const fez = (objeto) => `O ${caso().vitima} ${FEZ[objeto]} com ${objeto === 'farinha' ? 'veneno' : carta(objeto).com}`;
/** "o Tico", "a Nina". */
export const oNome = (id) => `${['zuleica', 'jandira', 'quiteria', 'nina'].includes(id) ? 'a' : 'o'} ${carta(id).nome}`;
/** Como foi, com as três cartas do envelope. */
export const comoFoi = (s) => `${fez(s.objeto)}, ${carta(s.lugar).em}. Foi ${oNome(s.quem)}.`;
export const porque = (s, versao) => caso().motivos[s.quem][(versao ?? 0) % VERSOES];
