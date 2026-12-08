import { Layout } from '../componentes/Layout.js';
import { Dropdown } from '../componentes/Dropdown.js';
import { Estado } from '../componentes/Estado.js';
import { api } from '../api/ApiClient.js';
import { Curso } from '../modelos/Curso.js';
import { el, icone, limpar } from '../util/dom.js';
import { imagemCurso } from '../util/imagemCurso.js';

// Requisito 5: "Meus cursos" (my/courses.html) — agrupamento, busca, ordenação e visão.
const layout = await Layout.montar({ titulo: 'Meus cursos', ativo: 'mycourses', classeBody: 'pagelayout-mycourses path-my' });
const hoje = new Date().toISOString().slice(0, 10);

const prefs = {
    agrupamento: localStorage.getItem('apnp.cursos.agrupamento') ?? 'all',
    ordem: localStorage.getItem('apnp.cursos.ordem') ?? 'fullname',
    visao: localStorage.getItem('apnp.cursos.visao') ?? 'card',
    busca: '',
};

const AGRUPAMENTOS = [
    { divisor: true },
    { valor: 'all', texto: 'Todos', rotulo: 'Mostrar todos os cursos, exceto os cursos removidos da visualização' },
    { divisor: true },
    { valor: 'andamento', texto: 'Em andamento', rotulo: 'Mostrar cursos em andamento' },
    { valor: 'futuro', texto: 'Não iniciados', rotulo: 'Mostrar cursos não iniciados' },
    { valor: 'passado', texto: 'Encerrados', rotulo: 'Mostrar cursos encerrados' },
];
const ORDENS = [{ valor: 'fullname', texto: 'Ordenar por nome do curso' }, { valor: 'recente', texto: 'Ordenar por último acesso' }];
const VISOES = [{ valor: 'card', texto: 'Cartão' }, { valor: 'list', texto: 'Lista' }, { valor: 'summary', texto: 'Resumo' }];

let cursos = [];
const lista = el('div', { 'data-region': 'courses-view' });

function menu(chave, opcoes, rotulo, classe = 'dropdown mb-1 me-1') {
    const texto = el('span', {}, opcoes.find((o) => o.valor === prefs[chave])?.texto);
    const botao = el('button', { type: 'button', class: 'btn btn-outline-secondary dropdown-toggle', 'aria-haspopup': 'true', 'aria-label': rotulo }, texto);
    const ul = el('ul', { class: 'dropdown-menu', role: 'menu' });
    const links = [];
    for (const o of opcoes) {
        if (o.divisor) { ul.append(el('li', { class: 'dropdown-divider', role: 'presentation' })); continue; }
        const a = el('a', { class: `dropdown-item${o.valor === prefs[chave] ? ' active' : ''}`, href: '#', role: 'menuitem', 'aria-label': o.rotulo ?? o.texto }, o.texto);
        a.addEventListener('click', (e) => {
            e.preventDefault();
            prefs[chave] = o.valor;
            localStorage.setItem(`apnp.cursos.${chave}`, o.valor);
            texto.textContent = o.texto;
            links.forEach((l) => l.classList.toggle('active', l === a));
            dd.fechar();
            desenhar();
        });
        links.push(a);
        ul.append(el('li', {}, a));
    }
    const dd = new Dropdown(botao, ul);
    return el('div', { class: `${classe} position-relative` }, botao, ul);
}

function busca() {
    const entrada = el('input', { type: 'text', class: 'form-control withclear rounded', placeholder: 'Buscar', name: 'search', autocomplete: 'off', id: 'busca-cursos' });
    let t;
    entrada.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { prefs.busca = entrada.value.trim().toLowerCase(); desenhar(); }, 300); });
    return el('div', { class: 'mb-1 me-1 flex-grow-1' }, el('div', { class: 'd-flex flex-wrap align-items-center simplesearchform' },
        el('div', { class: 'input-group searchbar w-100' },
            el('label', { for: 'busca-cursos' }, el('span', { class: 'visually-hidden' }, 'Buscar cursos')), entrada)));
}

function filtrados() {
    let r = cursos.filter((c) => prefs.agrupamento === 'all' || c.situacao(hoje) === prefs.agrupamento);
    if (prefs.busca) r = r.filter((c) => `${c.nomeCompleto} ${c.nomeBreve} ${c.categoria}`.toLowerCase().includes(prefs.busca));
    return prefs.ordem === 'fullname' ? [...r].sort((a, b) => a.nomeCompleto.localeCompare(b.nomeCompleto, 'pt-BR')) : [...r].sort((a, b) => b.id - a.id);
}

function cartao(c) {
    return el('div', { class: 'col d-flex px-1' },
        el('div', { class: 'card course-card mx-1 w-100', role: 'listitem', 'data-region': 'course-content', 'data-course-id': c.id },
            el('a', { href: c.urlView(), tabindex: '-1' }, el('div', { class: 'card-img-top', style: `background-image: ${imagemCurso(c.id)}` },
                el('span', { class: 'visually-hidden' }, c.nomeCompleto))),
            el('div', { class: 'card-body pe-1 course-info-container' },
                el('div', { class: 'd-flex align-items-start' }, el('div', { class: 'w-100 text-truncate' },
                    el('a', { href: c.urlView(), class: 'aalink coursename me-2 mb-1' },
                        el('span', { class: 'visually-hidden' }, 'Nome do curso'),
                        el('span', { class: 'multiline', title: c.nomeCompleto }, c.nomeCompleto)),
                    el('div', { class: 'text-muted muted d-flex flex-wrap' },
                        el('span', { class: 'visually-hidden' }, 'Categoria do curso'),
                        el('span', { class: 'categoryname text-truncate' }, c.categoriaCurta()))))),
            el('div', { class: 'd-flex align-items-start' },
                el('div', { class: 'card-footer border-0 bg-white w-100' },
                    c.meuPapel ? el('small', { class: 'text-muted' }, c.meuPapel === 'PROFESSOR' ? 'Professor' : 'Estudante') : null))));
}

function itemLista(c, resumo = false) {
    return el('div', { class: resumo ? 'course-summaryitem d-flex gap-3' : 'course-listitem', role: 'listitem' },
        el('div', { class: 'courseimage', style: `background-image: ${imagemCurso(c.id)}` }),
        el('div', { class: 'flex-grow-1 min-w-0' },
            el('div', { class: 'text-muted small' }, c.categoriaCurta()),
            el('a', { href: c.urlView(), class: 'aalink coursename' }, c.nomeCompleto),
            resumo && c.resumo ? el('p', { class: 'mb-0 mt-2' }, c.resumo) : null));
}

function desenhar() {
    const r = filtrados();
    if (!r.length) {
        limpar(lista).append(el('div', { class: 'text-xs-center text-center mt-3' },
            el('img', { src: '/img/courses.svg', alt: '', style: 'height: 70px; width: 70px' }),
            el('p', { class: 'text-muted mt-3' }, 'Nenhum curso')));
        return;
    }
    if (prefs.visao === 'card') {
        limpar(lista).append(el('div', { class: 'card-grid mx-0 row row-cols-1 row-cols-sm-2 row-cols-lg-3', role: 'list' }, ...r.map(cartao)));
    } else {
        limpar(lista).append(el('div', { role: 'list' }, ...r.map((c) => itemLista(c, prefs.visao === 'summary'))));
    }
}

layout.regiao.append(el('section', { class: 'block-region', 'aria-label': 'Blocos de conteúdo principal' },
    el('section', { class: 'block_myoverview block card mb-3', role: 'region', 'aria-labelledby': 'resumo-cursos' },
        el('div', { class: 'card-body p-3' },
            el('h3', { class: 'visually-hidden', id: 'resumo-cursos' }, 'Resumo dos cursos'),
            el('div', { class: 'card-text content' },
                el('div', { role: 'search', 'data-region': 'filter', class: 'd-flex align-items-center my-2', 'aria-label': 'Controles do resumo de cursos' },
                    el('div', { class: 'd-flex flex-wrap gap-1 align-items-center w-100' },
                        menu('agrupamento', AGRUPAMENTOS, 'Menu suspenso de agrupamento'),
                        busca(),
                        el('div', { class: 'mb-1 me-1 d-flex flex-wrap align-items-center' }, menu('ordem', ORDENS, 'Menu suspenso de ordenação', 'dropdown')),
                        menu('visao', VISOES, 'Mostrar menu', 'dropdown mb-1'))),
                el('div', { class: 'container-fluid p-0' }, lista))))));

async function carregar() {
    Estado.carregando(lista);
    try {
        cursos = (await api.get('/cursos')).map((c) => new Curso(c));
        desenhar();
    } catch (erro) {
        Estado.erro(lista, erro.message, carregar);
    }
}
carregar();
