import { Layout } from '../componentes/Layout.js';
import { Dropdown } from '../componentes/Dropdown.js';
import { Estado } from '../componentes/Estado.js';
import { api } from '../api/ApiClient.js';
import { Curso } from '../modelos/Curso.js';
import { el, icone, limpar } from '../util/dom.js';
import { corDisciplina } from '../util/coresDisciplina.js';
import { formatarNota } from '../util/notas.js';

// Requisito 5: "Meus cursos" (my/courses.html) — agrupamento, busca, ordenação e visão.
const layout = await Layout.montar({ titulo: 'Meus cursos', ativo: 'mycourses', classeBody: 'pagelayout-mycourses path-my' });
const hoje = new Date().toISOString().slice(0, 10);

const prefs = {
    agrupamento: localStorage.getItem('apnp.cursos.agrupamento') ?? 'all',
    ordem: localStorage.getItem('apnp.cursos.ordem') ?? 'fullname',
    visao: localStorage.getItem('apnp.cursos.visao') === 'summary' ? 'summary' : 'list',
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
const VISOES = [{ valor: 'list', texto: 'Lista' }, { valor: 'summary', texto: 'Resumo' }];

let cursos = [];
let progresso = new Map();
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

// Linha da disciplina: ponto de cor, nome, professor/categoria, progresso e média.
function linha(c, resumo = false) {
    const cor = corDisciplina(c.id);
    const p = progresso.get(c.id);
    const pct = p && p.total ? Math.round((p.concluidas / p.total) * 100) : null;
    const detalhe = [p?.professor, c.categoriaCurta(), p && p.total ? `${p.concluidas} de ${p.total} atividades` : null,
        c.meuPapel === 'PROFESSOR' ? 'Você é professor' : null].filter(Boolean).join(' · ');
    const temMedia = p && p.media !== null && p.media !== undefined;
    return el('li', { class: 'linha-disciplina', 'data-course-id': c.id, style: `--disc-fundo:${cor.fundo};--disc-texto:${cor.texto};--disc-ponto:${cor.ponto}` },
        el('span', { class: 'ponto-disciplina', 'aria-hidden': 'true' }),
        el('div', { class: 'linha-texto' },
            el('a', { href: c.urlView(), class: 'coursename' }, c.nomeCompleto),
            el('span', { class: 'linha-detalhe' }, detalhe),
            resumo && c.resumo ? el('p', { class: 'linha-resumo' }, c.resumo) : null),
        pct === null ? null : el('div', { class: 'linha-progresso', role: 'img', 'aria-label': `Progresso: ${pct}%` },
            el('span', { class: 'barra' }, el('i', { style: `width:${pct}%` })), el('span', { class: 'pct' }, `${pct}%`)),
        el('span', { class: `linha-nota${temMedia ? '' : ' vazia'}`, title: 'Média' },
            el('span', { class: 'visually-hidden' }, 'Média: '), temMedia ? formatarNota(p.media) : '–'));
}

function desenhar() {
    const r = filtrados();
    if (!r.length) {
        limpar(lista).append(el('div', { class: 'text-xs-center text-center mt-3' },
            el('img', { src: '/img/courses.svg', alt: '', style: 'height: 70px; width: 70px' }),
            el('p', { class: 'text-muted mt-3' }, prefs.busca ? 'Nenhuma disciplina encontrada para esta busca.' : 'Nenhuma disciplina neste filtro.')));
        return;
    }
    limpar(lista).append(el('ul', { class: 'lista-disciplinas' }, ...r.map((c) => linha(c, prefs.visao === 'summary'))));
}

layout.regiao.append(el('section', { class: 'block-region', 'aria-label': 'Blocos de conteúdo principal' },
    el('section', { class: 'block_myoverview painel-cursos mb-3', role: 'region', 'aria-labelledby': 'resumo-cursos' },
        el('div', {},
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
        const [dados, prog] = await Promise.all([api.get('/cursos'), api.get('/painel/progresso').catch(() => [])]);
        cursos = dados.map((c) => new Curso(c));
        progresso = new Map((prog ?? []).map((p) => [p.cursoId, p]));
        desenhar();
    } catch (erro) {
        Estado.erro(lista, erro.message, carregar);
    }
}
carregar();
