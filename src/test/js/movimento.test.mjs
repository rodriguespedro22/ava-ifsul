import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../../main/resources/static/', import.meta.url));
const cssDir = join(raiz, 'css');

function cssFiles(dir) {
    return readdirSync(dir).flatMap((nome) => {
        const caminho = join(dir, nome);
        if (statSync(caminho).isDirectory()) return nome === 'vendor' ? [] : cssFiles(caminho);
        return nome.endsWith('.css') ? [caminho] : [];
    });
}

/** Percorre o CSS e devolve cada declaração com a pilha de blocos (seletores / @media) onde ela está. */
function declaracoes(css) {
    const texto = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const pilha = [];
    const saida = [];
    let buffer = '';
    for (const ch of texto) {
        if (ch === '{') { pilha.push(buffer.trim()); buffer = ''; }
        else if (ch === '}') { if (buffer.trim()) saida.push({ decl: buffer.trim(), pilha: [...pilha] }); pilha.pop(); buffer = ''; }
        else if (ch === ';') { saida.push({ decl: buffer.trim(), pilha: [...pilha] }); buffer = ''; }
        else buffer += ch;
    }
    return saida;
}

const MOVIMENTO = /^(transition|animation)(-[a-z-]+)?\s*:/i;
const SEM_PREFERENCIA = /prefers-reduced-motion\s*:\s*no-preference/i;
const arquivos = cssFiles(cssDir);

test('existem arquivos CSS próprios', () => assert.ok(arquivos.length > 3));

for (const arquivo of arquivos) {
    const nome = relative(raiz, arquivo);
    const decls = declaracoes(readFileSync(arquivo, 'utf8')).filter((d) => MOVIMENTO.test(d.decl));

    test(`${nome}: transition/animation só dentro de @media (prefers-reduced-motion: no-preference)`, () => {
        const fora = decls.filter((d) => !d.pilha.some((p) => p.startsWith('@media') && SEM_PREFERENCIA.test(p)));
        assert.deepEqual(fora.map((d) => d.decl), []);
    });

    test(`${nome}: durações e atrasos de até 500ms`, () => {
        for (const { decl } of decls) {
            for (const [, n, unidade] of decl.matchAll(/(\d*\.?\d+)(ms|s)\b/g)) {
                const ms = unidade === 's' ? Number(n) * 1000 : Number(n);
                assert.ok(ms <= 500, `${decl} passa de 500ms`);
            }
        }
    });
}

test('tokens.css define o movimento comum: entrada escalonada, modal, toast e esqueleto', () => {
    const css = readFileSync(join(cssDir, 'tokens.css'), 'utf8');
    for (const quadro of ['entra-sobe', 'modal-entra', 'toast-entra', 'esqueleto-pulsa']) {
        assert.match(css, new RegExp(`@keyframes ${quadro}\\b`), `sem @keyframes ${quadro}`);
    }
    assert.match(css, /--dur-curta:/);
    assert.match(css, /--ease-saida:/);
    assert.match(css, /\.esqueleto\b/);
});

test('Estado.carregando usa esqueleto tonal; Modal e Toast animam a saída', () => {
    const js = (n) => readFileSync(join(raiz, 'js/componentes', n), 'utf8');
    assert.match(js('Estado.js'), /esqueleto/);
    assert.match(js('Modal.js'), /saindo/);
    assert.match(js('Toast.js'), /saindo/);
});
