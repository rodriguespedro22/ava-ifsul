import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatarNota, intervalo, porcentagem } from '../../main/resources/static/js/util/notas.js';

test('formatarNota usa vírgula e duas casas; sem nota vira "-"', () => {
    assert.equal(formatarNota(8.5), '8,50');
    assert.equal(formatarNota('10'), '10,00');
    assert.equal(formatarNota(null), '-');
    assert.equal(formatarNota(undefined), '-');
});

test('intervalo como no Moodle: "0–10"', () => {
    assert.equal(intervalo(10), '0–10');
    assert.equal(intervalo(1.5), '0–1,5');
});

test('porcentagem com duas casas e " %"; sem nota ou máximo zero vira "-"', () => {
    assert.equal(porcentagem(8.5, 10), '85,00 %');
    assert.equal(porcentagem(0, 10), '0,00 %');
    assert.equal(porcentagem(null, 10), '-');
    assert.equal(porcentagem(5, 0), '-');
});

