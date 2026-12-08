import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatarDataMoodle, formatarCurta, tempoRelativo } from '../../main/resources/static/js/util/datas.js';

test('formatarDataMoodle no formato do Moodle', () => {
    assert.equal(formatarDataMoodle('2026-08-28T00:00:00'), 'sexta-feira, 28 ago. 2026, 00:00');
});

test('formatarCurta dd/mm/aaaa hh:mm', () => {
    assert.equal(formatarCurta('2026-08-28T09:05:00'), '28/08/2026 09:05');
});

test('tempoRelativo em dias e horas', () => {
    assert.equal(tempoRelativo((5 * 24 + 3) * 3600 * 1000), '5 dias 3 horas');
    assert.equal(tempoRelativo(1 * 3600 * 1000 + 60000), '1 hora 1 minuto');
    assert.equal(tempoRelativo(30000), 'menos de 1 minuto');
});
