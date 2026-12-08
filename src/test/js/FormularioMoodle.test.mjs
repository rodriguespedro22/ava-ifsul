import { test } from 'node:test';
import assert from 'node:assert/strict';
import { errosObrigatorios } from '../../main/resources/static/js/componentes/FormularioMoodle.js';

const campos = [
    { nome: 'username', obrigatorio: true },
    { nome: 'cidade' },
    { nome: 'senha', obrigatorio: true },
    { nome: 'visivel', tipo: 'checkbox', obrigatorio: true },
];

test('errosObrigatorios marca "Obrigatório" só nos campos obrigatórios vazios ou com espaços', () => {
    assert.deepEqual(errosObrigatorios(campos, { username: '  ', cidade: '', senha: 'x', visivel: false }), { username: 'Obrigatório' });
});

test('errosObrigatorios devolve objeto vazio quando tudo foi preenchido', () => {
    assert.deepEqual(errosObrigatorios(campos, { username: 'ana', senha: 'segredo', visivel: true }), {});
});

test('errosObrigatorios trata null/undefined como vazio', () => {
    assert.deepEqual(errosObrigatorios(campos, { username: null }), { username: 'Obrigatório', senha: 'Obrigatório' });
});
