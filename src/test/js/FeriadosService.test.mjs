import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FeriadosService } from '../../main/resources/static/js/api/FeriadosService.js';

test('FeriadosService usa cache por ano', async () => {
    let chamadas = 0;
    const fetchFalso = async (url) => {
        chamadas++;
        assert.equal(url, 'https://brasilapi.com.br/api/feriados/v1/2026');
        return { ok: true, status: 200, json: async () => [{ date: '2026-12-25', name: 'Natal', type: 'national' }] };
    };
    const servico = new FeriadosService(fetchFalso);
    const a = await servico.doAno(2026);
    const b = await servico.doAno(2026);
    assert.equal(chamadas, 1);
    assert.deepEqual(a, [{ data: '2026-12-25', nome: 'Natal', tipo: 'national' }]);
    assert.equal(a, b);
});

test('FeriadosService erro HTTP lança mensagem amigável', async () => {
    const servico = new FeriadosService(async () => ({ ok: false, status: 500, json: async () => ({}) }));
    await assert.rejects(() => servico.doAno(2026), { message: 'Não foi possível carregar os feriados' });
});

test('FeriadosService erro de rede lança mensagem amigável e não guarda no cache', async () => {
    let falhar = true;
    const servico = new FeriadosService(async () => {
        if (falhar) throw new TypeError('Failed to fetch');
        return { ok: true, status: 200, json: async () => [] };
    });
    await assert.rejects(() => servico.doAno(2027), { message: 'Não foi possível carregar os feriados' });
    falhar = false;
    assert.deepEqual(await servico.doAno(2027), []);
});
