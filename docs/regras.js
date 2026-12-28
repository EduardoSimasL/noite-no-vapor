// Regras do jogo. Não sabe nada de tela nem de rede: recebe um estado e um
// lance, e muda o estado. Só o aparelho que organiza a partida roda isto.
import { LUGARES, PARTIDAS, alcance, caminho, ehLugar } from './tabuleiro.js';

export const SUSPEITOS = [
  { id: 'zuleica', nome: 'Zuleica', papel: 'cantora', cor: '#ff6f91' },
  { id: 'barto', nome: 'Bartô', papel: 'cozinheiro', cor: '#f4ecd8' },
  { id: 'jandira', nome: 'Jandira', papel: 'capitã', cor: '#3ec1d3' },
  { id: 'tico', nome: 'Tico', papel: 'maquinista', cor: '#ff9a3c' },
  { id: 'quiteria', nome: 'Quitéria', papel: 'rendeira', cor: '#b79cf2' },
  { id: 'evaristo', nome: 'Evaristo', papel: 'farmacêutico', cor: '#7ed07e' },
  { id: 'nina', nome: 'Nina', papel: 'fotógrafa', cor: '#d9473a' },
  { id: 'zeca', nome: 'Zeca', papel: 'pescador', cor: '#4a78d6' },
];
export const OBJETOS = [
  { id: 'serrote', nome: 'Serrote', com: 'o serrote' },
  { id: 'rede', nome: 'Rede de pesca', com: 'a rede de pesca' },
  { id: 'carrinho', nome: 'Carrinho', com: 'o carrinho' },
  { id: 'farinha', nome: 'Saco de farinha', com: 'o saco de farinha' },
  { id: 'guardachuva', nome: 'Guarda-chuva', com: 'o guarda-chuva' },
  { id: 'cobertor', nome: 'Cobertor', com: 'o cobertor' },
];
export { LUGARES };

export const TIPOS = { quem: SUSPEITOS, objeto: OBJETOS, lugar: LUGARES };
export const CARTAS = [...SUSPEITOS, ...OBJETOS, ...LUGARES];
export const carta = (id) => CARTAS.find((c) => c.id === id);
export const tipoDe = (id) => Object.keys(TIPOS).find((t) => TIPOS[t].some((c) => c.id === id));

export const MIN_JOGADORES = 3;
/** Cada jogador é um dos suspeitos, então o limite é o tamanho do elenco. */
export const MAX_JOGADORES = SUSPEITOS.length;
/** Um dado comum. */
export const FACES = 6;
/** A cada tantas rodadas o barco para num porto e corre um boato. */
export const RODADAS_POR_PORTO = 3;

/** Número inteiro de 0 a n-1, sorteado com a fonte segura do aparelho. */
export function sorteio(n) {
  const v = new Uint32Array(1);
  const teto = Math.floor(2 ** 32 / n) * n;
  do crypto.getRandomValues(v); while (v[0] >= teto);
  return v[0] % n;
}
export function embaralhar(lista, rnd = sorteio) {
  const r = [...lista];
  for (let i = r.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/** quem: [{id, nome, quem (suspeito), robo}] */
export function novaPartida(participantes, rnd = sorteio, passo = 1) {
  const jogadores = participantes.map((j) => ({ id: j.id, nome: j.nome, quem: j.quem, robo: !!j.robo, fora: false }));
  const n = jogadores.length;
  const solucao = {};
  for (const t in TIPOS) solucao[t] = TIPOS[t][rnd(TIPOS[t].length)].id;
  const envelope = Object.values(solucao);
  const baralho = embaralhar(CARTAS.map((c) => c.id).filter((c) => !envelope.includes(c)), rnd);
  // Sobra pequena fica aberta na mesa; se for grande, alguém recebe uma a menos.
  const resto = baralho.length % n;
  const mesa = resto <= 2 ? baralho.splice(0, resto) : [];
  const maos = Object.fromEntries(jogadores.map((j) => [j.id, []]));
  const comeca = rnd(n);
  baralho.forEach((c, i) => maos[jogadores[(comeca + i) % n].id].push(c));

  const pos = {};
  const livres = embaralhar(PARTIDAS, rnd);
  SUSPEITOS.forEach((s, i) => { pos[s.id] = livres[i]; });
  return {
    jogadores, solucao, maos, mesa, pos,
    vistos: Object.fromEntries(jogadores.map((j) => [j.id, []])),
    vez: comeca, comeca, rodada: 1, porto: 0, passo,
    fase: 'rolar', dado: null, chamado: {}, palpite: null, andou: null,
    historia: [], vencedor: null,
  };
}

export const daVez = (e) => e.jogadores[e.vez];
export const jogador = (e, id) => e.jogadores.find((j) => j.id === id);
/** Quem precisa agir agora. */
export const deQuem = (e) => (e.fase === 'fim' ? null : e.fase === 'mostrar' ? e.palpite.responde : daVez(e).id);
export const podeMostrar = (e, id) =>
  e.palpite ? [e.palpite.quem, e.palpite.objeto, e.palpite.lugar].filter((c) => e.maos[id].includes(c)) : [];

const valido = (t, id) => TIPOS[t].some((c) => c.id === id);

/** Aplica um lance. Devolve false se ele não vale agora. */
export function aplicar(e, id, lance, rnd = sorteio) {
  if (!lance || deQuem(e) !== id) return false;
  const eu = jogador(e, id);
  const onde = e.pos[eu.quem];
  const passou = () => { e.passo++; return true; };

  switch (lance.t) {
    case 'rolar':
      if (e.fase !== 'rolar') return false;
      e.dado = rnd(FACES) + 1;
      e.fase = 'andar';
      delete e.chamado[id];
      return passou();

    // Quem foi chamado para um cômodo pode investigar ali sem rolar o dado.
    case 'ficar':
      if (e.fase === 'rolar' && e.chamado[id] && ehLugar(onde)) e.fase = 'palpite';
      else if (e.fase === 'andar') e.fase = 'agir';
      else return false;
      delete e.chamado[id];
      return passou();

    case 'andar':
      if (e.fase !== 'andar' || !alcance(onde, e.dado).includes(lance.para)) return false;
      e.andou = { quem: eu.quem, caminho: caminho(onde, lance.para), passo: e.passo };
      e.pos[eu.quem] = lance.para;
      e.fase = ehLugar(lance.para) ? 'palpite' : 'agir';
      return passou();

    case 'palpite': {
      if (e.fase !== 'palpite' || !valido('quem', lance.quem) || !valido('objeto', lance.objeto)) return false;
      const p = { t: 'palpite', de: id, quem: lance.quem, objeto: lance.objeto, lugar: onde, passaram: [], mostrou: null };
      e.palpite = p;
      if (e.pos[p.quem] !== onde) {
        e.andou = { quem: p.quem, caminho: [e.pos[p.quem], onde], passo: e.passo };
        e.pos[p.quem] = onde;
        const dono = e.jogadores.find((j) => j.quem === p.quem);
        if (dono) e.chamado[dono.id] = true;
      }
      for (let k = 1; k < e.jogadores.length; k++) {
        const j = e.jogadores[(e.vez + k) % e.jogadores.length];
        if (podeMostrar(e, j.id).length) { p.responde = j.id; break; }
        p.passaram.push(j.id);
      }
      if (p.responde) e.fase = 'mostrar';
      else fecharPalpite(e);
      return passou();
    }

    case 'mostrar': {
      if (e.fase !== 'mostrar' || !podeMostrar(e, id).includes(lance.carta)) return false;
      const quem = daVez(e).id;
      ver(e, quem, lance.carta, id);
      e.palpite.mostrou = id;
      fecharPalpite(e);
      return passou();
    }

    case 'acusar': {
      if (!['rolar', 'agir'].includes(e.fase)) return false;
      if (!Object.keys(TIPOS).every((t) => valido(t, lance[t]))) return false;
      const certo = Object.keys(TIPOS).every((t) => e.solucao[t] === lance[t]);
      e.historia.push({ t: 'acusacao', de: id, quem: lance.quem, objeto: lance.objeto, lugar: lance.lugar, certo });
      if (certo) return terminar(e, id);
      eu.fora = true;
      const restam = e.jogadores.filter((j) => !j.fora);
      if (restam.length === 1) return terminar(e, restam[0].id);
      proximo(e);
      return passou();
    }

    case 'passar':
      if (!['agir', 'palpite'].includes(e.fase)) return false;
      if (e.fase === 'palpite') e.fase = 'agir';
      else proximo(e);
      return passou();
  }
  return false;
}

function ver(e, id, c, de) {
  if (!e.vistos[id].some((v) => v.carta === c)) e.vistos[id].push({ carta: c, de });
  e.ultimaVista = { ...e.ultimaVista, [id]: { carta: c, de, passo: e.passo } };
}

function fecharPalpite(e) {
  const { responde, ...p } = e.palpite;
  e.historia.push(p);
  e.palpite = null;
  e.fase = 'agir';
}

function terminar(e, id) {
  e.vencedor = id;
  e.fase = 'fim';
  e.passo++;
  return true;
}

function proximo(e) {
  e.dado = null;
  e.fase = 'rolar';
  do {
    e.vez = (e.vez + 1) % e.jogadores.length;
    if (e.vez === e.comeca) {
      e.rodada++;
      if ((e.rodada - 1) % RODADAS_POR_PORTO === 0) parada(e);
    }
  } while (daVez(e).fora);
}

/** Parada no porto: cada um fica sabendo de uma carta do jogador seguinte. */
function parada(e) {
  e.porto++;
  const n = e.jogadores.length;
  e.jogadores.forEach((j, i) => {
    const outro = e.jogadores[(i + 1 + ((e.porto - 1) % (n - 1))) % n];
    const novas = e.maos[outro.id].filter((c) => !e.vistos[j.id].some((v) => v.carta === c));
    if (novas.length) ver(e, j.id, novas[sorteio(novas.length)], outro.id);
  });
  e.historia.push({ t: 'porto', n: e.porto });
}

// ------------------------------------------------------------- quem vê o quê

/** O que todo mundo pode saber. Nunca inclui mãos, e a solução só no fim. */
export function publico(e) {
  return {
    jogadores: e.jogadores.map((j) => ({ ...j, cartas: e.maos[j.id].length })),
    mesa: e.mesa, pos: e.pos, vez: e.vez, rodada: e.rodada, porto: e.porto, passo: e.passo,
    fase: e.fase, dado: e.dado, chamado: e.chamado, palpite: e.palpite, andou: e.andou,
    historia: e.historia.slice(-80), vencedor: e.vencedor,
    ...(e.fase === 'fim' ? { solucao: e.solucao, maos: e.maos } : {}),
  };
}

/** O que só este jogador pode saber. */
export function privado(e, id) {
  return {
    mao: e.maos[id], vistos: e.vistos[id], ultima: e.ultimaVista?.[id] ?? null,
    mostrar: e.fase === 'mostrar' && e.palpite.responde === id ? podeMostrar(e, id) : [],
    ...(jogador(e, id).fora ? { solucao: e.solucao } : {}),
  };
}
