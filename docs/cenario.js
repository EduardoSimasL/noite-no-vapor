// Onde a história acontece. As regras, os caminhos e os códigos das cartas são
// os mesmos em todos: muda o nome das coisas, o desenho, a história e a voz.
// Assim uma partida guardada, ou um celular com a página antiga, continua valendo.

export const CENARIOS = [
  { id: 'barco', nome: 'Barco', visto: 'o barco visto de cima', caso: 'A morte do Coronel' },
  { id: 'estacao', nome: 'Estação', visto: 'a estação e o trem vistos de cima', caso: 'A morte do Comendador' },
];

/** O que cada código do barco vira em outro cenário. O que não está aqui não muda. */
const TROCAS = {
  estacao: {
    comando: { nome: 'Relógio', em: 'no Relógio' },
    mirante: { nome: 'Locomotiva', em: 'na Locomotiva' },
    palco: { nome: 'Sala de espera', em: 'na Sala de espera' },
    camarotes: { nome: 'Restaurante', em: 'no Restaurante' },
    farmacia: { nome: 'Bilheteria', em: 'na Bilheteria' },
    cozinha: { nome: 'Leitos', em: 'nos Leitos' },
    porao: { nome: 'Correio', em: 'no Correio' },
    maquinas: { nome: 'Depósito', em: 'no Depósito' },
    carrinho: { nome: 'Pá de carvão', com: 'a pá de carvão' },
    cobertor: { nome: 'Bengala', com: 'a bengala' },
    jandira: { papel: 'chefe da estação' },
  },
};

let atual = CENARIOS[0];
const listas = [];

/** Entrega ao cenário uma lista de cartas: os textos dela mudam junto com ele. */
export function vestir(lista) {
  listas.push(lista.map((c) => [c, { ...c }]));
  return lista;
}
export const cenario = () => atual.id;
export const doCenario = () => atual;

/** Troca o cenário deste aparelho. Mesa de uma página antiga não diz qual é: vale o barco. */
export function usarCenario(id) {
  const novo = CENARIOS.find((c) => c.id === id) ?? CENARIOS[0];
  if (novo === atual) return;
  atual = novo;
  for (const lista of listas) for (const [c, doBarco] of lista) Object.assign(c, doBarco, TROCAS[atual.id]?.[c.id]);
}
