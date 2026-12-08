import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarRequisicao, camposDoTipo } from '../../main/resources/static/js/componentes/EditorAtividade.js';

test('montarRequisicao: vazio vira null, números viram Number, mantém o tipo e a visibilidade', () => {
    const r = montarRequisicao('TAREFA', {
        titulo: ' Entrega ', descricaoHtml: '', abertura: '', vencimento: '2026-12-10T23:59', dataLimite: '',
        notaMaxima: '10', permiteTexto: true, permiteArquivo: false, disponivelDe: '2026-12-08T13:00', disponivelAte: '',
    }, { visivel: false });
    assert.equal(r.tipo, 'TAREFA');
    assert.equal(r.titulo, 'Entrega');
    assert.equal(r.descricaoHtml, null);
    assert.equal(r.abertura, null);
    assert.equal(r.vencimento, '2026-12-10T23:59');
    assert.equal(r.notaMaxima, 10);
    assert.equal(r.permiteArquivo, false);
    assert.equal(r.disponivelDe, '2026-12-08T13:00');
    assert.equal(r.disponivelAte, null);
    assert.equal(r.visivel, false);
});

test('montarRequisicao: questionário converte limite de tempo e tentativas', () => {
    const r = montarRequisicao('QUESTIONARIO', { titulo: 'Q', tempoLimiteMin: '30', tentativasPermitidas: '' });
    assert.equal(r.tempoLimiteMin, 30);
    assert.equal(r.tentativasPermitidas, null);
    assert.equal(r.visivel, true);
});

test('camposDoTipo: tarefa tem Vencimento; questionário tem Limite de tempo; URL exige endereço', () => {
    const nomes = (t) => camposDoTipo(t, {}).map((c) => c.nome);
    assert.ok(nomes('TAREFA').includes('vencimento'));
    assert.ok(nomes('QUESTIONARIO').includes('tempoLimiteMin'));
    assert.ok(camposDoTipo('LINK', {}).find((c) => c.nome === 'url').obrigatorio);
    assert.ok(nomes('TAREFA').includes('disponivelDe') && nomes('TAREFA').includes('disponivelAte'));
});
