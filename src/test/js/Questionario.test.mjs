import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Cronometro } from '../../main/resources/static/js/modelos/Questionario.js';

const base = Date.parse('2026-12-08T10:00:00');

test('Cronometro.restante() com 899 s → "0:14:59"', () => {
    const c = new Cronometro('2026-12-08T10:14:59', () => base);
    assert.equal(c.restante(), '0:14:59');
    assert.equal(c.expirou(), false);
});

test('Cronometro passa de uma hora e nunca fica negativo', () => {
    assert.equal(new Cronometro('2026-12-08T11:05:03', () => base).restante(), '1:05:03');
    const vencido = new Cronometro('2026-12-08T09:59:00', () => base);
    assert.equal(vencido.restante(), '0:00:00');
    assert.equal(vencido.expirou(), true);
});

test('Cronometro sem prazo nunca expira', () => {
    const c = new Cronometro(null, () => base);
    assert.equal(c.expirou(), false);
    assert.equal(c.restante(), null);
});
