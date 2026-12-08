import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiClient, ErroApi } from '../../main/resources/static/js/api/ApiClient.js';

function respostaFalsa(status, corpo) {
    return async () => ({
        ok: status >= 200 && status < 300,
        status,
        headers: new Map([['content-type', 'application/json']]),
        json: async () => corpo,
        text: async () => JSON.stringify(corpo),
    });
}

test('ApiClient 401 redireciona com voltar', async () => {
    let destino = null;
    const nav = { pathname: '/course/view.html', search: '?id=1', assign: (u) => { destino = u; } };
    const api = new ApiClient('/api', respostaFalsa(401, { status: 401, mensagem: 'Não autenticado' }), nav);
    await assert.rejects(() => api.get('/cursos/1'), ErroApi);
    assert.equal(destino, '/login/index.html?voltar=%2Fcourse%2Fview.html%3Fid%3D1');
});

test('ApiClient 409 lança ErroApi com mensagem do corpo', async () => {
    const nav = { pathname: '/', search: '', assign: () => assert.fail('não deve redirecionar') };
    const api = new ApiClient('/api', respostaFalsa(409, { status: 409, mensagem: 'Nome breve já existe', campos: null }), nav);
    await assert.rejects(() => api.post('/cursos', {}), (e) => {
        assert.ok(e instanceof ErroApi);
        assert.equal(e.status, 409);
        assert.equal(e.message, 'Nome breve já existe');
        return true;
    });
});

test('ApiClient GET devolve o JSON do corpo', async () => {
    const api = new ApiClient('/api', respostaFalsa(200, [{ id: 1 }]), { pathname: '/', search: '', assign() {} });
    assert.deepEqual(await api.get('/cursos'), [{ id: 1 }]);
});

test('ApiClient 400 traz os campos inválidos', async () => {
    const api = new ApiClient('/api', respostaFalsa(400, { status: 400, mensagem: 'Dados inválidos', campos: { email: 'inválido' } }), { pathname: '/', search: '', assign() {} });
    await assert.rejects(() => api.put('/usuarios/1', {}), (e) => e.campos.email === 'inválido');
});
