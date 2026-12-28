import test from 'node:test';
import assert from 'node:assert/strict';
import { VERSOES, comoFoi, porque } from '../docs/casos.js';
import { LUGARES, OBJETOS, SUSPEITOS } from '../docs/regras.js';

test('toda solução tem história, com motivos diferentes para cada pessoa', () => {
  for (const q of SUSPEITOS) {
    const motivos = Array.from({ length: VERSOES }, (_, v) => porque({ quem: q.id }, v));
    assert.equal(new Set(motivos).size, VERSOES);
    for (const o of OBJETOS) for (const l of LUGARES) for (const m of motivos) {
      const texto = `${comoFoi({ quem: q.id, objeto: o.id, lugar: l.id })} ${m}`;
      assert.ok(!/undefined|null/.test(texto) && texto.startsWith(q.nome) && texto.includes(o.nome.toLowerCase()) && texto.includes(l.em), texto);
      assert.ok(texto.length < 200, `longo demais para a TV: ${texto}`);
    }
  }
});

test('mesa de uma página antiga, sem versão, também tem motivo', () => {
  assert.ok(porque({ quem: 'zeca' }, undefined));
});
