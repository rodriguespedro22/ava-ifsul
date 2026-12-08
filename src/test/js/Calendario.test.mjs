import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diasDoMes } from '../../main/resources/static/js/componentes/Calendario.js';

test('Calendario.diasDoMes(2026, 12) começa na segunda 30/11', () => {
    const celulas = diasDoMes(2026, 12);
    assert.equal(celulas[0].data, '2026-11-30');
    assert.equal(celulas[0].doMes, false);
    assert.equal(celulas[1].data, '2026-12-01');
    assert.equal(celulas[1].doMes, true);
    assert.ok(celulas.length === 35 || celulas.length === 42);
    assert.equal(celulas.length % 7, 0);
});

test('diasDoMes marca fim de semana e cobre o mês inteiro', () => {
    const celulas = diasDoMes(2026, 2);
    const doMes = celulas.filter((c) => c.doMes);
    assert.equal(doMes.length, 28);
    assert.equal(celulas.find((c) => c.data === '2026-02-01').fimDeSemana, true);
    assert.equal(celulas.find((c) => c.data === '2026-02-02').fimDeSemana, false);
});
