import { el, limpar } from '../util/dom.js';
import { corDisciplina } from '../util/coresDisciplina.js';
import { urlAtividade } from '../util/icones.js';

const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const isoDia = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Segunda-feira da semana de {@code data}. */
export function inicioDaSemana(data) {
    const d = new Date(data.getFullYear(), data.getMonth(), data.getDate());
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
}

export function rotuloSemana(inicio) {
    const fim = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + 6);
    return inicio.getMonth() === fim.getMonth()
        ? `${inicio.getDate()} a ${fim.getDate()} ${MESES[fim.getMonth()]}`
        : `${inicio.getDate()} ${MESES[inicio.getMonth()]} a ${fim.getDate()} ${MESES[fim.getMonth()]}`;
}

const hora = (quando) => String(quando).slice(11, 16);

function legenda(e) {
    if (e.marco === 'ABRE') return `abre ${hora(e.quando)}`;
    if (e.status === 'ENVIADA') return e.tipo === 'QUESTIONARIO' ? 'respondido' : 'enviada';
    if (e.status === 'ATRASADA') return `atrasada · ${hora(e.quando)}`;
    return `${e.marco === 'FECHA' ? 'fecha' : 'vence'} ${hora(e.quando)}`;
}

// Faixa dos 7 dias da semana: entregas (GET /painel/semana) + feriados (BrasilAPI, falha em silêncio).
export class SemanaFaixa {
    constructor(alvo, { buscarSemana, feriados = null, hoje = new Date() }) {
        this.alvo = alvo;
        this.buscarSemana = buscarSemana;
        this.feriados = feriados;
        this.hoje = hoje;
        this.inicio = inicioDaSemana(hoje);
    }

    async render(eventos = null) {
        limpar(this.alvo).append(el('p', { class: 'painel-estado', role: 'status' }, 'Carregando a semana...'));
        let lista = eventos;
        if (!lista) {
            try {
                lista = await this.buscarSemana(isoDia(this.inicio));
            } catch {
                limpar(this.alvo).append(el('div', { class: 'painel-estado', role: 'alert' },
                    'Não foi possível carregar a semana. ',
                    el('button', { type: 'button', class: 'painel-link-botao', onclick: () => this.render() }, 'Tentar novamente')));
                return null;
            }
        }
        const feriados = await this.#feriados();
        this.#desenhar(lista, feriados);
        return lista;
    }

    async #feriados() {
        if (!this.feriados) return [];
        const fim = new Date(this.inicio.getFullYear(), this.inicio.getMonth(), this.inicio.getDate() + 6);
        try {
            const anos = [...new Set([this.inicio.getFullYear(), fim.getFullYear()])];
            return (await Promise.all(anos.map((a) => this.feriados.doAno(a)))).flat();
        } catch {
            return [];
        }
    }

    #desenhar(eventos, feriados) {
        const hojeIso = isoDia(this.hoje);
        const dias = DIAS.map((nome, i) => {
            const d = new Date(this.inicio.getFullYear(), this.inicio.getMonth(), this.inicio.getDate() + i);
            const iso = isoDia(d);
            const ehHoje = iso === hojeIso;
            const doDia = eventos.filter((e) => String(e.quando).slice(0, 10) === iso);
            const feriado = feriados.filter((f) => f.data === iso);
            const classes = ['semana-dia', i >= 5 ? 'fim' : '', ehHoje ? 'hoje' : ''].filter(Boolean).join(' ');
            return el('li', { class: classes, 'aria-current': ehHoje ? 'date' : null },
                el('div', { class: 'semana-dn' }, el('span', {}, ehHoje ? `${nome} · hoje` : nome), el('span', {}, String(d.getDate()))),
                ...feriado.map((f) => el('div', { class: 'semana-feriado' }, el('span', { class: 'visually-hidden' }, 'Feriado: '), f.nome)),
                ...doDia.map((e) => this.#evento(e, ehHoje)));
        });
        const vazio = eventos.length === 0
            ? el('p', { class: 'painel-estado semana-vazia' }, 'Nenhuma entrega ou abertura nesta semana.') : null;
        limpar(this.alvo).append(el('ol', { class: 'semana-dias', tabindex: '0', 'aria-label': `Dias de ${rotuloSemana(this.inicio)}` }, ...dias), ...(vazio ? [vazio] : []));
    }

    #evento(e, ehHoje) {
        const cor = corDisciplina(e.cursoId);
        const urgente = e.marco !== 'ABRE' && e.status !== 'ENVIADA' && (e.status === 'VENCENDO' || e.status === 'ATRASADA' || ehHoje);
        const url = urlAtividade(e.tipo, e.atividadeId) ?? '#';
        return el('a', { class: `semana-ev${urgente ? ' urgente' : ''}`, href: url, style: `background:${cor.fundo};color:${cor.texto}`,
            title: `${e.titulo} · ${e.cursoNome}` },
            el('b', {}, e.titulo), el('small', {}, legenda(e)));
    }
}
