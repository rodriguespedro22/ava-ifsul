import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Atividade, Tarefa, Questionario, Forum, ArquivoRecurso, Link, Rotulo } from '../../main/resources/static/js/modelos/Atividade.js';
import { Curso } from '../../main/resources/static/js/modelos/Curso.js';

test('Atividade.de cria a subclasse certa pelo tipo', () => {
    assert.ok(Atividade.de({ tipo: 'TAREFA' }) instanceof Tarefa);
    assert.ok(Atividade.de({ tipo: 'QUESTIONARIO' }) instanceof Questionario);
    assert.ok(Atividade.de({ tipo: 'FORUM' }) instanceof Forum);
    assert.ok(Atividade.de({ tipo: 'ARQUIVO' }) instanceof ArquivoRecurso);
    assert.ok(Atividade.de({ tipo: 'LINK' }) instanceof Link);
    assert.ok(Atividade.de({ tipo: 'ROTULO' }) instanceof Rotulo);
});

test('Tarefa.linhasDeData no formato do Moodle', () => {
    const t = Atividade.de({ id: 3, tipo: 'TAREFA', detalhes: { abertura: '2026-08-28T00:00:00', vencimento: '2026-08-30T23:59:00' } });
    assert.deepEqual(t.linhasDeData(), ['Aberto: sexta-feira, 28 ago. 2026, 00:00', 'Vencimento: domingo, 30 ago. 2026, 23:59']);
    assert.equal(t.url(), '/mod/assign/view.html?id=3');
    assert.equal(t.rotuloTipo(), 'Tarefa');
});

test('polimorfismo: url, rotuloTipo e icone mudam por subclasse', () => {
    assert.equal(Atividade.de({ id: 1, tipo: 'LINK' }).url(), '/mod/url/view.html?id=1');
    assert.equal(Atividade.de({ id: 1, tipo: 'ROTULO' }).url(), null);
    assert.equal(Atividade.de({ tipo: 'FORUM' }).rotuloTipo(), 'Fórum');
    assert.equal(Atividade.de({ tipo: 'ARQUIVO' }).rotuloTipo(), 'Arquivo');
    assert.equal(Atividade.de({ tipo: 'QUESTIONARIO' }).rotuloTipo(), 'Questionário');
    assert.equal(Atividade.de({ tipo: 'LINK' }).rotuloTipo(), 'URL');
    assert.equal(Atividade.de({ tipo: 'TAREFA' }).icone().categoria, 'assessment');
    assert.equal(Atividade.de({ tipo: 'FORUM' }).icone().categoria, 'collaboration');
    assert.equal(Atividade.de({ tipo: 'ARQUIVO', detalhes: { tipoMime: 'application/pdf' } }).icone().classe, 'fa-file-pdf');
});

test('Curso.situacao para as três faixas', () => {
    const c = (inicio, fim) => new Curso({ id: 7, dataInicio: inicio, dataFim: fim });
    assert.equal(c('2026-08-01', '2026-12-20').situacao('2026-12-08'), 'andamento');
    assert.equal(c('2027-03-01', '2027-07-20').situacao('2026-12-08'), 'futuro');
    assert.equal(c('2026-03-01', '2026-07-20').situacao('2026-12-08'), 'passado');
    assert.equal(c('2026-08-01', null).situacao('2026-12-08'), 'andamento');
    assert.equal(c(null, null).urlView(), '/course/view.html?id=7');
});

test('Atividade vinda da API (campo "icone" texto) mantém o método icone()', () => {
    const a = Atividade.de({ id: 9, tipo: 'TAREFA', icone: 'assign', titulo: 'X' });
    assert.equal(a.icone().categoria, 'assessment');
    assert.equal(a.titulo, 'X');
});
