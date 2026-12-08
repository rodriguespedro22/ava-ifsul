import { el, icone, limpar } from '../util/dom.js';
import { formatarDiaLongo, formatarHora } from '../util/datas.js';
import { infoTipo, urlAtividade } from '../util/icones.js';
import { Dropdown } from './Dropdown.js';
import { Estado } from './Estado.js';

const FILTROS = [
    { valor: 'todos', texto: 'Todos' },
    { valor: 'atrasados', texto: 'Atrasado' },
    { divisor: true },
    { valor: '7', texto: 'Próximos 7 dias' },
    { valor: '30', texto: 'Próximos 30 dias' },
    { valor: '90', texto: 'Próximos 3 meses' },
    { valor: '180', texto: 'Próximos 6 meses' },
];
const ORDENS = [{ valor: 'data', texto: 'Ordenar por data' }, { valor: 'curso', texto: 'Ordenar por cursos' }];

const DESCRICAO = {
    abre: (tipo) => `${infoTipo(tipo).nome} abre`,
    fecha: (tipo) => `${infoTipo(tipo).nome} fecha`,
    vence: (tipo) => `${infoTipo(tipo).nome} está marcado(a) para esse momento`,
};

const IMAGEM_VAZIO = '/img/activities.svg';

// Bloco "Linha do tempo" do Painel (filtro, ordenação, busca com debounce, estados).
export class LinhaDoTempo {
    constructor(elemento, api, { feriados = null, alvoFeriados = null, hoje = new Date().toISOString().slice(0, 10) } = {}) {
        this.elemento = elemento;
        this.alvoFeriados = alvoFeriados;
        this.api = api;
        this.feriados = feriados;
        this.hoje = hoje;
        this.filtro = localStorage.getItem('apnp.timeline.filtro') ?? '7';
        this.ordem = localStorage.getItem('apnp.timeline.ordem') ?? 'data';
        this.busca = '';
        this.temporizador = null;
    }

    async render() {
        this.lista = el('div', { class: 'p-0', 'data-region': 'timeline-lista' });
        limpar(this.elemento).append(el('div', { class: 'block-timeline' },
            el('div', { class: 'p-0 px-2' },
                el('div', { class: 'd-flex flex-wrap gap-1 g-0' },
                    el('div', {}, this.#menu('filtro', FILTROS, 'Filtrar itens da linha do tempo por data', 'dropdown mb-1')),
                    el('div', {}, this.#menu('ordem', ORDENS, 'Ordenar itens da linha do tempo', 'btn-group mb-1', true)),
                    el('div', { class: 'flex-grow-1 d-flex justify-content-end nav-search' }, this.#busca())),
                el('div', { class: 'pb-3 px-2 border-bottom' })),
            this.lista,
            this.feriados && !this.alvoFeriados ? this.#blocoFeriados() : null));
        if (this.feriados && this.alvoFeriados) limpar(this.alvoFeriados).append(this.#blocoFeriados());
        await this.carregar();
    }

    #menu(chave, opcoes, rotulo, classe, alinharFim = false) {
        const atual = () => opcoes.find((o) => o.valor === this[chave])?.texto;
        const texto = el('span', {}, atual());
        const botao = el('button', { type: 'button', class: 'btn btn-outline-secondary dropdown-toggle icon-no-margin', 'aria-haspopup': 'true',
            'aria-label': rotulo, title: rotulo }, texto);
        const itens = [];
        const menu = el('div', { role: 'menu', class: `dropdown-menu${alinharFim ? ' dropdown-menu-end' : ''}` });
        for (const o of opcoes) {
            if (o.divisor) {
                menu.append(el('div', { class: 'dropdown-divider', role: 'separator' }), el('div', { class: 'h6 dropdown-header', role: 'presentation' }, 'Prazo'));
                continue;
            }
            const item = el('a', { class: `dropdown-item${o.valor === this[chave] ? ' active' : ''}`, href: '#', role: 'menuitem' }, o.texto);
            item.addEventListener('click', (e) => {
                e.preventDefault();
                this[chave] = o.valor;
                localStorage.setItem(`apnp.timeline.${chave}`, o.valor);
                texto.textContent = o.texto;
                itens.forEach((i) => i.classList.toggle('active', i === item));
                dropdown.fechar();
                this.carregar();
            });
            itens.push(item);
            menu.append(item);
        }
        const dropdown = new Dropdown(botao, menu);
        return el('div', { class: `${classe} position-relative` }, botao, menu);
    }

    #busca() {
        const entrada = el('input', { type: 'text', class: 'form-control withclear rounded', placeholder: 'Buscar por tipo de atividade ou nome',
            name: 'search', autocomplete: 'off', id: 'timeline-busca' });
        const limparBtn = el('button', { class: 'btn btn-clear d-none', type: 'button' }, icone('fa-xmark'), el('span', { class: 'visually-hidden' }, 'Limpar campo de pesquisa.'));
        entrada.addEventListener('input', () => {
            limparBtn.classList.toggle('d-none', !entrada.value);
            clearTimeout(this.temporizador);
            this.temporizador = setTimeout(() => { this.busca = entrada.value.trim(); this.carregar(); }, 300);
        });
        limparBtn.addEventListener('click', () => { entrada.value = ''; limparBtn.classList.add('d-none'); this.busca = ''; this.carregar(); entrada.focus(); });
        return el('div', { class: 'w-100' }, el('div', { class: 'd-flex flex-wrap align-items-center simplesearchform' },
            el('div', { class: 'input-group searchbar w-100', role: 'search' },
                el('label', { for: 'timeline-busca' }, el('span', { class: 'visually-hidden' }, 'Buscar por tipo de atividade ou nome')),
                entrada, limparBtn)));
    }

    async carregar() {
        Estado.carregando(this.lista);
        const params = new URLSearchParams({ filtro: this.filtro, ordem: this.ordem });
        if (this.busca) params.set('busca', this.busca);
        try {
            const itens = await this.api.get(`/painel/linha-do-tempo?${params}`);
            this.#desenhar(itens);
        } catch (erro) {
            Estado.erro(this.lista, erro.message, () => this.carregar());
        }
    }

    #desenhar(itens) {
        limpar(this.lista);
        if (!itens.length) {
            this.lista.append(el('div', { class: 'text-xs-center text-center mt-3', 'data-region': 'no-events-empty-message' },
                el('img', { src: IMAGEM_VAZIO, alt: '', style: 'height: 70px; width: 70px' }),
                el('p', { class: 'text-muted mt-1' }, 'Nenhuma atividade requer ação')));
            return;
        }
        if (this.ordem === 'curso') {
            const grupos = new Map();
            for (const i of itens) grupos.set(i.cursoNome, [...(grupos.get(i.cursoNome) ?? []), i]);
            for (const [curso, lista] of grupos) {
                this.lista.append(el('div', { class: 'mt-3 px-2' }, el('h5', { class: 'h6 fw-bold mb-1' }, curso), ...lista.map((i) => this.#item(i))));
            }
            return;
        }
        let diaAtual = null;
        for (const i of itens) {
            const dia = i.data.slice(0, 10);
            if (dia !== diaAtual) {
                diaAtual = dia;
                this.lista.append(el('div', { class: 'mt-3' },
                    el('h5', { class: `h6 d-inline fw-bold px-2${i.atrasado ? ' text-danger' : ''}` }, formatarDiaLongo(i.data))));
            }
            this.lista.append(this.#item(i));
        }
    }

    #item(i) {
        const tipo = infoTipo(i.tipo);
        const url = urlAtividade(i.tipo, i.atividadeId);
        return el('div', { class: 'list-group-item timeline-event-list-item flex-column pt-2 pb-0 border-0 px-2', 'data-region': 'event-list-item' },
            el('div', { class: 'd-flex flex-wrap pb-1' },
                el('div', { class: 'd-flex me-auto pb-1 mw-100 timeline-name' },
                    el('small', { class: 'text-end text-nowrap align-self-center ms-1' }, formatarHora(i.data)),
                    el('div', { class: `activityiconcontainer smaller ${tipo.categoria} align-self-center mx-3 mb-1 mb-sm-0 text-nowrap` },
                        icone(tipo.classe, tipo.nome)),
                    el('div', { class: 'event-name-container flex-grow-1 line-height-3 nowrap text-truncate' },
                        el('div', { class: 'd-flex' }, el('h6', { class: 'event-name mb-0 pb-1 text-truncate' },
                            el('a', { href: url ?? '#', title: i.titulo }, i.titulo),
                            i.atrasado ? el('span', { class: 'badge rounded-pill text-bg-danger ms-2' }, 'Atrasado') : null)),
                        el('small', { class: 'mb-0' }, `${DESCRICAO[i.rotulo]?.(i.tipo) ?? tipo.nome} · ${i.cursoNome}`))),
                i.acao ? el('div', { class: 'd-flex timeline-action-button' },
                    el('h6', { class: 'event-action' },
                        el('a', { class: 'list-group-item-action btn btn-outline-secondary btn-sm text-nowrap', href: url ?? '#' }, i.acao))) : null),
            el('div', { class: 'pt-2 border-bottom' }));
    }

    #blocoFeriados() {
        const corpo = el('ul', { class: 'list-unstyled mb-0', 'data-region': 'proximos-feriados' });
        const bloco = el('div', { class: `proximos-feriados${this.alvoFeriados ? '' : ' px-2 pt-3'}` },
            this.alvoFeriados ? null : el('h5', { class: 'h6 fw-bold mb-2' }, icone('fa-umbrella-beach'), 'Próximos feriados'), corpo);
        const carregar = async () => {
            Estado.carregando(corpo, 'Carregando feriados...');
            try {
                const lista = await this.feriados.proximos(this.hoje, 3);
                limpar(corpo);
                if (!lista.length) Estado.vazio(corpo, 'Nenhum feriado nos próximos meses.', 'fa-calendar');
                for (const f of lista) {
                    corpo.append(el('li', { class: 'd-flex justify-content-between border-bottom py-1' },
                        el('span', {}, f.nome), el('small', { class: 'text-muted' }, formatarDiaLongo(f.data))));
                }
            } catch (erro) {
                Estado.erro(corpo, 'Feriados indisponíveis no momento', carregar);
            }
        };
        carregar();
        return bloco;
    }
}
