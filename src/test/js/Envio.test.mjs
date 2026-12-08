import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Envio } from '../../main/resources/static/js/modelos/Envio.js';

test('Envio.notaFormatada no formato brasileiro', () => {
    assert.equal(new Envio({ nota: 8.5 }).notaFormatada(10), '8,50 / 10,00');
    assert.equal(new Envio({ nota: '7.25' }).notaFormatada('10.00'), '7,25 / 10,00');
    assert.equal(new Envio({ nota: null }).notaFormatada(10), '-');
});

test('Envio.classeStatus usa as classes de cor do Moodle', () => {
    assert.equal(new Envio({ status: 'ENVIADO' }).classeStatus(), 'submissionstatussubmitted');
    assert.equal(new Envio({ status: 'RASCUNHO' }).classeStatus(), 'submissionstatusdraft');
    assert.equal(new Envio({}).classeStatus(true), 'overdue');
    assert.equal(new Envio({}).classeStatus(false), '');
});

test('Envio.avaliado e precisaDeAvaliacao', () => {
    assert.equal(new Envio({ status: 'ENVIADO', nota: null }).precisaDeAvaliacao(), true);
    assert.equal(new Envio({ status: 'ENVIADO', nota: 9 }).precisaDeAvaliacao(), false);
    assert.equal(new Envio({ status: 'ENVIADO', nota: 9 }).avaliado(), true);
    assert.equal(new Envio({ status: 'RASCUNHO' }).precisaDeAvaliacao(), false);
});
