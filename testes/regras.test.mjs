import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../docs/regras.js';
import * as T from '../docs/tabuleiro.js';
import { deduzir, pensar } from '../docs/robo.js';

const mesa = (n) => R.SUSPEITOS.slice(0, n).map((s, i) => ({ id: `j${i}`, nome: `J${i}`, quem: s.id, robo: true }));

test('tabuleiro: tudo ligado, sempre dá para andar, e os dois desenhos cabem na tela', () => {
  for (const no in T.VIZINHOS) {
    for (const l of T.LUGARES) if (l.id !== no) assert.ok(T.rotas(no).dist[l.id] <= 8, `${no} -> ${l.id}`);
    assert.ok(T.alcance(no, 1).length > 0);
  }
  for (const deitado of [false, true]) for (const cenario of ['barco', 'estacao']) {
    const m = T.medidas(deitado, cenario), nos = Object.keys(T.VIZINHOS).filter((n) => !T.ehLugar(n)).map(m.ponto);
    for (const q of nos) {
      assert.ok(q.x > 20 && q.x < m.L - 20 && q.y > 20 && q.y < m.A - 20);
      for (const o of nos) if (o !== q) assert.ok(Math.hypot(o.x - q.x, o.y - q.y) > 48, 'lanternas longe o bastante para o dedo');
      for (const l of T.LUGARES) { const r = m.comodo(l.id); assert.ok(q.x < r.x || q.x > r.x + r.l || q.y < r.y || q.y > r.y + r.a); }
    }
    // Porta alinhada com a lanterna, para o caminho sair reto.
    for (const [l, n] of T.PORTAS) { const r = m.comodo(l), q = m.ponto(n); assert.ok(Math.abs(q.x - r.x - r.l / 2) < 1 || Math.abs(q.y - r.y - r.a / 2) < 1, `${cenario}: ${l}`); }
    // Os cômodos cabem no desenho e não se sobrepõem.
    const salas = T.LUGARES.map((l) => m.comodo(l.id));
    for (const [i, r] of salas.entries()) {
      assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.l <= m.L && r.y + r.a <= m.A);
      for (const o of salas.slice(i + 1)) assert.ok(r.x + r.l <= o.x || o.x + o.l <= r.x || r.y + r.a <= o.y || o.y + o.a <= r.y);
    }
  }
});

test('cartas: 19 na mão ou na mesa, 3 no envelope, nenhuma repetida', () => {
  for (let n = 3; n <= R.MAX_JOGADORES; n++) for (let k = 0; k < 200; k++) {
    const e = R.novaPartida(mesa(n));
    const todas = [...Object.values(e.maos).flat(), ...e.mesa, ...Object.values(e.solucao)];
    assert.equal(new Set(todas).size, 22);
    assert.equal(todas.length, 22);
    const tam = Object.values(e.maos).map((m) => m.length);
    assert.ok(Math.max(...tam) - Math.min(...tam) <= 1);
    assert.ok(Math.min(...tam) >= 2, 'ninguém começa com menos de duas cartas');
    const saidas = R.SUSPEITOS.map((s) => e.pos[s.id]);
    assert.ok(saidas.every(Boolean) && new Set(saidas).size === R.SUSPEITOS.length, 'cada um sai de um lugar');
  }
});

for (let n = 3; n <= R.MAX_JOGADORES; n++) {
  test(`partidas inteiras de robôs, mesa de ${n}: sempre acabam, dedução nunca contradiz a verdade`, () => {
    let turnos = 0, palpites = 0, erradas = 0;
    const N = 400, vit = {};
    for (let k = 0; k < N; k++) {
      const e = R.novaPartida(mesa(n));
      let lances = 0;
      while (e.fase !== 'fim') {
        const id = R.deQuem(e), pub = R.publico(e), priv = R.privado(e, id);
        const d = deduzir({ ...pub, historia: e.historia }, priv, id);
        for (const t in d.envelope) assert.equal(d.envelope[t], e.solucao[t]);
        for (const c in d.sabe) for (const j in d.sabe[c]) assert.equal(d.sabe[c][j], e.maos[j].includes(c));
        const antes = e.passo;
        assert.ok(R.aplicar(e, id, pensar(pub, priv, id, R.sorteio)), JSON.stringify([e.fase, id]));
        assert.equal(e.passo, antes + 1);
        assert.ok(++lances < 3000, 'não acaba');
      }
      turnos += e.rodada; palpites += e.historia.filter((h) => h.t === 'palpite').length;
      erradas += e.historia.filter((h) => h.t === 'acusacao' && !h.certo).length;
      vit[e.vencedor] = (vit[e.vencedor] ?? 0) + 1;
    }
    assert.equal(erradas, 0);
    console.log(`${n} jogadores: ${(turnos / N).toFixed(1)} rodadas, ${(palpites / N).toFixed(1)} palpites; vitórias ${Object.values(vit).join('/')}`);
  });
}

test('a vista pública e a privada não vazam segredo', () => {
  const e = R.novaPartida(mesa(4));
  const pub = R.publico(e);
  assert.ok(!('solucao' in pub) && !('maos' in pub) && !('vistos' in pub));
  assert.ok(!('solucao' in R.privado(e, 'j0')));
  // Durante "mostrar", o público sabe quem responde, mas não quais cartas ele tem.
  while (e.fase !== 'mostrar') {
    const id = R.deQuem(e);
    R.aplicar(e, id, pensar(R.publico(e), R.privado(e, id), id, R.sorteio, { acusa: false }));
  }
  const txt = JSON.stringify(R.publico(e));
  assert.ok(!txt.includes('"mostrar":['));
  const c = R.privado(e, e.palpite.responde).mostrar[0];
  R.aplicar(e, e.palpite.responde, { t: 'mostrar', carta: c });
  assert.ok(!('ultimaVista' in R.publico(e)));
  assert.equal(R.privado(e, R.daVez(e).id).ultima.carta, c);
});

test('lances fora de hora ou de outro jogador são recusados', () => {
  const e = R.novaPartida(mesa(3));
  const vez = R.deQuem(e), outro = e.jogadores.find((j) => j.id !== vez).id;
  assert.equal(R.aplicar(e, outro, { t: 'rolar' }), false);
  assert.equal(R.aplicar(e, vez, { t: 'andar', para: 'palco' }), false);
  assert.equal(R.aplicar(e, vez, { t: 'ficar' }), false);
  assert.ok(R.aplicar(e, vez, { t: 'rolar' }));
  assert.equal(R.aplicar(e, vez, { t: 'andar', para: 'lua' }), false);
  assert.equal(R.aplicar(e, vez, { t: 'acusar', quem: 'tico', objeto: 'rede', lugar: 'palco' }), false);
});

test('acusação errada tira da vez, mas a pessoa continua mostrando cartas', () => {
  const e = R.novaPartida(mesa(3));
  const vez = R.deQuem(e);
  const errado = R.SUSPEITOS.find((s) => s.id !== e.solucao.quem).id;
  assert.ok(R.aplicar(e, vez, { t: 'acusar', ...e.solucao, quem: errado }));
  assert.ok(R.jogador(e, vez).fora);
  assert.notEqual(R.deQuem(e), vez);
  assert.deepEqual(R.privado(e, vez).solucao, e.solucao);
  let respondeu = false;
  for (let i = 0; i < 400 && e.fase !== 'fim' && !respondeu; i++) {
    const id = R.deQuem(e);
    if (e.fase === 'mostrar' && id === vez) respondeu = true; else assert.notEqual(id, vez);
    R.aplicar(e, id, pensar(R.publico(e), R.privado(e, id), id, R.sorteio, { acusa: false }));
  }
  assert.ok(respondeu);
});

test('se só sobra um, ele vence', () => {
  const e = R.novaPartida(mesa(3));
  for (let i = 0; i < 2; i++) {
    const errado = R.OBJETOS.find((s) => s.id !== e.solucao.objeto).id;
    R.aplicar(e, R.deQuem(e), { t: 'acusar', ...e.solucao, objeto: errado });
  }
  assert.equal(e.fase, 'fim');
  assert.ok(!R.jogador(e, e.vencedor).fora);
});

test('dado: um só, de 1 a 6, e todas as faces saem por igual', () => {
  const vezes = Array(7).fill(0), N = 12000;
  for (let i = 0; i < N; i++) {
    const e = R.novaPartida(mesa(3));
    R.aplicar(e, R.deQuem(e), { t: 'rolar' });
    vezes[e.dado]++;
    assert.equal(R.publico(e).dado, e.dado);
  }
  assert.equal(vezes[0], 0);
  for (let n = 1; n <= 6; n++) assert.ok(Math.abs(vezes[n] / N - 1 / 6) < 0.02, `${n}: ${vezes[n]}`);
});
