import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Usuario } from '../../main/resources/static/js/modelos/Usuario.js';

test('Usuario nomeCompleto e iniciais', () => {
    const u = new Usuario({ nome: 'Ana', sobrenome: 'Souza' });
    assert.equal(u.nomeCompleto(), 'Ana Souza');
    assert.equal(u.iniciais(), 'AS');
});

test('Usuario ehAdmin pelo papel global', () => {
    assert.equal(new Usuario({ nome: 'A', sobrenome: 'B', papelGlobal: 'ADMIN' }).ehAdmin(), true);
    assert.equal(new Usuario({ nome: 'A', sobrenome: 'B', papelGlobal: 'USUARIO' }).ehAdmin(), false);
});

test('Usuario vindo da API (com campo nomeCompleto) mantém os métodos', () => {
    const u = new Usuario({ id: 4, nome: 'Lucas', sobrenome: 'Ferreira', nomeCompleto: 'Lucas Ferreira', papelGlobal: 'USUARIO' });
    assert.equal(u.nomeCompleto(), 'Lucas Ferreira');
    assert.equal(u.id, 4);
});
