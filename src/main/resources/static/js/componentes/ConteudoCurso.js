import { el, icone, html, limpar } from '../util/dom.js';
import { Atividade } from '../modelos/Atividade.js';
import { Recolhivel, GrupoRecolhivel } from './Recolhivel.js';

// Seções e atividades do curso no formato "Tópicos" do Moodle 5.
export class ConteudoCurso {
    constructor(elemento, { curso, ganchos = {} } = {}) {
        this.elemento = elemento;
        this.curso = curso;
        this.ganchos = ganchos; // T16 (modo de edição) injeta controles por aqui.
    }

    render(secoes) {
        this.secoes = secoes;
        const itens = [];
        const ul = el('ul', { class: 'topics' });
        secoes.forEach((s, n) => ul.append(this.#secao(s, n, itens)));
        limpar(this.elemento).append(el('div', { class: 'course-content' }, ul));
        const link = this.elemento.querySelector('.section-collapsemenu');
        if (link) new GrupoRecolhivel(link, itens);
        this.ganchos.depoisDeRenderizar?.(this.elemento, secoes);
    }

    #secao(s, n, itens) {
        const botao = el('a', { role: 'button', href: `#coursecontentcollapse${n}`, class: 'btn btn-icon me-3 icons-collapse-expand', 'aria-label': s.titulo },
            el('span', { class: 'expanded-icon icon-no-margin p-2', title: 'Contrair' }, icone('fa-chevron-down'), el('span', { class: 'visually-hidden' }, 'Contrair')),
            el('span', { class: 'collapsed-icon icon-no-margin p-2', title: 'Expandir' }, icone('fa-chevron-right'), el('span', { class: 'visually-hidden' }, 'Expandir')));
        const conteudo = el('div', { class: 'content course-content-item-content', id: `coursecontentcollapse${n}` },
            s.resumoHtml ? el('div', { class: 'my-3', 'data-for': 'sectioninfo' }, el('div', { class: 'summarytext' }, el('div', { class: 'no-overflow' }, html(s.resumoHtml)))) : null,
            el('ul', { class: 'section m-0 p-0 img-text d-block', 'data-for': 'cmlist' },
                ...s.atividades.map((dto) => this.#atividade(Atividade.de(dto)))),
            this.ganchos.rodapeSecao?.(s, n) ?? null);
        const cabecalho = el('div', { class: 'course-section-header d-flex', 'data-for': 'section_title' },
            el('div', { class: 'd-flex align-items-center position-relative' },
                botao,
                el('h3', { class: 'h4 sectionname course-content-item d-flex align-self-stretch align-items-center mb-0', 'data-for': 'section_title' },
                    el('a', { href: `#section-${n}` }, s.titulo))),
            el('div', { 'data-region': 'sectionbadges', class: 'sectionbadges d-flex align-items-center ms-2' },
                s.visivel ? null : el('span', { class: 'badge rounded-pill badge-oculto' }, icone('fa-eye-slash'), 'Oculto para estudantes')),
            n === 0 ? el('div', { class: 'flex-fill d-flex justify-content-end me-2 align-self-start mt-2' },
                el('a', { class: 'section-collapsemenu', href: '#', role: 'button' }, 'Contrair tudo')) : el('div', { class: 'flex-fill' }),
            this.ganchos.acoesSecao?.(s, n) ?? null);
        itens.push(new Recolhivel(botao, conteudo, `curso${this.curso.id}.secao${s.id}`));
        return el('li', { id: `section-${n}`, class: `section course-section main clearfix${s.visivel ? '' : ' hidden-section'}`, 'data-for': 'section', 'data-id': s.id },
            el('div', { class: 'section-item' }, cabecalho, conteudo));
    }

    #atividade(a) {
        const modulo = a.modulo() ?? 'label';
        const classes = `activity ${modulo} modtype_${modulo}${a.visivel ? '' : ' dimmed'}`;
        if (a.tipo === 'ROTULO') {
            return el('li', { class: classes, id: `module-${a.id}`, 'data-for': 'cmitem', 'data-id': a.id },
                el('div', { class: 'activity-item focus-control activityinline', 'data-activityname': a.titulo },
                    el('div', { class: 'activity-grid noname-grid' },
                        el('div', { class: 'activity-altcontent text-break' }, el('div', { class: 'no-overflow' }, html(a.descricaoHtml))),
                        this.#selos(a), this.ganchos.acoesAtividade?.(a) ?? null)));
        }
        const nome = el('span', { class: 'instancename' }, a.titulo, el('span', { class: 'accesshide' }, ` ${a.rotuloTipo()}`));
        const datas = a.disponivel ? a.linhasDeData() : [];
        const status = this.#status(a);
        return el('li', { class: classes, id: `module-${a.id}`, 'data-for': 'cmitem', 'data-id': a.id },
            el('div', { class: 'activity-item focus-control', 'data-activityname': a.titulo, 'data-region': 'activity-card' },
                el('div', { class: 'activity-grid' },
                    el('div', { class: 'activity-name-area activity-instance d-flex flex-column me-2' },
                        el('div', { class: `activitytitle modtype_${modulo} position-relative align-self-start` },
                            el('div', { class: 'activityname' },
                                a.disponivel ? el('a', { href: a.url(), class: 'aalink stretched-link' }, nome) : el('span', { class: 'dimmed_text' }, nome))),
                        el('div', { 'data-region': 'activity-dates', class: 'activity-meta' },
                            el('span', { class: 'activity-tipo', 'aria-hidden': 'true' }, a.rotuloTipo()),
                            ...datas.map((linha) => {
                                const [rotulo, ...resto] = linha.split(': ');
                                return el('span', { class: 'activity-data' }, `${rotulo} ${resto.join(': ')}`);
                            }))),
                    status,
                    this.#selos(a),
                    this.ganchos.acoesAtividade?.(a) ?? null,
                    a.restricao ? el('div', { class: 'activity-information' },
                        el('div', { 'data-region': 'availabilityinfo', class: 'availabilityinfo isrestricted' },
                            el('span', { class: 'badge rounded-pill badge-restricted' }, icone('fa-lock'), 'Restrito'),
                            el('span', {}, a.restricao.texto))) : null)));
    }

    /** Status do prazo (tarefa/questionário): encerrado, vence em até 48 h ou aberto. */
    #status(a, agora = Date.now()) {
        if (!a.disponivel) return null;
        const prazo = a.detalhes?.vencimento ?? a.detalhes?.fechamento;
        if (!prazo) return null;
        const falta = new Date(prazo).getTime() - agora;
        if (Number.isNaN(falta)) return null;
        const [texto, tipo] = falta < 0 ? ['Prazo encerrado', 'encerrado'] : falta < 48 * 3600e3 ? ['Vence em breve', 'urgente'] : ['Aberta', 'aberto'];
        return el('span', { class: `status-atividade status-${tipo}` }, texto);
    }

    #selos(a) {
        if (a.visivel) return null;
        return el('div', { class: 'ms-1 align-self-center' }, el('span', { class: 'badge rounded-pill badge-oculto' }, icone('fa-eye-slash'), 'Oculto para estudantes'));
    }
}
