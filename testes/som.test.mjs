import test from 'node:test';
import assert from 'node:assert/strict';
import { criarSom } from '../docs/som.js';

/** Um navegador de mentira, só com o que o som usa. */
function navegador({ sessao }) {
  const ouve = {}, no = () => new Proxy(function () {}, { get: (_, k) => (k === 'value' ? 0 : no()), set: () => true, apply: () => no() });
  const criados = [];
  class Ctx {
    constructor() { this.state = 'suspended'; this.tipoAoNascer = sessao?.type; criados.push(this); }
    createGain() { return no(); }
    createDynamicsCompressor() { return no(); }
    createBuffer() { return { getChannelData: () => new Float32Array(4) }; }
    get sampleRate() { return 44100; }
    async resume() { this.state = 'running'; }
    async suspend() { this.state = 'suspended'; }
  }
  globalThis.window = { AudioContext: Ctx };
  globalThis.document = { hidden: false, addEventListener: (e, f) => (ouve[e] ??= []).push(f) };
  Object.defineProperty(globalThis, 'navigator', { value: sessao ? { audioSession: sessao } : {}, configurable: true });
  return { criados, dispara: (e) => ouve[e]?.forEach((f) => f()) };
}

test('iPhone: toca no silencioso, convive com a música quando mudo e se cala fora da tela', () => {
  const sessao = { type: 'auto' }, n = navegador({ sessao }), som = criarSom({ aoMudar() {} });
  assert.equal(sessao.type, 'auto', 'não mexe em nada antes do primeiro toque');
  n.dispara('touchend');
  assert.equal(n.criados[0].tipoAoNascer, 'playback');
  assert.ok(som.pronto);
  som.mudo = true;
  assert.equal(sessao.type, 'ambient');
  som.mudo = false;
  assert.equal(sessao.type, 'playback');
  document.hidden = true; n.dispara('visibilitychange');
  assert.ok(!som.pronto);
  document.hidden = false; n.dispara('visibilitychange');
  assert.ok(som.pronto);
});

test('iPhone: quem já entrou mudo não pausa a música de ninguém', () => {
  const sessao = { type: 'auto' }, n = navegador({ sessao });
  criarSom({ mudo: true, aoMudar() {} });
  n.dispara('touchend');
  assert.equal(sessao.type, 'ambient');
});

test('outros navegadores: sem esse ajuste, o som funciona como antes', () => {
  const n = navegador({}), som = criarSom({ aoMudar() {} });
  n.dispara('click');
  document.hidden = true; n.dispara('visibilitychange');
  assert.ok(som.pronto);
});
