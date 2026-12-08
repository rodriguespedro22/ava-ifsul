import { test } from 'node:test';
import assert from 'node:assert/strict';
import { el, escaparHtml } from '../../main/resources/static/js/util/dom.js';

test('escaparHtml neutraliza tags', () => {
    assert.equal(escaparHtml('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
    assert.equal(escaparHtml('"a" & \'b\''), '&quot;a&quot; &amp; &#39;b&#39;');
});

test('el() insere strings como nó de texto, nunca como HTML', () => {
    const textos = [];
    const criado = { children: [], setAttribute() {}, addEventListener() {}, append(n) { this.children.push(n); } };
    globalThis.document = {
        createElement: () => criado,
        createTextNode: (t) => { textos.push(t); return { nodeType: 3, data: t }; },
    };
    try {
        el('p', {}, '<img src=x onerror=alert(1)>');
        assert.deepEqual(textos, ['<img src=x onerror=alert(1)>']);
        assert.equal(criado.innerHTML, undefined);
    } finally {
        delete globalThis.document;
    }
});
