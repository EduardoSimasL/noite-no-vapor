import test from 'node:test';
import assert from 'node:assert/strict';
import { Partida } from '../docs/partida.js';
import { CanalSupabase, confiavel, criarCofre } from '../docs/rede.js';
import * as R from '../docs/regras.js';
import { pensar } from '../docs/robo.js';

const tempos = {
  batida: 60, tique: 15, robo: 1, ausente: 260, assumir: 330, entrar: 500, vaga: 60, atraso: 60,
  rolar: 5000, andar: 5000, palpite: 5000, mostrar: 5000, agir: 5000, semSinal: 80, passar: 100,
};
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function ate(f, oque, ms = 6000) {
  const fim = Date.now() + ms;
  while (!f()) { if (Date.now() > fim) assert.fail(`não aconteceu: ${oque}`); await espera(5); }
}

/** Rede de mentira que guarda tudo o que passou, para procurar vazamentos. */
function novaRede() {
  const canais = new Set(), trafego = [];
  return {
    trafego,
    abrir(codigo, { aoReceber, aoConectar }) {
      const c = {
        codigo, aoReceber, mudo: false,
        enviar(m) {
          if (c.mudo) return;
          const txt = JSON.stringify(m);
          trafego.push(txt);
          for (const o of canais) if (o !== c && !o.mudo && o.codigo === codigo) setTimeout(() => o.aoReceber(JSON.parse(txt)), 1);
        },
        reconectar() {}, fechar() { canais.delete(c); },
      };
      canais.add(c);
      setTimeout(() => aoConectar(true), 1);
      return c;
    },
  };
}
const aparelho = (rede, memoria) => new Partida({ abrirCanal: (c, o) => rede.abrir(c, o), criarCofre, memoria, tempos });
/** Uma pessoa que joga sozinha, com as mesmas informações que a tela mostraria. */
function joga(p) {
  return setInterval(() => {
    if (p.minhaAcao && p.priv && p.pub.fase !== 'fim') p.jogar(pensar(p.pub, p.priv, p.eu.id, R.sorteio));
  }, 8);
}

async function mesaPronta(rede, n) {
  const ps = Array.from({ length: n }, () => aparelho(rede));
  await ps[0].criar('Ana');
  for (const [i, p] of ps.slice(1).entries()) await p.entrar(`P${i}`, ps[0].codigo);
  await ate(() => ps.every((p) => p.tela === 'sala' && p.mesa.jogadores.length === n), 'todos na sala');
  return ps;
}

test('três celulares e uma TV jogam até o fim, e nada secreto passa às claras', async () => {
  const rede = novaRede();
  const ps = await mesaPronta(rede, 3);
  const tv = aparelho(rede);
  tv.assistir(ps[0].codigo);
  await ate(() => tv.souDono && ps.every((p) => p.temTv && p.mesa.dono === tv.id), 'a TV assumiu a sala');
  assert.ok(ps.every((p) => !p.organizo), 'os botões passaram para a TV, até os de quem criou a sala');
  tv.comecar();
  await ate(() => [...ps, tv].every((p) => p.tela === 'jogo'), 'jogo aberto');
  await ate(() => ps.every((p) => p.priv), 'mãos entregues');
  assert.equal(tv.priv, null);
  const e = tv.completo;
  assert.equal(ps[0].completo, null);
  for (const p of ps) assert.deepEqual(p.priv.mao, e.maos[p.eu.id]);
  const robos = ps.map(joga);
  const vistasTv = [];
  tv.aoMudar = () => vistasTv.push(JSON.stringify([tv.mesa, tv.priv]));
  await ate(() => [...ps, tv].every((p) => p.pub?.fase === 'fim'), 'fim em todas as telas', 20000);
  robos.forEach(clearInterval);
  assert.deepEqual(tv.pub.solucao, e.solucao);
  const antesDoFim = rede.trafego.filter((t) => !t.includes('"fase":"fim"'));
  assert.ok(antesDoFim.length > 10);
  for (const t of [...antesDoFim, ...vistasTv.filter((v) => !v.includes('"fase":"fim"'))]) {
    assert.ok(!/"(solucao|maos|mao|vistos|ultima|ultimaVista|carta)":/.test(t), t.slice(0, 200));
  }
  [...ps, tv].forEach((p) => p.encerrar());
});

test('mesa cheia: oito celulares e a TV jogam até o fim, e o nono é avisado', async () => {
  const rede = novaRede(), ps = await mesaPronta(rede, 8), tv = aparelho(rede), nono = aparelho(rede);
  assert.equal(new Set(ps[0].mesa.jogadores.map((j) => j.quem)).size, 8);
  tv.assistir(ps[0].codigo);
  await nono.entrar('Nono', ps[0].codigo);
  await ate(() => /já tem 8 jogadores/.test(nono.aviso), 'aviso de sala cheia');
  await ate(() => tv.souDono && ps[0].mesa.dono === tv.id, 'a TV assumiu a sala');
  tv.comecar();
  await ate(() => ps.every((p) => p.priv) && tv.tela === 'jogo', 'mãos entregues');
  const robos = ps.map(joga);
  await ate(() => [...ps, tv].every((p) => p.pub?.fase === 'fim'), 'fim em todas as telas', 25000);
  robos.forEach(clearInterval);
  assert.deepEqual(ps[0].pub.solucao, tv.completo.solucao);
  [...ps, tv].forEach((p) => p.encerrar());
});

test('a TV abre primeiro e só ela organiza: celular nenhum põe robô, tira gente ou começa', async () => {
  const rede = novaRede(), tv = aparelho(rede);
  tv.assistir();
  assert.equal(tv.tela, 'vaga');
  await espera(20);
  const a = aparelho(rede), b = aparelho(rede);
  await Promise.all([a.entrar('Ana', tv.codigo), b.entrar('Bia', tv.codigo)]);
  await ate(() => [a, b, tv].every((p) => p.tela === 'sala' && p.mesa.jogadores.length === 2), 'os três na mesma sala');
  assert.equal(a.mesa.sala, b.mesa.sala);
  assert.ok(a.temTv && b.temTv, 'os celulares já sabem da TV');
  assert.ok(tv.souDono && !a.souDono && !b.souDono);
  for (const p of [a, b]) {
    assert.ok(!p.organizo && p.organizador === null);
    p.porRobo(); p.tirar(a.eu.id); p.comecar(); p.voltarParaSala(); p.encerrarNoite(); p.escolherCenario('estacao');
  }
  // Uma página antiga ainda manda o pedido: a TV não obedece.
  const dono = tv.cofre.pk;
  a.canal.enviar({ v: 1, t: 'ficha', de: a.eu.id, nome: 'Ana', quem: a.eu.quem, pk: a.cofre.pk, ver: 2, ordem: await a.cofre.fechar(dono, { n: 'x', faz: 'comecar' }) });
  await espera(200);
  assert.deepEqual([tv.mesa.etapa, tv.mesa.jogadores.length, tv.mesa.cenario, b.mesa.cenario], ['sala', 2, 'barco', 'barco']);
  tv.porRobo();
  await ate(() => b.mesa.jogadores.length === 3, 'robô posto na TV');
  a.sair();
  await ate(() => b.mesa.jogadores.length === 2, 'Ana saiu e a sala ficou');
  assert.ok(!b.organizo);
  tv.comecar();
  tv.comecar();
  await ate(() => b.priv && tv.tela === 'jogo', 'partida aberta na TV');
  await espera(100);
  assert.equal(tv.mesa.partida, 1, 'dois cliques abrem uma partida só');
  [a, b, tv].forEach((p) => p.encerrar());
});

test('dois celulares abrem a mesma sala no mesmo instante: todos acabam juntos', async () => {
  for (let k = 0; k < 6; k++) {
    const rede = novaRede(), tv = aparelho(rede), [a, b, c] = [1, 2, 3].map(() => aparelho(rede));
    tv.assistir('ABCDE');
    await Promise.all([a.criar('Ana', 'ABCDE'), b.criar('Bia', 'ABCDE'), c.entrar('Caio', 'ABCDE')]);
    const todos = [a, b, c, tv];
    await ate(() => todos.every((p) => p.tela === 'sala' && p.mesa.jogadores.length === 3 && p.mesa.sala === todos[0].mesa.sala), `juntos: ${[a, b, c].map((p) => p.aviso)}`);
    await ate(() => tv.souDono && [a, b, c].every((p) => p.mesa.dono === tv.id), 'a TV comanda');
    assert.equal([a, b, c].filter((p) => p.souDono).length, 0);
    assert.equal([a, b, c].filter((p) => p.organizo).length, 0);
    todos.forEach((p) => p.encerrar());
  }
});

test('se o celular do dono some, outro assume e a partida termina', async () => {
  const rede = novaRede();
  const ps = await mesaPronta(rede, 4);
  ps[0].comecar();
  await ate(() => ps.every((p) => p.priv), 'mãos');
  const maos = structuredClone(ps[0].completo.maos), solucao = { ...ps[0].completo.solucao };
  ps[0].canal.mudo = true;
  clearInterval(ps[0].relogio);
  await ate(() => ps.slice(1).some((p) => p.souDono), 'alguém assumiu');
  const novo = ps.slice(1).find((p) => p.souDono);
  assert.deepEqual(novo.completo.maos, maos);
  assert.deepEqual(novo.completo.solucao, solucao);
  // O antigo dono volta e vira jogador comum.
  ps[0].canal.mudo = false;
  ps[0].ligarRelogio();
  await ate(() => !ps[0].souDono && ps[0].priv, 'antigo dono virou jogador');
  assert.equal(ps[0].completo, null);
  assert.deepEqual(ps[0].priv.mao, maos[ps[0].eu.id]);
  const robos = ps.map(joga);
  await ate(() => ps.every((p) => p.pub.fase === 'fim'), 'fim', 20000);
  robos.forEach(clearInterval);
  ps.forEach((p) => p.encerrar());
});

test('quem sai no meio vira robô; se for o dono, a partida continua com outro', async () => {
  const rede = novaRede();
  const ps = await mesaPronta(rede, 3);
  ps[0].comecar();
  await ate(() => ps.every((p) => p.priv), 'mãos');
  const saiu = ps[0].eu.id;
  ps[0].sair();
  assert.equal(ps[0].tela, 'inicio');
  const resto = ps.slice(1);
  await ate(() => resto.some((p) => p.souDono) && resto.every((p) => p.pub.jogadores.find((j) => j.id === saiu).robo), 'robô no lugar');
  const robos = resto.map(joga);
  await ate(() => resto.every((p) => p.pub.fase === 'fim'), 'fim', 20000);
  robos.forEach(clearInterval);
  const dono = resto.find((p) => p.souDono);
  dono.comecar();
  await ate(() => resto.every((p) => p.mesa.partida === 2 && p.priv && p.pub.fase !== 'fim'), 'segunda partida');
  assert.equal(dono.pub.jogadores.length, 3);
  resto.forEach((p) => p.encerrar());
});

test('sala: quem comanda escolhe o cenário, e ele fica com a mesa até alguém trocar', async () => {
  const rede = novaRede(), [a, b, c] = await mesaPronta(rede, 3), todos = [a, b, c], em = (qual) => todos.every((p) => p.mesa.cenario === qual);
  assert.ok(em('barco'));
  b.escolherCenario('estacao');
  a.escolherCenario('lua');
  await espera(100);
  assert.ok(em('barco'), 'só quem comanda escolhe, e só o que existe');
  a.escolherCenario('estacao');
  await ate(() => em('estacao'), 'a escolha chegou a todos');
  // A TV assume a sala e continua na estação.
  const m = caixa(), tv = aparelho(rede, m);
  tv.assistir(a.codigo);
  await ate(() => tv.souDono && todos.every((p) => p.mesa.dono === tv.id), 'a TV assumiu');
  todos.push(tv);
  assert.ok(em('estacao'));
  tv.comecar();
  await ate(() => [a, b, c].every((p) => p.priv), 'mãos');
  tv.escolherCenario('barco');
  await espera(100);
  assert.ok(em('estacao'), 'no meio da partida não muda');
  // A TV cai, um celular assume, e ela volta.
  tv.canal.mudo = true;
  clearInterval(tv.relogio);
  await ate(() => [a, b, c].some((p) => p.souDono), 'um celular assumiu');
  assert.ok(em('estacao'));
  tv.canal.mudo = false;
  tv.ligarRelogio();
  await ate(() => tv.souDono && [a, b, c].every((p) => p.mesa.dono === tv.id), 'a TV voltou');
  assert.ok(em('estacao'));
  const robos = [a, b, c].map(joga);
  await ate(() => todos.every((p) => p.pub?.fase === 'fim'), 'fim', 20000);
  robos.forEach(clearInterval);
  // Jogar de novo mantém; na sala, dá para trocar.
  tv.comecar();
  await ate(() => todos.every((p) => p.mesa.partida === 2 && p.tela === 'jogo'), 'segunda partida');
  assert.ok(em('estacao'));
  tv.completo.fase = 'fim';
  tv.mudou();
  tv.voltarParaSala();
  tv.escolherCenario('barco');
  await ate(() => em('barco') && todos.every((p) => p.tela === 'sala'), 'trocou na sala');
  todos.forEach((p) => p.encerrar());
});

test('sala: robôs, personagem trocado, código errado, partida em andamento, recarregar', async () => {
  const rede = novaRede();
  let gravado = null;
  const memoria = { ler: () => gravado, gravar: (g) => { gravado = structuredClone(g); }, apagar: () => { gravado = null; } };
  const a = aparelho(rede), b = aparelho(rede, memoria);
  await a.criar('Ana');
  for (let i = 0; i < 9; i++) a.porRobo();
  assert.equal(a.mesa.jogadores.length, R.MAX_JOGADORES);
  await b.entrar('Bia', a.codigo);
  await ate(() => b.tela === 'sala', 'gente entra no lugar de robô');
  assert.equal(a.mesa.jogadores.length, R.MAX_JOGADORES);
  const doRobo = a.mesa.jogadores.find((j) => j.robo).quem;
  b.escolherQuem(doRobo);
  await ate(() => b.mesa.jogadores.find((j) => j.id === b.eu.id).quem === doRobo, 'pegou o personagem do robô');
  assert.equal(new Set(a.mesa.jogadores.map((j) => j.quem)).size, R.MAX_JOGADORES);
  b.escolherQuem(a.mesa.jogadores[0].quem);
  await espera(60);
  assert.equal(b.mesa.jogadores.find((j) => j.id === b.eu.id).quem, doRobo);
  a.comecar();
  await ate(() => b.priv, 'mão');
  const c = aparelho(rede), d = aparelho(rede);
  await c.entrar('Caio', a.codigo);
  await d.entrar('Duda', 'ZZZZZ');
  await ate(() => /já começou/.test(c.aviso) && /Não achei/.test(d.aviso), 'avisos');
  const mao = b.priv.mao;
  clearInterval(b.relogio); b.canal.fechar();
  const b2 = aparelho(rede, memoria);
  assert.ok(await b2.retomar());
  await ate(() => b2.conectado && b2.tela === 'jogo' && b2.priv, 'voltou');
  assert.deepEqual(b2.priv.mao, mao);
  [a, b2].forEach((p) => p.encerrar());
});

test('um celular recarrega com a TV no comando e não esquece que a TV está ligada', async () => {
  const rede = novaRede(), dados = {}, memoria = { gravar: (v) => { dados.v = v && JSON.stringify(v); }, ler: () => (dados.v ? JSON.parse(dados.v) : null), apagar: () => { dados.v = null; } };
  const a = aparelho(rede, memoria), tv = aparelho(rede);
  await a.criar('Ana');
  tv.assistir(a.codigo);
  await ate(() => tv.souDono && a.mesa.dono === tv.id, 'a TV comanda');
  tv.comecar();
  await ate(() => a.priv && tv.tela === 'jogo', 'jogo aberto');
  // Recarregar a página corta tudo de repente, sem despedida e sem apagar nada.
  const antes = dados.v;
  a.encerrar();
  dados.v = antes;
  const de = aparelho(rede, memoria), visto = [];
  de.aoMudar = () => { if (de.mesa) visto.push(de.temTv); };
  await de.retomar();
  await ate(() => de.conectado && de.priv, 'voltou');
  await espera(200);
  assert.ok(visto.length > 0 && visto.every(Boolean), `esqueceu a TV: ${visto}`);
  tv.encerrar();
  await ate(() => de.souDono && !de.temTv, 'percebe quando a TV some de verdade, e assume');
  de.encerrar();
});

/** Memória de um aparelho que sobrevive a recarregar a página. */
const caixa = () => { const c = { v: null, gravar(v) { c.v = JSON.stringify(v); }, ler: () => (c.v ? JSON.parse(c.v) : null), apagar() { c.v = null; } }; return c; };
/** Corta tudo de repente, sem despedida e sem apagar nada. */
const cair = (p, m) => { const v = m?.v; p.encerrar(); if (m) m.v = v; };

test('a TV cai no meio: um celular assume, e devolve o comando quando ela volta', async () => {
  const rede = novaRede(), tv = aparelho(rede);
  tv.assistir();
  const ps = [1, 2, 3].map(() => aparelho(rede));
  for (const [i, p] of ps.entries()) await p.entrar(`P${i}`, tv.codigo);
  await ate(() => ps.every((p) => p.tela === 'sala' && p.mesa.jogadores.length === 3), 'todos na sala da TV');
  tv.comecar();
  await ate(() => ps.every((p) => p.priv), 'mãos');
  const maos = structuredClone(tv.completo.maos), solucao = { ...tv.completo.solucao };
  tv.canal.mudo = true;
  clearInterval(tv.relogio);
  await ate(() => ps.some((p) => p.souDono), 'um celular assumiu');
  assert.deepEqual(ps.find((p) => p.souDono).completo.maos, maos);
  await ate(() => ps.every((p) => !p.temTv), 'todos sabem que a TV caiu');
  tv.canal.mudo = false;
  tv.ligarRelogio();
  await ate(() => tv.souDono && ps.every((p) => p.mesa.dono === tv.id && p.temTv), 'a TV voltou ao comando');
  assert.deepEqual(tv.completo.maos, maos);
  const robos = ps.map(joga);
  await ate(() => [...ps, tv].every((p) => p.pub?.fase === 'fim'), 'fim', 20000);
  robos.forEach(clearInterval);
  assert.deepEqual(tv.pub.solucao, solucao);
  [...ps, tv].forEach((p) => p.encerrar());
});

test('a TV recarrega a página e continua no comando da mesma partida', async () => {
  const rede = novaRede(), m = caixa(), tv = aparelho(rede, m), a = aparelho(rede), b = aparelho(rede);
  tv.assistir();
  const { codigo } = tv;
  await a.entrar('Ana', codigo);
  await b.entrar('Bia', codigo);
  await ate(() => a.tela === 'sala' && a.mesa.jogadores.length === 2 && b.tela === 'sala', 'sala');
  tv.comecar();
  await ate(() => a.priv && b.priv, 'mãos');
  const maos = structuredClone(tv.completo.maos), { epoca } = tv.mesa;
  cair(tv, m);
  const de = aparelho(rede, m);
  de.assistir(codigo);
  await ate(() => de.conectado, 'voltou');
  assert.ok(de.souDono && de.mesa.epoca === epoca);
  assert.deepEqual(de.completo.maos, maos);
  const robos = [a, b].map(joga);
  await ate(() => [a, b, de].every((p) => p.pub?.fase === 'fim'), 'fim', 20000);
  robos.forEach(clearInterval);
  [a, b, de].forEach((p) => p.encerrar());
});

test('a TV entra com a partida em andamento: assume sem voltar nenhuma jogada', async () => {
  for (let k = 0; k < 4; k++) {
    const rede = novaRede(), ps = await mesaPronta(rede, 3), tv = aparelho(rede);
    ps[0].comecar();
    await ate(() => ps.every((p) => p.priv), 'mãos');
    const passos = ps.map(() => 0), voltas = [];
    ps.forEach((p, i) => { p.aoMudar = () => { if (!p.pub) return; if (p.pub.passo < passos[i]) voltas.push([i, passos[i], p.pub.passo]); passos[i] = p.pub.passo; }; });
    const robos = ps.map(joga);
    await espera(20 + 15 * k);
    tv.assistir(ps[0].codigo);
    await ate(() => tv.souDono || ps[0].pub.fase === 'fim', 'a TV assumiu');
    await ate(() => [...ps, tv].every((p) => p.pub?.fase === 'fim'), 'fim', 20000);
    robos.forEach(clearInterval);
    assert.deepEqual(voltas, []);
    [...ps, tv].forEach((p) => p.encerrar());
  }
});

test('sala da TV: quem ficou longe entra de novo, quem foi tirado não, e sem ninguém ela espera', async () => {
  const rede = novaRede(), tv = aparelho(rede), a = aparelho(rede), b = aparelho(rede);
  tv.assistir();
  await a.entrar('Ana', tv.codigo);
  await ate(() => a.tela === 'sala', 'Ana na sala');
  await b.entrar('Bia', tv.codigo);
  await ate(() => b.tela === 'sala', 'Bia na sala');
  b.canal.mudo = true;
  await ate(() => tv.mesa.jogadores.length === 1, 'Bia sumiu da lista');
  b.canal.mudo = false;
  await ate(() => b.tela === 'sala' && tv.mesa.jogadores.length === 2, 'Bia entrou de novo sozinha');
  tv.tirar(b.eu.id);
  await ate(() => b.tela === 'inicio' && b.aviso === 'Você saiu da sala.', 'Bia foi tirada');
  await espera(150);
  assert.equal(tv.mesa.jogadores.length, 1);
  tv.comecar();
  await ate(() => a.priv && tv.tela === 'jogo', 'jogo contra robôs na TV');
  a.sair();
  await ate(() => tv.tela === 'sala' && !tv.mesa.jogadores.length, 'a TV volta a esperar');
  const c = aparelho(rede);
  await c.entrar('Caio', tv.codigo);
  await ate(() => c.tela === 'sala' && tv.mesa.jogadores.length === 1, 'outra pessoa entra');
  [c, tv].forEach((p) => p.encerrar());
});

test('quem demora não trava a mesa, e o app não acusa por ninguém', async () => {
  const rede = novaRede();
  const ps = await mesaPronta(rede, 3);
  for (const p of ps) Object.assign(p.T, { rolar: 40, andar: 40, palpite: 40, mostrar: 40, agir: 40 });
  ps[0].comecar();
  await ate(() => ps[0].pub.rodada >= 4, 'rodadas passam sozinhas', 15000);
  assert.ok(!ps[0].pub.historia.some((h) => h.t === 'acusacao'));
  ps.forEach((p) => p.encerrar());
});

test('quem demora sabendo a resposta não acusa sem querer: o app só rola o dado', async () => {
  const rede = novaRede(), ps = await mesaPronta(rede, 3), dono = ps[0];
  dono.comecar();
  await ate(() => ps.every((p) => p.priv), 'mãos');
  // Ninguém tinha as três do envelope: quem deu esse palpite já sabe tudo.
  const e = dono.completo, id = R.deQuem(e), outros = e.jogadores.map((j) => j.id).filter((x) => x !== id);
  e.historia.push({ t: 'palpite', de: id, ...e.solucao, passaram: outros, mostrou: null });
  assert.equal(pensar(R.publico(e), R.privado(e, id), id, R.sorteio).t, 'acusar', 'um robô no lugar dela acusaria');
  Object.assign(dono.T, { rolar: 40 });
  dono.mudou();
  await ate(() => dono.pub.fase !== 'rolar', 'o tempo passa e o app joga por ela');
  assert.deepEqual([dono.pub.fase, dono.pub.historia.filter((h) => h.t === 'acusacao').length], ['andar', 0]);
  ps.forEach((p) => p.encerrar());
});

test('sozinho contra robôs, sem internet', async () => {
  const p = new Partida({ abrirCanal: () => assert.fail('não devia usar a rede'), criarCofre, tempos });
  await p.sozinho('Ana', 3);
  p.comecar();
  const r = joga(p);
  await ate(() => p.pub.fase === 'fim', 'fim', 15000);
  clearInterval(r);
  p.encerrar();
});

/** Servidor de mentira: `modo` decide como cada conexão se comporta. */
function falsoWebSocket(modos) {
  const abertas = [];
  globalThis.WebSocket = class {
    constructor() {
      this.readyState = 0;
      this.modo = modos[Math.min(abertas.length, modos.length - 1)];
      abertas.push(this);
      if (this.modo !== 'nunca abre') setTimeout(() => { this.readyState = 1; this.onopen?.(); }, 1);
    }
    send(t) {
      const m = JSON.parse(t);
      const responde = m.event === 'phx_join' ? this.modo !== 'não responde' : this.modo !== 'morre';
      if (m.event !== 'broadcast' && responde) {
        const status = this.modo === 'recusa' ? 'error' : 'ok';
        setTimeout(() => this.onmessage?.({ data: JSON.stringify({ topic: m.topic, event: 'phx_reply', ref: m.ref, payload: { status } }) }), 1);
      }
      if (m.event === 'phx_join') assert.equal(m.join_ref, m.ref);
    }
    close() { this.readyState = 3; } // Uma conexão travada não avisa que fechou.
  };
  return abertas;
}

for (const modo of ['nunca abre', 'não responde', 'recusa', 'morre']) {
  test(`conexão que ${modo}: o jogo tenta de novo sozinho`, async () => {
    const abertas = falsoWebSocket([modo, modo, 'boa']);
    const c = new CanalSupabase('ABCDE', { aoReceber() {}, aoConectar() {} }, { entrada: 60, batida: 25, tentativa: 10 });
    await ate(() => abertas.length >= 3 && c.conectado, 'reconectou', 2000);
    await espera(120);
    assert.equal(abertas.length, 3, 'e fica na conexão boa');
    c.fechar();
  });
}

test('dono cai logo depois de a reserva ficar em silêncio: ela ainda consegue assumir', async () => {
  const rede = novaRede();
  const ps = await mesaPronta(rede, 2);
  ps[0].comecar();
  await ate(() => ps[1].priv, 'mão');
  ps[1].canal.mudo = true;
  await ate(() => !ps[0].presente(ps[1].eu.id), 'reserva em silêncio');
  ps[0].mudou();
  assert.equal(ps[0].mesa.reserva, ps[1].eu.id);
  ps[1].canal.mudo = false;
  await ate(() => ps[1].copia, 'recebeu a cópia');
  ps[0].canal.mudo = true;
  clearInterval(ps[0].relogio);
  await ate(() => ps[1].souDono, 'assumiu');
  ps.forEach((p) => p.encerrar());
});

test('dono sem internet não joga pelos robôs sozinho', async () => {
  const rede = novaRede();
  const ps = await mesaPronta(rede, 2);
  ps[0].comecar();
  await ate(() => ps[1].priv, 'mão');
  ps[0].conectado = false;
  const passo = ps[0].completo.passo;
  await espera(150);
  assert.equal(ps[0].completo.passo, passo);
  ps.forEach((p) => p.encerrar());
});

test('placar da noite: conta uma vez por partida, passa para a TV, encerra e recomeça', async () => {
  const rede = novaRede(), [a, b] = await mesaPronta(rede, 2);
  a.comecar();
  await ate(() => b.pub, 'b na partida');
  const caso = a.mesa.caso, acaba = (dono, id, certo) => {
    const e = dono.completo, s = e.solucao;
    const acusa = (x, l) => { e.vez = e.jogadores.findIndex((j) => j.id === x); Object.assign(e, { fase: 'rolar', palpite: null }); assert.ok(R.aplicar(e, x, { t: 'acusar', ...l })); };
    if (certo) acusa(id, s); else for (const j of e.jogadores) if (j.id !== id) acusa(j.id, { ...s, quem: R.SUSPEITOS.find((x) => x.id !== s.quem).id });
    dono.mudou();
  };
  acaba(a, b.eu.id, true);
  a.mudou(); a.mudou(); // Repintar ou reenviar não conta de novo.
  await ate(() => b.mesa.noite?.partidas === 1, 'b vê o placar');
  assert.deepEqual(b.mesa.noite.pontos, { [b.eu.id]: 3 });

  // A TV entra, assume no fim da partida e não conta o mesmo resultado outra vez.
  const tv = aparelho(rede);
  await tv.assistir(a.codigo);
  await ate(() => tv.souDono && !a.souDono, 'a TV assume');
  assert.deepEqual(tv.mesa.noite, { partidas: 1, pontos: { [b.eu.id]: 3 }, fim: false });

  tv.comecar();
  await ate(() => tv.mesa.partida === 2 && a.pub?.fase !== 'fim' && b.pub?.fase !== 'fim', 'segunda partida');
  assert.notEqual(tv.mesa.caso, caso, 'os motivos mudam de uma partida para outra');
  tv.encerrarNoite();
  await espera(100);
  assert.equal(tv.mesa.noite.fim, false, 'não se encerra a noite no meio da partida');
  acaba(tv, a.eu.id, false);
  await ate(() => a.mesa.noite.partidas === 2 && b.mesa.noite.partidas === 2, 'placar da segunda');
  assert.deepEqual(a.mesa.noite.pontos, { [b.eu.id]: 3, [a.eu.id]: 1 });

  a.encerrarNoite();
  await espera(100);
  assert.equal(tv.mesa.noite.fim, false, 'só a TV encerra');
  tv.encerrarNoite();
  await ate(() => a.mesa.noite.fim && b.mesa.noite.fim, 'todos veem o pódio');
  tv.comecar();
  await ate(() => tv.mesa.partida === 3 && b.mesa.partida === 3, 'outra noite');
  assert.deepEqual(b.mesa.noite, { partidas: 0, pontos: {}, fim: false });
  for (const p of [a, b, tv]) p.encerrar();
});

test('sala: mensagem com HTML é descartada, venha aberta ou cifrada', async () => {
  const rede = novaRede(), [a, b] = await mesaPronta(rede, 2), mau = '"><img src=x onerror=alert(1)>';
  const estranho = await criarCofre(), antes = a.mesa.jogadores.length;
  // Um estranho com o código tenta entrar com um id que vira HTML, e nada muda.
  await a.receber({ v: 2, t: 'ficha', de: mau, nome: 'X', pk: estranho.pk, ver: 2 });
  assert.equal(a.mesa.jogadores.length, antes);
  assert.ok(!(mau in a.sinais));
  // Finge ser quem comanda e manda um placar, uma rodada ou uma chave com HTML.
  const falsa = (x) => ({ ...JSON.parse(JSON.stringify(b.mesa)), v: 2, t: 'mesa', de: a.eu.id, epoca: b.mesa.epoca + 1, seq: b.mesa.seq + 1, ...x });
  const mesa = b.mesa;
  for (const x of [{ noite: { partidas: 1, pontos: { [b.eu.id]: mau } } }, { noite: { partidas: 1, pontos: { [mau]: 3 } } }, { pub: { rodada: [mau] } }, { caso: { a: [{ b: mau }] } }]) {
    await b.receber(falsa(x));
    assert.equal(b.mesa, mesa, JSON.stringify(x));
  }
  // Cifrada para o destinatário certo, também não passa.
  const outro = await criarCofre();
  assert.equal(await outro.abrir(estranho.pk, await estranho.fechar(outro.pk, { mao: [mau] })), null);
  assert.deepEqual(await outro.abrir(estranho.pk, await estranho.fechar(outro.pk, { mao: ['zeca'] })), { mao: ['zeca'] });
  for (const p of [a, b]) p.encerrar();
});

test('sala: nome com sinais continua valendo', async () => {
  const rede = novaRede(), a = aparelho(rede), b = aparelho(rede);
  await a.criar("Joana D'Arc");
  await b.entrar('Zé & <Bia>', a.codigo);
  await ate(() => b.tela === 'sala' && a.mesa.jogadores.length === 2, 'entrou');
  assert.deepEqual(b.mesa.jogadores.map((j) => j.nome), ["Joana D'Arc", 'Zé & <Bia>']);
  assert.ok(!confiavel({ nome: 'x'.repeat(41) }) && !confiavel({ nome: ['<b>'] }));
  for (const p of [a, b]) p.encerrar();
});

/** Uma TV que conta cada jogada em cenas, como a página faz. */
async function mesaComNarrador(rede, n) {
  const tv = new Partida({ abrirCanal: (c, o) => rede.abrir(c, o), criarCofre, apresenta: true, tempos: { ...tempos, robo: 40, cena: 100000, reacao: 50 } });
  tv.assistir();
  await ate(() => tv.souDono, 'a TV abriu a sala');
  const ps = Array.from({ length: n }, () => aparelho(rede));
  for (const p of ps) p.T.cena = 100000;
  for (const [i, p] of ps.entries()) await p.entrar(`P${i}`, tv.codigo);
  await ate(() => ps.every((p) => p.tela === 'sala' && p.mesa.jogadores.length === n), 'todos na sala');
  return [tv, ps];
}

test('TV que narra: segura os celulares e o relógio até terminar de contar', async () => {
  const [tv, ps] = await mesaComNarrador(novaRede(), 3);
  tv.comecar();
  await ate(() => ps.every((p) => p.pub), 'começou');
  const eu = ps.find((p) => p.eu.id === p.quemAge());
  assert.ok(ps.every((p) => p.olhandoTv), 'a história do caso');
  assert.ok(!eu.minhaAcao);
  assert.equal(tv.prazo, null);
  eu.jogar({ t: 'rolar' });
  await espera(60);
  assert.equal(tv.pub.fase, 'rolar');
  tv.seguir();
  await ate(() => eu.minhaAcao, 'liberou');
  assert.ok(tv.prazo > Date.now());
  // Rolar e andar não param a mesa.
  eu.jogar({ t: 'rolar' });
  await ate(() => tv.pub.fase === 'andar', 'rolou');
  assert.ok(!tv.mesa.cena);
  // O palpite para, e a resposta também.
  const e = tv.completo;
  e.pos[R.jogador(e, eu.eu.id).quem] = R.LUGARES[0].id;
  e.fase = 'palpite';
  const outro = e.jogadores.find((j) => j.id !== eu.eu.id), c = e.maos[outro.id].find((x) => R.tipoDe(x) === 'quem') ?? R.SUSPEITOS[0].id;
  assert.ok(R.aplicar(e, eu.eu.id, { t: 'palpite', quem: c, objeto: R.OBJETOS[0].id }));
  tv.mudou();
  await ate(() => ps.every((p) => p.olhandoTv), 'palpite contado');
  tv.seguir();
  await ate(() => ps.every((p) => !p.olhandoTv), 'liberou de novo');
  if (tv.pub.fase === 'mostrar') {
    const quem = ps.find((p) => p.eu.id === p.quemAge());
    quem.jogar({ t: 'mostrar', carta: quem.priv.mostrar[0] });
    await ate(() => tv.pub.fase === 'agir', 'mostrou');
    assert.ok(tv.mesa.cena);
  }
  for (const p of [tv, ...ps]) p.encerrar(null);
});

test('TV que narra: os robôs esperam a cena, e uma TV travada não prende a partida', async () => {
  const [tv, [eu]] = await mesaComNarrador(novaRede(), 1);
  tv.comecar();
  const e = tv.completo;
  e.vez = e.jogadores.findIndex((j) => j.robo);
  tv.mudou();
  await espera(200);
  assert.equal(tv.pub.fase, 'rolar', 'o robô esperou');
  tv.T.cena = 50; // A página não avisou que terminou.
  await ate(() => tv.pub.fase !== 'rolar', 'o robô seguiu');
  // Se a TV some, quem assume não fica preso na cena dela.
  tv.T.cena = 100000;
  await ate(() => tv.mesa.cena || tv.pub.fase === 'fim' || eu.quemAge() === eu.eu.id, 'andou');
  tv.encerrar(null);
  await ate(() => eu.souDono, 'o celular assumiu', 8000);
  assert.ok(!eu.olhandoTv && !eu.mesa.cena);
  eu.encerrar(null);
});

test('TV e reações: chegam a todos, uma de cada vez, só de quem está na mesa e só as da lista', async () => {
  const rede = novaRede(), [tv, ps] = await mesaComNarrador(rede, 2), viu = [];
  tv.aoReagir = (id, qual) => viu.push([id, qual]);
  const outro = [];
  ps[1].aoReagir = (id, qual) => outro.push([id, qual]);
  ps[0].T.reacao = 0;
  assert.ok(ps[0].reagir('riso'));
  ps[0].reagir('susto');
  await ate(() => viu.length, 'chegou');
  await espera(30);
  assert.deepEqual(viu, [[ps[0].eu.id, 'riso']], 'a segunda veio cedo demais');
  assert.deepEqual(outro, viu, 'o outro celular também vê, mesmo com a TV');
  assert.ok(!ps[1].reagir('<img src=x>'));
  await espera(60);
  const intruso = rede.abrir(tv.codigo, { aoReceber() {}, aoConectar() {} });
  intruso.enviar({ v: 1, t: 'reacao', de: 'ninguem', qual: 'riso' });
  intruso.enviar({ v: 1, t: 'reacao', de: ps[1].eu.id, qual: 'constructor' });
  await espera(30);
  assert.equal(viu.length, 1);
  assert.ok(ps[1].reagir('raiva'));
  await ate(() => viu.length === 2, 'a do outro');
  for (const p of [tv, ...ps]) p.encerrar(null);
});
