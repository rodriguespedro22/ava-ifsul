import { test } from 'node:test';
import assert from 'node:assert/strict';
import { caminhoInterno } from '../../main/resources/static/js/util/redirecionamento.js';

const ORIGEM = 'http://localhost:8080';
const BARRA_INVERTIDA = String.fromCharCode(92);

test('aceita caminho interno com busca e âncora', () => {
    assert.equal(caminhoInterno('/course/view.html?id=1#secao-2', ORIGEM), '/course/view.html?id=1#secao-2');
});

test('recusa outra origem, inclusive com barra invertida', () => {
    const ataques = ['//evil.com', `/${BARRA_INVERTIDA}evil.com`, `${BARRA_INVERTIDA}${BARRA_INVERTIDA}evil.com`,
        'https://evil.com/x', 'javascript:alert(1)'];
    for (const v of ataques) {
        assert.equal(caminhoInterno(v, ORIGEM), null, v);
    }
});

test('vazio ou nulo volta null', () => {
    assert.equal(caminhoInterno('', ORIGEM), null);
    assert.equal(caminhoInterno(null, ORIGEM), null);
});
