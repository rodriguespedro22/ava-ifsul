import { test } from 'node:test';
import assert from 'node:assert/strict';
import { saudacao } from '../../main/resources/static/js/util/saudacao.js';

const ev = (titulo, quando, extra = {}) => ({ atividadeId: 1, titulo, tipo: 'TAREFA', cursoId: 1, cursoNome: 'Back-end II', quando, marco: 'PRAZO', status: 'PENDENTE', ...extra });

test('faixas de horário usam o primeiro nome', () => {
    assert.match(saudacao(new Date(2026, 11, 8, 5, 0), 'Lucas Ferreira', []).titulo, /^Bom dia, Lucas\./);
    assert.match(saudacao(new Date(2026, 11, 8, 12, 0), 'Lucas', []).titulo, /^Boa tarde, Lucas\./);
    assert.match(saudacao(new Date(2026, 11, 8, 18, 0), 'Lucas', []).titulo, /^Boa noite, Lucas\./);
    assert.match(saudacao(new Date(2026, 11, 8, 4, 59), 'Lucas', []).titulo, /^Boa noite/);
    assert.match(saudacao(new Date(2026, 11, 8, 11, 59), 'Lucas', []).titulo, /^Bom dia/);
});

test('sem eventos: nada vence esta semana', () => {
    const r = saudacao(new Date(2026, 11, 8, 14, 0), 'Lucas', []);
    assert.equal(r.titulo, 'Boa tarde, Lucas. Nada vence esta semana.');
    assert.equal(r.destaque, undefined);
});

test('vence hoje tem prioridade sobre amanhã', () => {
    const r = saudacao(new Date(2026, 11, 8, 14, 0), 'Lucas', [
        ev('Escopo', '2026-12-09T23:59:00'),
        ev('Proposta', '2026-12-08T23:59:00'),
    ]);
    assert.equal(r.titulo, 'Boa tarde, Lucas. Proposta vence hoje.');
    assert.equal(r.destaque, 'hoje');
});

test('vence amanhã', () => {
    const r = saudacao(new Date(2026, 11, 8, 9, 0), 'Lucas', [ev('Escopo', '2026-12-09T23:59:00')]);
    assert.equal(r.titulo, 'Bom dia, Lucas. Escopo vence amanhã.');
    assert.equal(r.destaque, 'amanhã');
});

test('ignora enviadas, aberturas e prazos já passados', () => {
    const r = saudacao(new Date(2026, 11, 8, 14, 0), 'Lucas', [
        ev('Enviada', '2026-12-08T23:59:00', { status: 'ENVIADA' }),
        ev('Abre', '2026-12-08T20:00:00', { marco: 'ABRE' }),
        ev('Passou', '2026-12-08T10:00:00', { status: 'ATRASADA' }),
    ]);
    assert.equal(r.titulo, 'Boa tarde, Lucas. Nada vence esta semana.');
});

test('pendência mais adiante na semana: não diz que nada vence', () => {
    const r = saudacao(new Date(2026, 11, 8, 14, 0), 'Lucas', [ev('Escopo', '2026-12-12T23:59:00')]);
    assert.equal(r.titulo, 'Boa tarde, Lucas. Nada vence hoje nem amanhã.');
});
