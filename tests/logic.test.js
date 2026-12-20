import test from 'node:test';
import assert from 'node:assert/strict';
import { alturaEm, pontoNaTrilha, forcaDoBonk, proximaMeta, dentro } from '../src/logic.js';
import { MAPA, CURRAL } from '../src/config.js';

test('altura: água, grama e platô', () => {
  const m = ['.12'];
  assert.equal(alturaEm(m, 0.5, 0.5), null);
  assert.equal(alturaEm(m, 1.5, 0.5), 0);
  assert.equal(alturaEm(m, 2.5, 0.5), 1);
  assert.equal(alturaEm(m, -1, 9), null);
});

test('mapa é retangular, com borda de água e curral em terra plana', () => {
  assert.ok(MAPA.every((l) => l.length === MAPA[0].length));
  assert.ok(!/[12]/.test(MAPA[0] + MAPA.at(-1)));
  for (let z = CURRAL.z; z < CURRAL.z + CURRAL.d; z++)
    for (let x = CURRAL.x; x < CURRAL.x + CURRAL.w; x++) assert.equal(alturaEm(MAPA, x, z), 0);
});

test('fila segue a trilha', () => {
  const t = [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 1, z: 1 }];
  assert.deepEqual(pontoNaTrilha(t, 0.5), { x: 0.5, z: 0 });
  assert.deepEqual(pontoNaTrilha(t, 1.5), { x: 1, z: 0.5 });
  assert.deepEqual(pontoNaTrilha(t, 9), { x: 1, z: 1 });
});

test('força, metas e curral', () => {
  assert.equal(forcaDoBonk(0), 1);
  assert.equal(forcaDoBonk(100), forcaDoBonk(20));
  assert.ok(proximaMeta(4, 1) > 4);
  assert.ok(dentro({ x: 1, z: 1, w: 2, d: 2 }, 2.9, 1));
  assert.ok(!dentro({ x: 1, z: 1, w: 2, d: 2 }, 3, 1));
});
