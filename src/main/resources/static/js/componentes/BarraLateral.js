import { CONFIG } from '../config.js';
import { api } from '../api/ApiClient.js';
import { Curso } from '../modelos/Curso.js';
import { el } from '../util/dom.js';
import { corDisciplina } from '../util/coresDisciplina.js';
import { Dropdown } from './Dropdown.js';

const LARGURA_GAVETA = 900;
const SVG = 'http://www.w3.org/2000/svg';

function svg(caminhos) {
    const s = document.createElementNS(SVG, 'svg');
    s.setAttribute('viewBox', '0 0 16 16');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');
    for (const [tag, attrs] of caminhos) {
        const p = document.createElementNS(SVG, tag);
        for (const [k, v] of Object.entries(attrs)) p.setAttribute(k, v);
        s.append(p);
    }
    return s;
}

const ICONES = {
    inicio: [['path', { d: 'M2 7l6-5 6 5v7H2z' }]],
    calendario: [['rect', { x: 2, y: 3, width: 12, height: 11, rx: 2 }], ['path', { d: 'M2 6h12M5 1v3M11 1v3' }]],
    notas: [['path', { d: 'M3 13V8M8 13V3M13 13v-7' }]],
    admin: [['circle', { cx: 8, cy: 8, r: 2.5 }], ['path', { d: 'M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.5 1.5M11.5 11.5L13 13M3 13l1.5-1.5M11.5 4.5L13 3' }]],
    menu: [['path', { d: 'M2 4h12M2 8h12M2 12h12' }]],
    fechar: [['path', { d: 'M3 3l10 10M13 3L3 13' }]],
};

function marca() {
    const s = document.createElementNS(SVG, 'svg');
    s.setAttribute('viewBox', '0 0 18 18');
    s.setAttribute('width', '18');
    s.setAttribute('height', '18');
    s.setAttribute('aria-hidden', 'true');
    for (const [x, y, w, h, cor] of [[1, 1, 7, 7, '#fff'], [1, 10, 7, 7, '#c8191e'], [10, 1, 7, 16, '#fff']]) {
        const r = document.createElementNS(SVG, 'rect');
        Object.entries({ x, y, width: w, height: h, rx: 1.5, fill: cor }).forEach(([k, v]) => r.setAttribute(k, v));
        s.append(r);
    }
    return el('span', { class: 'barra-marca' }, s);
}

/** "[2026.2] TSI-4AN - Desenvolvimento X" → "Desenvolvimento X" (nome completo fica no title). */
const nomeCurto = (nome = '') => nome.split(' - ').pop().trim() || nome;

/** Id do curso da página atual (curso, notas, participantes...), para destacar a disciplina. */
function cursoDaPagina() {
    const p = new URLSearchParams(location.search);
    return /^\/(course|grade|user)\//.test(location.pathname) && p.get('id') ? Number(p.get('id')) : null;
}

// Barra lateral fixa (>= 900px) que vira gaveta no celular.
export class BarraLateral {
    constructor(usuario, { ativo = null, cursoAtivo = cursoDaPagina() } = {}) {
        this.usuario = usuario;
        this.ativo = ativo;
        this.cursoAtivo = cursoAtivo;
        this.aoTeclar = this.aoTeclar.bind(this);
        this.aoClicarFora = this.aoClicarFora.bind(this);
    }

    links() {
        const notas = this.cursoAtivo ? `/grade/report.html?id=${this.cursoAtivo}` : '/my/courses.html';
        const links = [
            { chave: 'myhome', texto: 'Início', href: '/my/index.html', icone: 'inicio' },
            { chave: 'calendario', texto: 'Calendário', href: '/my/index.html#calendario', icone: 'calendario' },
            { chave: 'notas', texto: 'Notas', href: notas, icone: 'notas' },
        ];
        if (this.usuario?.ehAdmin()) links.push({ chave: 'siteadminnode', texto: 'Administração', href: '/admin/users.html', icone: 'admin' });
        return links;
    }

    #item({ chave, texto, href, icone }) {
        const ativo = chave === this.ativo;
        return el('a', { class: `barra-item${ativo ? ' ativo' : ''}`, href, 'aria-current': ativo ? 'page' : null }, svg(ICONES[icone]), el('span', {}, texto));
    }

    /** Monta a barra, o botão de menu (celular) e o fundo escuro. */
    elementos() {
        this.listaDisciplinas = el('div', { class: 'barra-grupo', role: 'list' });
        const u = this.usuario;
        this.fecharBtn = el('button', { type: 'button', class: 'barra-fechar', 'aria-label': 'Fechar menu' }, svg(ICONES.fechar));
        this.fecharBtn.addEventListener('click', () => this.fechar());

        this.raiz = el('aside', { id: 'barra-lateral', class: 'barra-lateral d-print-none', 'aria-label': 'Menu lateral' },
            el('div', { class: 'barra-topo' },
                el('a', { class: 'barra-ws', href: CONFIG.paginaInicial ?? '/my/index.html' }, marca(),
                    el('span', {}, el('b', {}, CONFIG.site), el('span', { class: 'barra-sub' }, 'Ambiente virtual'))),
                this.fecharBtn),
            el('nav', { class: 'barra-nav', 'aria-label': 'Navegação principal' },
                el('div', { class: 'barra-grupo' }, ...this.links().map((l) => this.#item(l))),
                el('div', { class: 'barra-rotulo', id: 'barra-rotulo-disciplinas' }, 'Disciplinas'),
                this.listaDisciplinas),
            this.#usuario(u));
        this.listaDisciplinas.setAttribute('aria-labelledby', 'barra-rotulo-disciplinas');

        this.botaoMenu = el('button', { type: 'button', class: 'barra-abrir', 'aria-label': 'Abrir menu', 'aria-controls': 'barra-lateral', 'aria-expanded': 'false' },
            svg(ICONES.menu), el('span', {}, 'Menu'));
        this.botaoMenu.addEventListener('click', () => this.abrir());
        this.topoMovel = el('div', { class: 'barra-movel d-print-none' }, this.botaoMenu,
            el('a', { class: 'barra-ws', href: '/my/index.html' }, marca(), el('b', {}, CONFIG.site)));
        this.fundo = el('div', { class: 'barra-fundo', 'aria-hidden': 'true' });
        this.fundo.addEventListener('click', () => this.fechar());

        window.addEventListener('resize', () => { if (!this.ehGaveta() && this.aberta) this.fechar(false); this.#sincronizarInert(); });
        this.#sincronizarInert();
        this.carregarDisciplinas();
        return [this.topoMovel, this.raiz, this.fundo];
    }

    #usuario(u) {
        const iniciais = u.iniciais?.() || '?';
        const cor = corDisciplina(u.id);
        const botao = el('button', { type: 'button', class: 'barra-eu', 'aria-haspopup': 'true', id: 'user-menu-toggle', 'aria-label': `Menu do usuário: ${u.nomeCompleto()}` },
            el('span', { class: 'barra-avatar', style: `background:${cor.fundo};color:${cor.texto}`, 'aria-hidden': 'true' }, iniciais),
            el('span', { class: 'barra-eu-texto' }, el('b', {}, u.nomeCompleto()),
                el('span', { class: 'barra-sub' }, u.ehAdmin() ? 'Administrador' : (u.email ?? u.username ?? ''))));
        const sair = el('a', { href: '#', class: 'dropdown-item', role: 'menuitem' }, 'Sair');
        sair.addEventListener('click', async (e) => {
            e.preventDefault();
            try { await api.post('/auth/logout'); } finally { window.location.assign('/login/index.html'); }
        });
        const menu = el('div', { id: 'user-action-menu', class: 'dropdown-menu', role: 'menu' },
            el('a', { href: '/user/profile.html', class: 'dropdown-item', role: 'menuitem' }, 'Perfil'),
            el('a', { href: '/user/profile.html?editar=1', class: 'dropdown-item', role: 'menuitem' }, 'Preferências'),
            el('div', { class: 'dropdown-divider' }),
            sair);
        new Dropdown(botao, menu);
        return el('div', { class: 'barra-rodape dropup', 'data-region': 'usermenu' }, botao, menu);
    }

    async carregarDisciplinas() {
        try {
            const hoje = new Date().toISOString().slice(0, 10);
            const cursos = (await api.get('/cursos')).map((c) => new Curso(c))
                .filter((c) => c.situacao(hoje) !== 'passado')
                .sort((a, b) => (a.nomeCompleto ?? '').localeCompare(b.nomeCompleto ?? ''));
            this.listaDisciplinas.replaceChildren(...(cursos.length ? cursos.map((c) => {
                const ativo = c.id === this.cursoAtivo;
                return el('a', { class: `barra-item${ativo ? ' ativo' : ''}`, href: `/course/view.html?id=${c.id}`, role: 'listitem',
                    'aria-current': ativo ? 'page' : null, title: c.nomeCompleto },
                    el('span', { class: 'barra-ponto', style: `background:${corDisciplina(c.id).ponto}`, 'aria-hidden': 'true' }),
                    el('span', { class: 'barra-texto' }, nomeCurto(c.nomeCompleto)));
            }) : [el('span', { class: 'barra-vazio', role: 'listitem' }, 'Nenhuma disciplina')]));
        } catch {
            this.listaDisciplinas.replaceChildren(el('span', { class: 'barra-vazio', role: 'listitem' }, 'Não foi possível carregar'));
        }
    }

    ehGaveta() {
        return window.innerWidth < LARGURA_GAVETA;
    }

    get aberta() {
        return this.raiz.classList.contains('aberta');
    }

    /** No celular, a barra fechada fica fora do foco e da árvore de acessibilidade. */
    #sincronizarInert() {
        const oculta = this.ehGaveta() && !this.aberta;
        this.raiz.inert = oculta;
        this.raiz.toggleAttribute('aria-hidden', oculta);
        if (this.ehGaveta() && this.aberta) this.raiz.setAttribute('aria-modal', 'true'); else this.raiz.removeAttribute('aria-modal');
        this.raiz.setAttribute('role', this.ehGaveta() && this.aberta ? 'dialog' : 'complementary');
    }

    abrir() {
        if (!this.ehGaveta()) return;
        this.raiz.classList.add('aberta');
        this.fundo.classList.add('show');
        this.botaoMenu.setAttribute('aria-expanded', 'true');
        document.body.classList.add('barra-aberta');
        this.#sincronizarInert();
        document.addEventListener('keydown', this.aoTeclar);
        document.addEventListener('pointerdown', this.aoClicarFora);
        requestAnimationFrame(() => this.fecharBtn.focus());
    }

    fechar(devolverFoco = true) {
        this.raiz.classList.remove('aberta');
        this.fundo.classList.remove('show');
        this.botaoMenu.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('barra-aberta');
        this.#sincronizarInert();
        document.removeEventListener('keydown', this.aoTeclar);
        document.removeEventListener('pointerdown', this.aoClicarFora);
        if (devolverFoco) this.botaoMenu.focus();
    }

    aoClicarFora(e) {
        if (!this.raiz.contains(e.target) && !this.botaoMenu.contains(e.target)) this.fechar();
    }

    aoTeclar(e) {
        if (e.key === 'Escape') {
            if (this.raiz.querySelector('.dropdown-menu.show')) return; // o Dropdown fecha primeiro
            e.preventDefault();
            this.fechar();
            return;
        }
        if (e.key !== 'Tab') return;
        const focaveis = [...this.raiz.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')]
            .filter((n) => n.offsetParent !== null);
        if (!focaveis.length) return;
        const [primeiro, ultimo] = [focaveis[0], focaveis[focaveis.length - 1]];
        if (e.shiftKey && (document.activeElement === primeiro || !this.raiz.contains(document.activeElement))) { e.preventDefault(); ultimo.focus(); }
        else if (!e.shiftKey && (document.activeElement === ultimo || !this.raiz.contains(document.activeElement))) { e.preventDefault(); primeiro.focus(); }
    }
}
