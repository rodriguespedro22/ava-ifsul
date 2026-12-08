import { el, icone, limpar } from '../util/dom.js';
import { Atividade } from '../modelos/Atividade.js';

// Gaveta "Índice do curso": seções recolhíveis e links que rolam até a seção/atividade.
export class IndiceCurso {
    constructor(elemento, { aoNavegar = null } = {}) {
        this.elemento = elemento;
        this.aoNavegar = aoNavegar;
    }

    render(secoes) {
        const raiz = el('div', { id: 'course-index', class: 'courseindex' });
        secoes.forEach((s, n) => raiz.append(this.#secao(s, n)));
        limpar(this.elemento).append(el('nav', { id: 'courseindex', class: 'courseindex', 'aria-label': 'Índice do curso' }, raiz));
    }

    #secao(s, n) {
        const atividades = s.atividades.map((dto) => Atividade.de(dto)).filter((a) => a.tipo !== 'ROTULO');
        const lista = el('ul', { class: 'courseindex-sectioncontent unlist' },
            ...atividades.map((a) => el('li', { class: `courseindex-item d-flex${a.visivel && a.disponivel ? '' : ' dimmed'}` },
                el('a', { href: `#module-${a.id}`, class: 'courseindex-link text-truncate', onclick: (e) => this.#ir(e, `module-${a.id}`) }, a.titulo),
                a.disponivel ? null : el('span', { class: 'courseindex-locked ms-1', title: 'Restrito' }, icone('fa-lock')))));
        const chevron = el('a', { class: 'courseindex-chevron icons-collapse-expand', href: '#', role: 'button', 'aria-expanded': 'true' },
            el('span', { class: 'collapsed-icon icon-no-margin me-1' }, icone('fa-chevron-right'), el('span', { class: 'visually-hidden' }, 'Expandir')),
            el('span', { class: 'expanded-icon icon-no-margin me-1' }, icone('fa-chevron-down'), el('span', { class: 'visually-hidden' }, 'Contrair')));
        chevron.addEventListener('click', (e) => {
            e.preventDefault();
            const fechado = lista.classList.toggle('d-none');
            chevron.classList.toggle('collapsed', fechado);
            chevron.setAttribute('aria-expanded', String(!fechado));
        });
        return el('div', { class: `courseindex-section${s.visivel ? '' : ' dimmed'}`, id: `course-index-section-${s.id}` },
            el('div', { class: 'courseindex-item d-flex courseindex-section-title' },
                chevron,
                el('a', { href: `#section-${n}`, class: 'courseindex-link text-truncate', onclick: (e) => this.#ir(e, `section-${n}`) }, s.titulo)),
            lista);
    }

    #ir(evento, id) {
        evento.preventDefault();
        const alvo = document.getElementById(id);
        if (!alvo) return;
        alvo.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const card = alvo.querySelector('.activity-item') ?? alvo;
        card.classList.add('destacada');
        setTimeout(() => card.classList.remove('destacada'), 1500);
        history.replaceState(null, '', `#${id}`);
        this.aoNavegar?.(id);
    }
}
