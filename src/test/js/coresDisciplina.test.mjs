import { test } from 'node:test';
import assert from 'node:assert/strict';
import { corDisciplina, PALETA_DISCIPLINAS } from '../../main/resources/static/js/util/coresDisciplina.js';

function luminancia(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contraste = (a, b) => {
    const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
};

test('paleta tem 6 tintas com fundo, texto e ponto', () => {
    assert.equal(PALETA_DISCIPLINAS.length, 6);
    for (const c of PALETA_DISCIPLINAS) for (const k of ['fundo', 'texto', 'ponto']) assert.match(c[k], /^#[0-9a-f]{6}$/i);
});

test('mesmo id devolve sempre a mesma cor', () => {
    assert.deepEqual(corDisciplina(7), corDisciplina(7));
    assert.deepEqual(corDisciplina(13), PALETA_DISCIPLINAS[13 % 6]);
});

test('ids consecutivos têm cores diferentes', () => {
    for (let id = 1; id < 20; id++) assert.notDeepEqual(corDisciplina(id), corDisciplina(id + 1));
});

test('id inválido não quebra', () => {
    assert.ok(corDisciplina(undefined).fundo);
    assert.ok(corDisciplina(-1).fundo);
});

test('texto sobre fundo atinge contraste AA (4,5:1)', () => {
    for (const c of PALETA_DISCIPLINAS) assert.ok(contraste(c.texto, c.fundo) >= 4.5, `${c.texto} sobre ${c.fundo}`);
});
