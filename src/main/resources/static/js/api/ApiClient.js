import { CONFIG } from '../config.js';

// Requisitos 6, 7 e 8 (Front-end III): fetch + async/await + try/catch, com tratamento de 401/4xx/5xx.
export class ErroApi extends Error {
    constructor(status, mensagem, campos = null) {
        super(mensagem);
        this.name = 'ErroApi';
        this.status = status;
        this.campos = campos;
    }
}

const fetchPadrao = typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null;
const navPadrao = typeof window !== 'undefined' ? window.location : null;

export class ApiClient {
    constructor(base = CONFIG.api, fetchFn = fetchPadrao, nav = navPadrao) {
        this.base = base;
        this.fetchFn = fetchFn;
        this.nav = nav;
    }

    get(path) { return this.requisitar('GET', path); }
    post(path, corpo) { return this.requisitar('POST', path, corpo); }
    put(path, corpo) { return this.requisitar('PUT', path, corpo); }
    delete(path) { return this.requisitar('DELETE', path); }

    upload(path, arquivo) {
        const form = new FormData();
        form.append('arquivo', arquivo);
        return this.requisitar('POST', path, form);
    }

    async requisitar(metodo, path, corpo) {
        const opcoes = { method: metodo, credentials: 'same-origin', headers: { Accept: 'application/json' } };
        if (corpo instanceof FormDataLike) {
            opcoes.body = corpo;
        } else if (corpo !== undefined) {
            opcoes.headers['Content-Type'] = 'application/json';
            opcoes.body = JSON.stringify(corpo);
        }
        let resposta;
        try {
            resposta = await this.fetchFn(this.base + path, opcoes);
        } catch (e) {
            throw new ErroApi(0, 'Não foi possível conectar ao servidor. Verifique sua conexão.');
        }
        return this.tratar(resposta);
    }

    async tratar(resposta) {
        if (resposta.status === 401) {
            const atual = this.nav ? this.nav.pathname + (this.nav.search ?? '') : '/';
            if (this.nav && !atual.startsWith('/login/')) {
                this.nav.assign('/login/index.html?voltar=' + encodeURIComponent(atual));
            }
            const corpo = await this.lerJson(resposta);
            throw new ErroApi(401, corpo?.mensagem ?? 'Sessão expirada', corpo?.campos ?? null);
        }
        if (!resposta.ok) {
            const corpo = await this.lerJson(resposta);
            throw new ErroApi(resposta.status, corpo?.mensagem ?? `Erro ${resposta.status} no servidor`, corpo?.campos ?? null);
        }
        if (resposta.status === 204) return null;
        return this.lerJson(resposta);
    }

    async lerJson(resposta) {
        try {
            const texto = await resposta.text();
            return texto ? JSON.parse(texto) : null;
        } catch {
            return null;
        }
    }

    /** Baixa um arquivo (exportação JSON/XML, anexos) respeitando o nome do Content-Disposition. */
    async baixar(path) {
        let resposta;
        try {
            resposta = await this.fetchFn(this.base + path, { credentials: 'same-origin' });
        } catch {
            throw new ErroApi(0, 'Não foi possível conectar ao servidor.');
        }
        if (!resposta.ok) return this.tratar(resposta);
        const disposicao = resposta.headers.get('content-disposition') ?? '';
        const m = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposicao);
        const nome = m ? decodeURIComponent(m[1]) : 'download';
        const blob = await resposta.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = nome;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return nome;
    }
}

const FormDataLike = typeof FormData !== 'undefined' ? FormData : class {};

export const api = new ApiClient();
