import { CONFIG } from '../config.js';

const fetchPadrao = typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null;

// Requisito 6 (Front-end III): consumo de API pública externa (BrasilAPI), com cache por ano.
export class FeriadosService {
    #cache = new Map();

    constructor(fetchFn = fetchPadrao, base = CONFIG.brasilApi) {
        this.fetchFn = fetchFn;
        this.base = base;
    }

    async doAno(ano) {
        if (this.#cache.has(ano)) return this.#cache.get(ano);
        let resposta;
        try {
            resposta = await this.fetchFn(`${this.base}/${ano}`);
        } catch {
            throw new Error('Não foi possível carregar os feriados');
        }
        if (!resposta.ok) throw new Error('Não foi possível carregar os feriados');
        const lista = (await resposta.json()).map((f) => ({ data: f.date, nome: f.name, tipo: f.type }));
        this.#cache.set(ano, lista);
        return lista;
    }

    /** Próximos feriados a partir de hoje (atravessa a virada do ano). */
    async proximos(hojeIso, quantidade = 3) {
        const ano = Number(hojeIso.slice(0, 4));
        const [este, proximo] = await Promise.all([this.doAno(ano), this.doAno(ano + 1)]);
        return [...este, ...proximo].filter((f) => f.data >= hojeIso.slice(0, 10)).slice(0, quantidade);
    }
}

export const feriados = new FeriadosService();
