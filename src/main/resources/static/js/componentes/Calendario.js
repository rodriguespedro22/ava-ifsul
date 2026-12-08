import { el, icone, limpar } from '../util/dom.js';
import { MESES_LONGOS } from '../util/datas.js';
import { urlAtividade } from '../util/icones.js';
import { Modal } from './Modal.js';

const DIAS_CURTOS = [['Segunda-feira', 'Seg'], ['Terça-feira', 'Ter'], ['Quarta-feira', 'Qua'], ['Quinta-feira', 'Qui'],
    ['Sexta-feira', 'Sex'], ['Sábado', 'Sáb'], ['Domingo', 'Dom']];
const dois = (n) => String(n).padStart(2, '0');
const isoDia = (d) => `${d.getUTCFullYear()}-${dois(d.getUTCMonth() + 1)}-${dois(d.getUTCDate())}`;

/** Células da grade mensal (segunda a domingo), incluindo os dias de fora do mês para completar semanas. */
export function diasDoMes(ano, mes) {
    const primeiro = new Date(Date.UTC(ano, mes - 1, 1));
    const recuo = (primeiro.getUTCDay() + 6) % 7; // segunda = 0
    const inicio = new Date(Date.UTC(ano, mes - 1, 1 - recuo));
    const diasNoMes = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
    const total = Math.ceil((recuo + diasNoMes) / 7) * 7;
    return Array.from({ length: total }, (_, i) => {
        const d = new Date(inicio.getTime() + i * 86400000);
        const semana = d.getUTCDay();
        return { data: isoDia(d), dia: d.getUTCDate(), doMes: d.getUTCMonth() === mes - 1, fimDeSemana: semana === 0 || semana === 6 };
    });
}

function nomeEvento(e) {
    if (e.rotulo === 'abre') return `Abertura de ${e.titulo}`;
    if (e.rotulo === 'fecha') return `Término de ${e.titulo}`;
    return `${e.titulo} está marcado(a) para esse momento`;
}

// Bloco "Calendário" mensal do Moodle, com vencimentos do back-end e feriados da BrasilAPI.
export class Calendario {
    constructor(elemento, { buscarEventos, feriados, cursos = [], hoje = new Date() }) {
        this.elemento = elemento;
        this.buscarEventos = buscarEventos;
        this.feriados = feriados;
        this.cursos = cursos;
        this.hoje = isoDia(new Date(Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())));
        this.cursoFiltro = '';
        this.mostrarFeriados = localStorage.getItem('apnp.calendario.feriados') !== '0';
    }

    async render(ano, mes) {
        this.ano = ano;
        this.mes = mes;
        const corpo = el('div', { class: 'calendarwrapper' });
        limpar(this.elemento).append(this.#cabecalho(), corpo);
        corpo.append(this.#controles(), el('div', { class: 'estado-carregando', role: 'status' },
            el('span', { class: 'spinner-border spinner-border-sm text-secondary me-2' }), 'Carregando...'));

        const mesIso = `${ano}-${dois(mes)}`;
        const [eventos, feriados] = await Promise.allSettled([
            this.buscarEventos(mesIso),
            this.mostrarFeriados ? this.feriados.doAno(ano) : Promise.resolve([]),
        ]);
        limpar(corpo).append(this.#controles());
        if (eventos.status === 'rejected') {
            corpo.append(el('div', { class: 'alert alert-danger mt-2', role: 'alert' }, eventos.reason?.message ?? 'Não foi possível carregar os eventos.',
                el('button', { type: 'button', class: 'btn btn-sm btn-secondary ms-3', onclick: () => this.render(ano, mes) }, 'Tentar novamente')));
            return;
        }
        if (feriados.status === 'rejected') {
            corpo.append(el('div', { class: 'alert alert-warning d-flex align-items-center py-2 mb-2', role: 'alert', 'data-region': 'feriados-erro' },
                icone('fa-triangle-exclamation'), el('span', { class: 'flex-grow-1' }, 'Feriados indisponíveis no momento'),
                el('button', { type: 'button', class: 'btn btn-sm btn-secondary ms-2', onclick: () => this.render(ano, mes) }, 'Tentar novamente')));
        }
        const lista = eventos.value.filter((e) => !this.cursoFiltro || String(e.cursoId) === this.cursoFiltro);
        corpo.append(this.#tabela(lista, feriados.status === 'fulfilled' ? feriados.value : []));
    }

    #cabecalho() {
        const select = el('select', { class: 'select form-select cal_courses_flt ms-1 me-auto me-2 mb-2', name: 'course', id: 'calendar-course-filter' },
            el('option', { value: '' }, 'Todos os cursos'),
            ...this.cursos.map((c) => el('option', { value: String(c.id), selected: String(c.id) === this.cursoFiltro }, c.nomeCompleto)));
        select.addEventListener('change', () => { this.cursoFiltro = select.value; this.render(this.ano, this.mes); });
        const feriados = el('input', { class: 'form-check-input', type: 'checkbox', id: 'mostrar-feriados', checked: this.mostrarFeriados });
        feriados.addEventListener('change', () => {
            this.mostrarFeriados = feriados.checked;
            localStorage.setItem('apnp.calendario.feriados', feriados.checked ? '1' : '0');
            this.render(this.ano, this.mes);
        });
        const novo = el('button', { class: 'btn btn-primary float-sm-end float-end ms-1 mb-2', type: 'button' }, 'Novo evento');
        novo.addEventListener('click', () => {
            const ok = el('button', { type: 'button', class: 'btn btn-primary' }, 'OK');
            const modal = new Modal({ titulo: 'Novo evento', corpo: el('p', { class: 'mb-0' },
                'Os eventos deste calendário vêm das datas das atividades dos cursos (aberturas, vencimentos e términos) e dos feriados nacionais. Para criar um evento, o professor define as datas da atividade na página do curso.'), botoes: [ok] });
            ok.addEventListener('click', () => modal.fechar(true));
            modal.abrir();
        });
        return el('div', { class: 'header d-flex flex-wrap align-items-center p-1' },
            el('label', { class: 'visually-hidden', for: 'calendar-course-filter' }, 'Lista de cursos'), select,
            el('div', { class: 'form-check form-switch mb-2 me-2' }, feriados, el('label', { class: 'form-check-label', for: 'mostrar-feriados' }, 'Mostrar feriados')),
            novo);
    }

    #controles() {
        const anterior = this.mes === 1 ? { ano: this.ano - 1, mes: 12 } : { ano: this.ano, mes: this.mes - 1 };
        const proximo = this.mes === 12 ? { ano: this.ano + 1, mes: 1 } : { ano: this.ano, mes: this.mes + 1 };
        const link = (alvo, classe, conteudo, titulo) => el('a', { href: '#', class: `arrow_link ${classe}`, title: titulo, 'aria-label': titulo,
            onclick: (e) => { e.preventDefault(); this.render(alvo.ano, alvo.mes); } }, ...conteudo);
        return el('div', { class: 'controls' }, el('div', { class: 'calendar-controls' },
            link(anterior, 'previous', [el('span', { class: 'arrow', 'aria-hidden': 'true' }, '◄'), ' ', el('span', { class: 'arrow_text' }, MESES_LONGOS[anterior.mes - 1])], `Mês anterior: ${MESES_LONGOS[anterior.mes - 1]}`),
            el('h4', { class: 'current' }, `${MESES_LONGOS[this.mes - 1]} ${this.ano}`),
            link(proximo, 'next', [el('span', { class: 'arrow_text' }, MESES_LONGOS[proximo.mes - 1]), ' ', el('span', { class: 'arrow', 'aria-hidden': 'true' }, '►')], `Próximo mês: ${MESES_LONGOS[proximo.mes - 1]}`)));
    }

    #tabela(eventos, feriados) {
        const porDia = new Map();
        for (const e of eventos) {
            const dia = e.data.slice(0, 10);
            porDia.set(dia, [...(porDia.get(dia) ?? []), e]);
        }
        const feriadoDoDia = new Map(feriados.map((f) => [f.data, f]));
        const celulas = diasDoMes(this.ano, this.mes);
        const linhas = [];
        for (let i = 0; i < celulas.length; i += 7) {
            linhas.push(el('tr', { 'data-region': 'month-view-week' }, ...celulas.slice(i, i + 7).map((c) => this.#celula(c, porDia.get(c.data) ?? [], feriadoDoDia.get(c.data)))));
        }
        return el('table', { class: 'calendarmonth calendartable mb-0' },
            el('thead', {}, el('tr', {}, ...DIAS_CURTOS.map(([longo, curto]) => el('th', { class: 'header text-xs-center' },
                el('span', { class: 'visually-hidden' }, longo), el('span', { 'aria-hidden': 'true' }, curto))))),
            el('tbody', {}, ...linhas));
    }

    #celula(c, eventos, feriado) {
        if (!c.doMes) return el('td', { class: 'dayblank' }, ' ');
        const classes = ['day', 'text-sm-center', 'text-md-start', c.fimDeSemana ? 'weekend' : '', c.data === this.hoje ? 'today' : '',
            eventos.length ? 'hasevent' : '', feriado ? 'feriado' : ''].filter(Boolean).join(' ');
        const numero = el('span', { class: 'day-number-circle' }, el('span', { class: 'day-number' }, c.dia));
        return el('td', { class: classes, 'data-day': c.dia, title: feriado ? feriado.nome : null },
            el('div', { class: 'text-xs-center' },
                el('span', { class: 'visually-hidden' }, `${eventos.length ? `${eventos.length} evento(s)` : 'Sem eventos'}, ${c.dia} ${MESES_LONGOS[this.mes - 1]}`),
                numero,
                feriado ? el('div', { class: 'calendar-feriado', 'data-region': 'feriado', title: feriado.nome },
                    el('span', { class: 'calendar-circle calendar_event_holiday' }, ' '), el('span', { class: 'eventname' }, feriado.nome)) : null,
                eventos.length ? el('div', { 'data-region': 'day-content' }, el('ul', {},
                    ...eventos.map((e) => el('li', { 'data-region': 'event-item' },
                        el('a', { href: urlAtividade(e.tipo, e.atividadeId) ?? '#', title: nomeEvento(e) },
                            el('span', { class: 'calendar-circle calendar_event_course' }, ' '),
                            el('span', { class: 'eventname' }, nomeEvento(e))))))) : null));
    }
}
