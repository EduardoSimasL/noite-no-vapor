import test from 'node:test';
import assert from 'node:assert/strict';
import { Partida } from '../docs/partida.js';
import { CanalSupabase, criarCofre } from '../docs/rede.js';
import * as R from '../docs/regras.js';
import { pensar } from '../docs/robo.js';

const tempos = {
  batida: 60, tique: 15, robo: 1, ausente: 260, assumir: 330, entrar: 500, vaga: 60, atraso: 60,
  rolar: 5000, andar: 5000, palpite: 5000, mostrar: 5000, agir: 5000, semSinal: 80,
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
  await ate(() => tv.tela === 'sala' && ps.every((p) => p.temTv), 'TV na sala');
  ps[0].comecar();
  await ate(() => [...ps, tv].every((p) => p.tela === 'jogo'), 'jogo aberto');
  await ate(() => ps.every((p) => p.priv), 'mãos entregues');
  assert.equal(tv.priv, null);
  const e = ps[0].completo;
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
  await ate(() => tv.tela === 'sala', 'TV na sala');
  ps[0].comecar();
  await ate(() => ps.every((p) => p.priv) && tv.tela === 'jogo', 'mãos entregues');
  const robos = ps.map(joga);
  await ate(() => [...ps, tv].every((p) => p.pub?.fase === 'fim'), 'fim em todas as telas', 25000);
  robos.forEach(clearInterval);
  assert.deepEqual(tv.pub.solucao, ps[0].completo.solucao);
  [...ps, tv].forEach((p) => p.encerrar());
});

test('a TV abre primeiro, e o primeiro celular que entra no código dela organiza', async () => {
  const rede = novaRede(), tv = aparelho(rede);
  tv.assistir();
  assert.equal(tv.tela, 'vaga');
  await espera(20);
  const a = aparelho(rede), b = aparelho(rede);
  await Promise.all([a.entrar('Ana', tv.codigo), b.entrar('Bia', tv.codigo)]);
  await ate(() => [a, b, tv].every((p) => p.tela === 'sala' && p.mesa.jogadores.length === 2), 'os três na mesma sala');
  assert.equal(a.mesa.sala, b.mesa.sala);
  assert.ok(a.temTv && b.temTv, 'os celulares já sabem da TV');
  assert.equal([a, b].filter((p) => p.souDono).length, 1);
  [a, b, tv].forEach((p) => p.encerrar());
});

test('dois celulares abrem a mesma sala no mesmo instante: todos acabam juntos', async () => {
  for (let k = 0; k < 6; k++) {
    const rede = novaRede(), tv = aparelho(rede), [a, b, c] = [1, 2, 3].map(() => aparelho(rede));
    tv.assistir('ABCDE');
    await Promise.all([a.criar('Ana', 'ABCDE'), b.criar('Bia', 'ABCDE'), c.entrar('Caio', 'ABCDE')]);
    const todos = [a, b, c, tv];
    await ate(() => todos.every((p) => p.tela === 'sala' && p.mesa.jogadores.length === 3 && p.mesa.sala === todos[0].mesa.sala), `juntos: ${[a, b, c].map((p) => p.aviso)}`);
    assert.equal([a, b, c].filter((p) => p.souDono).length, 1);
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

test('o celular da mesa recarrega e não esquece que a TV está ligada', async () => {
  const rede = novaRede(), dados = {}, memoria = { gravar: (v) => { dados.v = v && JSON.stringify(v); }, ler: () => (dados.v ? JSON.parse(dados.v) : null), apagar: () => { dados.v = null; } };
  const a = aparelho(rede, memoria), tv = aparelho(rede);
  await a.criar('Ana');
  tv.assistir(a.codigo);
  await ate(() => a.temTv && tv.tela === 'sala', 'TV na sala');
  a.comecar();
  await ate(() => a.priv && tv.tela === 'jogo', 'jogo aberto');
  // Recarregar a página corta tudo de repente, sem despedida e sem apagar nada.
  const antes = dados.v;
  a.encerrar();
  dados.v = antes;
  const de = aparelho(rede, memoria), visto = [];
  de.aoMudar = () => { if (de.mesa) visto.push(de.temTv); };
  await de.retomar();
  await ate(() => de.conectado && de.souDono, 'voltou');
  await espera(200);
  assert.ok(visto.length > 0 && visto.every(Boolean), `esqueceu a TV: ${visto}`);
  tv.encerrar();
  await ate(() => !de.temTv, 'percebe quando a TV some de verdade');
  de.encerrar();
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
