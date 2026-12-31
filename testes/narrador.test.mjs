import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as R from '../docs/regras.js';
import { VERSOES } from '../docs/casos.js';
import { criarPalco, foto, novidades } from '../docs/narrador.js';
import { VOZES } from '../docs/vozes/indice.js';
import { FALAS as NA_ESTACAO } from '../docs/vozes/estacao.js';
import { usarCenario } from '../docs/cenario.js';
import * as roteiro from '../arte/falas.mjs';
import { criarVoz } from '../docs/voz.js';
import { pensar } from '../docs/robo.js';

const jogadores = (n) => R.SUSPEITOS.slice(0, n).map((s) => ({ id: `j-${s.id}`, nome: s.nome, quem: s.id }));
const mesaDe = (e, mais = {}) => ({ sala: 's', partida: 1, pub: R.publico(e), ...mais });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

test('narrador: numa partida inteira, cada palpite, resposta e acusação é contado uma vez, em ordem', () => {
  for (let k = 0; k < 40; k++) {
    const e = R.novaPartida(jogadores(3 + (k % 6)));
    let antes = null;
    const contou = [];
    const olhar = () => { const m = mesaDe(e); contou.push(...novidades(antes, m)); antes = foto(m); };
    olhar();
    assert.deepEqual(contou.map((x) => x.t), ['caso', 'vez']);
    for (let i = 0; i < 4000 && e.fase !== 'fim'; i++) {
      const id = R.deQuem(e);
      assert.ok(R.aplicar(e, id, pensar(R.publico(e), R.privado(e, id), id, R.sorteio)));
      olhar();
    }
    assert.equal(e.fase, 'fim');
    assert.equal(contou[contou.length - 1].t, 'fim');
    const palpites = e.historia.filter((h) => h.t === 'palpite');
    const trio = (h) => [h.de, h.quem, h.objeto, h.lugar].join();
    assert.deepEqual(contou.filter((x) => x.t === 'palpite').map((x) => trio(x.h)), palpites.map(trio));
    assert.equal(contou.filter((x) => x.t === 'mostrou').length, palpites.filter((h) => h.mostrou).length);
    assert.equal(contou.filter((x) => x.t === 'acusacao').length, e.historia.length - palpites.length);
    // Só se conta o que todos podem saber.
    assert.ok(contou.every((x) => !x.h || !('carta' in x.h)));
  }
});

test('narrador: abrir a TV no meio não repete nada; no fim, mostra o fim', () => {
  const e = R.novaPartida(jogadores(3)), id = R.deQuem(e);
  R.aplicar(e, id, { t: 'rolar' });
  assert.deepEqual(novidades(null, mesaDe(e)), []);
  R.aplicar(e, id, { t: 'ficar' });
  R.aplicar(e, id, { t: 'acusar', ...e.solucao });
  assert.deepEqual(novidades(null, mesaDe(e)), [{ t: 'fim' }]);
  assert.deepEqual(novidades(foto(mesaDe(e)), mesaDe(e, { noite: { fim: true } })), [{ t: 'noite' }]);
});

function palcoDeTeste() {
  const diario = [];
  const palco = criarPalco({
    som: { tocar: (s) => diario.push(`som ${s}`) }, voz: { falar: (f) => { diario.push(`fala ${f}`); return 0.02; }, calar: () => diario.push('cala') },
    por: (c) => diario.push(`cena ${c.t}`), tirar: () => diario.push('tira'), aoLivrar: () => diario.push('livre'),
  });
  return { palco, diario };
}
const cena = (t, mais = {}) => ({ t, batidas: [{ fala: `${t}1` }, { fala: `${t}2` }], ...mais });

test('narrador: uma cena por vez, e os celulares só são liberados no fim da fila', async () => {
  const { palco, diario } = palcoDeTeste();
  palco.contar([cena('a')]);
  palco.contar([cena('b')]);
  assert.ok(palco.ocupado);
  await espera(150);
  assert.deepEqual(diario, ['cena a', 'fala a1', 'fala a2', 'cena b', 'fala b1', 'fala b2', 'tira', 'livre']);
  assert.ok(!palco.ocupado);
});

test('narrador: a cena que fica libera os celulares, sai quando vem a próxima, e o aviso leve some', async () => {
  const { palco, diario } = palcoDeTeste();
  palco.contar([cena('pergunta', { fica: true })]);
  await espera(80);
  assert.ok(palco.coberto && !palco.ocupado);
  assert.equal(diario.pop(), 'livre');
  palco.contar([cena('resposta'), cena('vez', { leve: true })]);
  assert.ok(palco.ocupado);
  await espera(55);
  assert.equal(palco.cena.t, 'vez');
  assert.ok(!palco.ocupado && !palco.coberto);
  palco.contar([cena('palpite')]);
  assert.equal(palco.cena.t, 'palpite');
});

test('narrador: pular mostra tudo de uma vez e segue', async () => {
  const { palco, diario } = palcoDeTeste();
  let fez = 0;
  palco.contar([{ t: 'fim', fica: true, batidas: [{ dura: 9 }, { dura: 9, faz: () => fez++ }] }]);
  palco.pular();
  assert.equal(fez, 1);
  assert.ok(!palco.ocupado && palco.coberto);
  assert.equal(diario[diario.length - 1], 'livre');
  palco.contar([cena('a', { batidas: [{ dura: 9 }] }), cena('b')]);
  palco.pular();
  assert.equal(palco.cena.t, 'b');
});

test('voz: toda fala que o jogo pode pedir está gravada, e o áudio bate com o índice', () => {
  const s = R.SUSPEITOS.map((x) => x.id), pasta = new URL('../docs/vozes/', import.meta.url), n = VOZES.narrador;
  for (const f of ['caso', 'outra', 'pergunta', 'ninguem.0', 'ninguem.1', 'envelope', 'sobrou', 'noite', 'empate', ...[1, 2, 3, 4, 5, 6].map((x) => `dado.${x}`), ...R.OBJETOS.map((o) => `com.${o.id}`), ...R.LUGARES.map((l) => `em.${l.id}`)]) assert.ok(n[f], f);
  for (const x of s) {
    for (const f of [`vez.${x}.0`, `vez.${x}.1`, ...['acha', 'quem', 'mostre', 'mostrou', 'acusa', 'errou', 'venceu', 'restou', 'nome'].map((t) => `${t}.${x}`)]) assert.ok(n[f], f);
    for (const y of s) assert.ok(n[`acusou.${x}.${y}`], `${x} acusou ${y}`);
    for (const o of R.OBJETOS) assert.ok(n[`fez.${x}.${o.id}`]);
    for (let v = 0; v < VERSOES; v++) assert.ok(n[`motivo.${x}.${v}`]);
  }
  assert.deepEqual(readdirSync(pasta).sort(), ['estacao.js', 'estacao.mp3', 'indice.js', 'narrador.mp3']);
  for (const [arquivo, falas] of [['narrador', n], ['estacao', NA_ESTACAO]]) {
    const mp3 = readFileSync(new URL(`${arquivo}.mp3`, pasta));
    let fim = 0;
    for (const [f, [ini, tam, dura]] of Object.entries(falas)) {
      assert.equal(ini, fim, f);
      assert.equal(mp3[ini], 0xff, `${f} começa num quadro de mp3`);
      assert.ok(dura > 0.25 && dura < 12, `${f}: ${dura} s`);
      fim = ini + tam;
    }
    assert.equal(fim, mp3.length);
  }
  // Na estação, toda fala com texto diferente do barco tem gravação própria.
  assert.deepEqual(Object.keys(NA_ESTACAO), Object.keys(roteiro.FALAS_ESTACAO));
  assert.deepEqual(Object.keys(n), Object.keys(roteiro.FALAS));
  for (const [f, texto] of Object.entries(roteiro.falas('estacao'))) assert.ok(f in NA_ESTACAO || !/Coronel|barco|vapor|remo,|faca de peixe|Comando|Mirante|Palco|Camarotes|Farmácia|Cozinha|Porão|Máquinas/.test(texto), `${f}: ${texto}`);
});

test('voz: na estação toca a gravação dela, e o que é igual vem do barco', async () => {
  const pedidos = [], tocou = [];
  const voz = criarVoz({ clipe: (b, aoTocar) => { tocou.push(b.byteLength); aoTocar(() => {}); } }, async (x) => { pedidos.push(x.arquivo); return new ArrayBuffer(4e6); });
  voz.preparar();
  assert.deepEqual(pedidos, ['narrador'], 'no barco, só baixa o do barco');
  try {
    usarCenario('estacao');
    voz.preparar();
    voz.preparar();
    assert.deepEqual(pedidos, ['narrador', 'estacao']);
    await espera(5);
    voz.falar('em.cozinha');
    await espera(20);
    voz.calar();
    voz.falar('acha.tico');
    await espera(20);
    voz.calar();
    assert.deepEqual(tocou, [NA_ESTACAO['em.cozinha'][1], VOZES.narrador['acha.tico'][1]]);
  } finally { usarCenario('barco'); }
});

test('voz: uma fala espera a outra, e calar interrompe', async () => {
  const tocou = [], cortou = [];
  const voz = criarVoz({ clipe: (b, aoTocar) => { tocou.push(b.byteLength); aoTocar(() => cortou.push(b.byteLength)); } }, async () => new ArrayBuffer(4e6));
  voz.preparar();
  await espera(5);
  const a = voz.falar('com.rede'), b = voz.falar('com.serrote');
  assert.ok(Math.abs(a - VOZES.narrador['com.rede'][2]) < 0.05);
  assert.ok(Math.abs(b - a - VOZES.narrador['com.serrote'][2]) < 0.05);
  await espera(20);
  assert.deepEqual(tocou, [VOZES.narrador['com.rede'][1]]);
  voz.calar();
  assert.deepEqual(cortou, tocou);
  await espera(a * 1000 + 50);
  assert.equal(tocou.length, 1, 'a segunda não toca depois de calar');
  assert.equal(voz.falar('não existe'), 0);
});
