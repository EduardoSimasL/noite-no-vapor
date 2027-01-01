import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as R from '../docs/regras.js';
import { VERSOES } from '../docs/casos.js';
import { criarPalco, foto, novidades } from '../docs/narrador.js';
import { FALAS as NO_BARCO, ARQUIVO as DO_BARCO } from '../docs/vozes/barco.js';
import { FALAS as NA_ESTACAO, ARQUIVO as DA_ESTACAO } from '../docs/vozes/estacao.js';
import { NOMES } from '../docs/vozes/nomes.js';
import { acharNome, chaveDoNome } from '../docs/nomes.js';
import { NOMES_ROBOS } from '../docs/partida.js';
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

/** O que o índice diz e o que o arquivo tem: cada fala começa num quadro de mp3 e emenda na anterior. */
function conferir(mp3, falas) {
  let fim = 0;
  for (const [f, ini, tam, dura] of falas) {
    assert.equal(ini, fim, f);
    assert.equal(mp3[ini], 0xff, `${f} começa num quadro de mp3`);
    assert.ok(dura > 0.2 && dura < 13, `${f}: ${dura} s`);
    fim = ini + tam;
  }
  assert.equal(fim, mp3.length);
}

test('voz: toda fala que o jogo pode pedir está gravada, e o áudio bate com o índice', () => {
  const pasta = new URL('../docs/vozes/', import.meta.url), s = R.SUSPEITOS.map((x) => x.id);
  const soltas = ['caso', 'outra', 'pergunta', 'ninguem.0', 'ninguem.1', 'agora', 'mostre', 'mostrou', 'palpite', 'acusa', 'errou', 'envelope', 'venceu', 'sobrou', 'noite', 'empate', ...[1, 2, 3, 4, 5, 6].map((x) => `dado.${x}`)];
  for (const f of [...soltas, ...R.OBJETOS.flatMap((o) => [`com.${o.id}`, `fez.${o.id}`]), ...R.LUGARES.map((l) => `em.${l.id}`), ...s.flatMap((x) => [`quem.${x}`, `foi.${x}`, `culpa.${x}`, ...Array.from({ length: VERSOES }, (_, v) => `motivo.${x}.${v}`)])]) assert.ok(NO_BARCO[f], f);
  // O que app.js pede também não pode ter sobrado de um roteiro antigo.
  const app = readFileSync(new URL('../docs/app.js', import.meta.url), 'utf8');
  for (const [, f] of app.matchAll(/fala: '([a-z]+)'/g)) assert.ok(NO_BARCO[f] || ['nome', 'vez', 'acha'].includes(f), f);
  assert.deepEqual(readdirSync(pasta).sort(), ['barco.js', DO_BARCO, 'estacao.js', DA_ESTACAO, 'nomes', 'nomes.js'].sort());
  for (const [arquivo, falas] of [[DO_BARCO, NO_BARCO], [DA_ESTACAO, NA_ESTACAO]]) conferir(readFileSync(new URL(arquivo, pasta)), Object.entries(falas).map(([f, x]) => [f, ...x]));
  // Na estação, toda fala com texto diferente do barco tem gravação própria.
  const { barco, estacao } = roteiro.livros();
  assert.deepEqual(Object.keys(NO_BARCO), Object.keys(barco));
  assert.deepEqual(Object.keys(NA_ESTACAO), Object.keys(estacao));
  for (const [f, texto] of Object.entries({ ...barco, ...estacao })) assert.ok(f in NA_ESTACAO || !/Coronel|barco|vapor|remo,|faca de peixe|Comando|Mirante|Palco|Camarotes|Farmácia|Cozinha|Porão|Máquinas/.test(texto), `${f}: ${texto}`);
});

test('voz: os nomes gravados batem com a lista, e todo robô e personagem tem o seu', () => {
  const pasta = new URL('../docs/vozes/nomes/', import.meta.url);
  assert.deepEqual(Object.keys(NOMES), roteiro.NOMES.map(chaveDoNome));
  assert.deepEqual(readdirSync(pasta).sort(), Object.keys(NOMES).map((k) => `${k}.mp3`).sort());
  for (const [k, [, a, x, b, y, c, z]] of Object.entries(NOMES)) conferir(readFileSync(new URL(`${k}.mp3`, pasta)), [[k, 0, a, x], [k, a, b, y], [k, a + b, c, z]]);
  for (const n of [...NOMES_ROBOS, ...R.SUSPEITOS.map((s) => s.nome), 'Detetive']) assert.ok(acharNome(n, NOMES), n);
});

test('voz: o nome digitado acha a gravação pelo som, com apelido, sobrenome e tratamento', () => {
  for (const [digitado, gravado] of [['Thiago', 'Tiago'], ['MATHEUS', 'Mateus'], ['Eduuu', 'Edu'], ['Edu Simas', 'Edu'], ['ju 🎉', 'Ju'], ['Tia Lu', 'Lu'], ['Luiz', 'Luís'], ['Nathália', 'Natália'], ['Jhonatan', 'Jonatan'], ['Rachel', 'Raquel'], ['Kaio', 'Caio'], ['Izabella', 'Isabela'], ['Phelipe', 'Felipe'], ['ana clara', 'Ana Clara'], ['Ana Souza', 'Ana'], ['Vô', 'Vô'], ['Vó', 'Vó'], ['Jo', 'Jô'], ['Robô Pacu', 'Pacu'], ['Mateus_10', 'Mateus']]) assert.equal(acharNome(digitado, NOMES), chaveDoNome(gravado), digitado);
  for (const estranho of ['', '  ', '123', '🎉', 'Xyzk', 'toString', 'constructor', '__proto__']) assert.equal(acharNome(estranho, NOMES), null, estranho);
});

function vozDeTeste(aparelho = () => null) {
  const pedidos = [], tocou = [], cortou = [];
  const som = { clipe: (b, aoTocar) => { tocou.push(b.byteLength); aoTocar(() => cortou.push(b.byteLength)); } };
  return { pedidos, tocou, cortou, voz: criarVoz(som, async (x) => { pedidos.push(x); return new ArrayBuffer(4e6); }, aparelho) };
}

test('voz: na estação toca a gravação dela, e o que é igual vem do barco', async () => {
  const { voz, pedidos, tocou } = vozDeTeste();
  voz.preparar();
  assert.deepEqual(pedidos, [DO_BARCO], 'no barco, só baixa o do barco');
  try {
    usarCenario('estacao');
    voz.preparar();
    voz.preparar();
    assert.deepEqual(pedidos, [DO_BARCO, DA_ESTACAO]);
    await espera(5);
    for (const f of ['em.cozinha', 'foi.tico']) { voz.falar(f); await espera(20); voz.calar(); }
    assert.deepEqual(tocou, [NA_ESTACAO['em.cozinha'][1], NO_BARCO['foi.tico'][1]]);
  } finally { usarCenario('barco'); }
});

test('voz: diz o nome que a pessoa digitou, e só baixa o de quem está na sala', async () => {
  const { voz, pedidos, tocou } = vozDeTeste(), edu = { nome: 'Edu Simas', quem: 'tico' };
  voz.preparar([edu, { nome: 'Xyzk', quem: 'nina' }, { nome: 'Robô Pacu', quem: 'zeca' }]);
  assert.deepEqual(pedidos, [DO_BARCO, `nomes/edu.mp3?${NOMES.edu[0]}`, `nomes/${chaveDoNome('Pacu')}.mp3?${NOMES[chaveDoNome('Pacu')][0]}`]);
  await espera(5);
  const { edu: [, a, x, b, y, c, z] } = NOMES;
  for (const [f, tam, dura] of [['nome', a, x], ['vez', b, y], ['acha', c, z]]) {
    assert.ok(Math.abs(voz.falar(f, 0, edu) - dura) < 0.05, f);
    await espera(10);
    voz.calar();
    assert.equal(tocou.pop(), tam, f);
  }
});

test('voz: nome sem gravação é dito pelo aparelho; sem voz no aparelho, entra o personagem', async () => {
  const alguem = { nome: 'Xyzk', quem: 'nina' }, { voz, tocou } = vozDeTeste();
  voz.preparar([alguem]);
  await espera(5);
  const ate = voz.falar('vez', 0, alguem), certo = NO_BARCO.agora[2] + NO_BARCO['quem.nina'][2];
  assert.ok(Math.abs(ate - certo) < 0.05);
  await espera(ate * 1000 + 30);
  assert.deepEqual(tocou, [NO_BARCO.agora[1], NO_BARCO['quem.nina'][1]]);
  const comVoz = vozDeTeste(() => ({ lang: 'pt-BR' }));
  assert.ok(comVoz.voz.falar('vez', 0, alguem) > 0.8);
  await espera(20);
  assert.deepEqual(comVoz.tocou, [], 'não toca a gravação do personagem por cima');
});

test('voz: uma fala espera a outra, e calar interrompe', async () => {
  const { voz, tocou, cortou } = vozDeTeste();
  voz.preparar();
  await espera(5);
  const a = voz.falar('com.rede'), b = voz.falar('com.serrote');
  assert.ok(Math.abs(a - NO_BARCO['com.rede'][2]) < 0.05);
  assert.ok(Math.abs(b - a - NO_BARCO['com.serrote'][2]) < 0.05);
  await espera(20);
  assert.deepEqual(tocou, [NO_BARCO['com.rede'][1]]);
  voz.calar();
  assert.deepEqual(cortou, tocou);
  await espera(a * 1000 + 50);
  assert.equal(tocou.length, 1, 'a segunda não toca depois de calar');
  assert.equal(voz.falar('não existe'), 0);
});
