import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../../main/resources/static/', import.meta.url));

function htmls(dir) {
    return readdirSync(dir).flatMap((nome) => {
        const caminho = join(dir, nome);
        if (statSync(caminho).isDirectory()) return nome === 'vendor' ? [] : htmls(caminho);
        return nome.endsWith('.html') ? [caminho] : [];
    });
}

const paginas = htmls(raiz);

test('existem páginas HTML em static/', () => {
    assert.ok(paginas.length > 0);
});

for (const pagina of paginas) {
    const nome = relative(raiz, pagina);
    test(`${nome} carrega tokens.css depois do bootstrap e as fontes Onest/Gloock`, () => {
        const html = readFileSync(pagina, 'utf8');
        const bootstrap = html.indexOf('bootstrap.min.css');
        const tokens = html.indexOf('/css/tokens.css');
        assert.ok(tokens >= 0, 'sem link para /css/tokens.css');
        assert.ok(bootstrap < tokens, 'tokens.css deve vir depois do bootstrap');
        assert.match(html, /fonts\.googleapis\.com\/css2\?family=Onest:wght@400;500;600&family=Gloock&display=swap/);
        assert.match(html, /rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin/);
    });
}
