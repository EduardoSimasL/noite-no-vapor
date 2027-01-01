import test from 'node:test';
import assert from 'node:assert/strict';
import { VERSOES, caso, comoFoi, porque } from '../docs/casos.js';
import { LUGARES, OBJETOS, SUSPEITOS } from '../docs/regras.js';
import { CENARIOS, cenario, usarCenario } from '../docs/cenario.js';
import { barco, figura } from '../docs/arte.js';

for (const c of CENARIOS) test(`toda solução tem história, com motivos diferentes para cada pessoa: ${c.id}`, () => {
  usarCenario(c.id);
  for (const q of SUSPEITOS) {
    const motivos = Array.from({ length: VERSOES }, (_, v) => porque({ quem: q.id }, v));
    assert.equal(new Set(motivos).size, VERSOES);
    for (const o of OBJETOS) for (const l of LUGARES) for (const m of motivos) {
      const texto = `${comoFoi({ quem: q.id, objeto: o.id, lugar: l.id })} ${m}`;
      assert.ok(!/undefined|null/.test(texto) && texto.startsWith(`O ${caso().vitima}`) && / Foi [oa] /.test(texto) && texto.includes(`${q.nome}.`) && texto.includes(o.nome.toLowerCase()) && texto.includes(l.em), texto);
      assert.ok(texto.length < 200, `longo demais para a TV: ${texto}`);
    }
  }
});

test('mesa de uma página antiga, sem versão, também tem motivo', () => {
  assert.ok(porque({ quem: 'zeca' }, undefined));
});

test('cenário: troca nomes, desenhos e história, e volta ao barco sem deixar rastro', () => {
  const tudo = () => [...SUSPEITOS, ...OBJETOS, ...LUGARES], textos = () => JSON.stringify([tudo(), caso(), tudo().map((x) => figura(x.id)), barco(true), barco(false)]);
  usarCenario('barco');
  const ids = tudo().map((x) => x.id), antes = textos();
  usarCenario('estacao');
  assert.deepEqual(tudo().map((x) => x.id), ids, 'os códigos não mudam: a mesma partida vale nos dois');
  const nomes = tudo().map((x) => x.nome), figuras = tudo().map((x) => figura(x.id));
  assert.equal(new Set(nomes).size, nomes.length);
  assert.equal(new Set(figuras).size, figuras.length);
  // Nada do barco aparece na estação.
  const daqui = textos().replaceAll('class=\\"barco\\"', '');
  for (const sobra of ['Coronel', 'barco', 'Remo', 'remo', 'Faca de peixe', 'capitã', 'Comando', 'Mirante', 'Palco', 'Camarotes', 'Farmácia', 'Cozinha', 'Porão', 'Máquinas', 'undefined']) assert.ok(!daqui.includes(sobra), sobra);
  for (const l of LUGARES) assert.ok(l.em.endsWith(l.nome), l.em);
  // Mesa de uma página antiga não diz o cenário.
  usarCenario(undefined);
  assert.equal(cenario(), 'barco');
  assert.equal(textos(), antes);
  usarCenario('inventado');
  assert.equal(cenario(), 'barco');
});
