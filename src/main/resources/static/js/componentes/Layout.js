import { CONFIG } from '../config.js';
import { ESTADO } from '../estado.js';
import { api } from '../api/ApiClient.js';
import { Usuario } from '../modelos/Usuario.js';
import { el, icone, limpar } from '../util/dom.js';
import { Navbar } from './Navbar.js';
import { Gaveta } from './Gaveta.js';

// Monta a "casca" do tema Boost em volta do conteúdo de cada página.
export class Layout {
    /**
     * @param {{ titulo: string, tituloAba?: string, trilha?: {texto, href?}[], abas?: {texto, href, ativa?}[], ativo?: string,
     *   gavetaIndice?: string, gavetaBlocos?: boolean, limitada?: boolean, podeEditar?: boolean|function(Usuario):boolean,
     *   classeBody?: string, imagem?: Node, semTitulo?: boolean }} opcoes
     */
    static async montar(opcoes) {
        const layout = new Layout(opcoes);
        await layout.carregarUsuario();
        layout.renderizar();
        return layout;
    }

    constructor(opcoes) {
        this.opcoes = opcoes;
        this.usuario = null;
    }

    async carregarUsuario() {
        this.usuario = new Usuario(await api.get('/auth/me'));
        ESTADO.usuario = this.usuario;
    }

    renderizar() {
        const o = this.opcoes;
        document.title = `${o.tituloAba ?? o.titulo} | ${CONFIG.site}`;
        document.body.className = ['theme', 'uses-drawers', 'jsenabled', o.classeBody, o.limitada ? 'limitedwidth' : ''].filter(Boolean).join(' ');
        const podeEditar = typeof o.podeEditar === 'function' ? o.podeEditar(this.usuario) : Boolean(o.podeEditar);
        const navbar = new Navbar(this.usuario, { ativo: o.ativo, podeEditar });

        this.regiao = el('div', { id: 'region-main', role: 'main' }, el('span', { id: 'maincontent' }));
        this.acoesCabecalho = el('div', { class: 'header-actions-container ms-auto' });
        this.titulo = el('h1', { class: 'h2' }, o.titulo);
        const cabecalho = el('header', { id: 'page-header', class: 'header-maxwidth d-print-none' },
            el('div', { class: 'w-100' },
                el('div', { class: 'd-flex flex-wrap' },
                    el('div', { id: 'page-navbar' }, this.#trilha(o.trilha ?? []))),
                el('div', { class: 'd-flex align-items-center' },
                    el('div', { class: 'me-auto d-flex flex-column' },
                        o.semTitulo ? null : el('div', {},
                            el('div', { class: 'page-context-header d-flex flex-wrap align-items-center mb-2' },
                                o.imagem ? el('div', { class: 'page-header-image' }, o.imagem) : null,
                                el('div', { class: 'page-header-headings' }, this.titulo)))),
                    this.acoesCabecalho)));

        const toggles = el('div', { class: 'drawer-toggles d-flex' });
        const pagina = el('div', { id: 'page', class: 'drawers drag-container' },
            el('div', { id: 'topofscroll', class: 'main-inner' },
                toggles,
                cabecalho,
                el('div', { id: 'page-content', class: 'pb-3 d-print-block' },
                    el('div', { id: 'region-main-box', class: 'region-main-box' },
                        o.abas ? this.#abas(o.abas) : null,
                        this.regiao))),
            this.#rodape());

        const primaria = navbar.gavetaPrimaria();
        limpar(document.body).append(
            el('div', { id: 'page-wrapper', class: 'd-print-block' },
                el('div', {}, el('a', { class: 'visually-hidden-focusable', href: '#maincontent' }, 'Ir para o conteúdo principal')),
                navbar.elemento(), primaria, pagina));

        // A gaveta primária (celular) e as gavetas de índice/blocos.
        const gPrimaria = new Gaveta(primaria, 'primaria', 'primaria');
        gPrimaria.fechar(false);
        document.querySelectorAll('[data-gaveta="primaria"]').forEach((b) => b.addEventListener('click', () => gPrimaria.alternar()));
        primaria.querySelector('[data-fechar]')?.addEventListener('click', () => gPrimaria.fechar());

        if (o.gavetaIndice) {
            this.indice = el('div', { class: 'drawercontent drag-container' });
            const gaveta = el('div', { id: 'theme_boost-drawers-courseindex', class: 'drawer drawer-left d-print-none' },
                el('div', { class: 'drawerheader' },
                    el('button', { class: 'btn btn-icon drawertoggle', title: 'Fechar índice do curso', 'aria-label': 'Fechar índice do curso' }, icone('fa-xmark'))),
                this.indice);
            document.querySelector('#page-wrapper').insertBefore(gaveta, pagina);
            const toggler = el('div', { class: 'drawer-toggler drawer-left-toggle open-nav d-print-none' },
                el('button', { class: 'btn icon-no-margin', title: o.gavetaIndice, 'aria-label': o.gavetaIndice },
                    el('span', { class: 'visually-hidden' }, o.gavetaIndice), icone('fa-list')));
            toggles.append(toggler);
            this.gavetaIndice = new Gaveta(gaveta, 'left', 'indice').vincular(toggler);
            toggler.querySelector('button').addEventListener('click', () => this.gavetaIndice.abrir());
            gaveta.querySelector('.drawertoggle').addEventListener('click', () => this.gavetaIndice.fechar());
        }
        if (o.gavetaBlocos) {
            this.blocos = el('div', { class: 'drawercontent drag-container' });
            const gaveta = el('div', { id: 'theme_boost-drawers-blocks', class: 'drawer drawer-right d-print-none' },
                el('div', { class: 'drawerheader' },
                    el('button', { class: 'btn btn-icon drawertoggle', title: 'Fechar gaveta de blocos', 'aria-label': 'Fechar gaveta de blocos' }, icone('fa-xmark'))),
                this.blocos);
            document.querySelector('#page-wrapper').insertBefore(gaveta, pagina);
            const toggler = el('div', { class: 'drawer-toggler drawer-right-toggle ms-auto d-print-none' },
                el('button', { class: 'btn icon-no-margin', title: 'Abrir gaveta de blocos', 'aria-label': 'Abrir gaveta de blocos' },
                    el('span', { class: 'visually-hidden' }, 'Abrir gaveta de blocos'), icone('fa-chevron-left')));
            toggles.append(toggler);
            this.gavetaBlocos = new Gaveta(gaveta, 'right', 'blocos').vincular(toggler);
            toggler.querySelector('button').addEventListener('click', () => this.gavetaBlocos.abrir());
            gaveta.querySelector('.drawertoggle').addEventListener('click', () => this.gavetaBlocos.fechar());
        }
    }

    #trilha(itens) {
        if (!itens.length) return el('nav', { 'aria-label': 'Barra de navegação' });
        return el('nav', { 'aria-label': 'Barra de navegação' },
            el('ol', { class: 'breadcrumb' },
                ...itens.map((i, n) => el('li', { class: 'breadcrumb-item' },
                    i.href && n < itens.length - 1 ? el('a', { href: i.href }, i.texto) : el('span', {}, i.texto)))));
    }

    #abas(abas) {
        return el('div', { class: 'secondary-navigation d-print-none' },
            el('nav', { class: 'moremenu navigation' },
                el('ul', { role: 'menubar', class: 'nav more-nav nav-tabs' },
                    ...abas.map((a) => el('li', { class: 'nav-item', role: 'none' },
                        el('a', { role: 'menuitem', class: `nav-link${a.ativa ? ' active active_tree_node' : ''}`, href: a.href,
                            'aria-current': a.ativa ? 'true' : null }, a.texto))))));
    }

    #rodape() {
        const conteudo = el('div', { class: 'footer-content-popover container', 'data-region': 'footer-content-popover' },
            el('div', { class: 'footer-section p-3 border-bottom' },
                el('div', { class: 'logininfo' }, 'Você acessou como ',
                    el('a', { href: '/user/profile.html' }, this.usuario.nomeCompleto()), ' (',
                    el('a', { href: '#', onclick: async (e) => { e.preventDefault(); try { await api.post('/auth/logout'); } finally { location.assign('/login/index.html'); } } }, 'Sair'), ')'),
                el('div', { class: 'tool_dataprivacy' }, el('a', { href: '#' }, 'Resumo de retenção de dados')),
                el('div', {}, el('a', { class: 'mobilelink', href: '#' }, 'Baixar o aplicativo móvel.'))),
            el('div', { class: 'footer-section p-3' }, el('div', {}, 'Fornecido por ', el('a', { href: 'https://moodle.com' }, 'Moodle'))));
        const botao = el('button', { class: 'btn btn-icon rounded-circle bg-secondary btn-footer-popover', 'aria-label': 'Mostrar rodapé' }, icone('fa-question'));
        botao.addEventListener('click', () => conteudo.classList.toggle('show'));
        return el('footer', { id: 'page-footer', class: 'footer-popover bg-white' },
            el('div', { 'data-region': 'footer-container-popover' }, botao), conteudo);
    }

    definirTitulo(texto, tituloAba = texto) {
        this.titulo.textContent = texto;
        document.title = `${tituloAba} | ${CONFIG.site}`;
    }
}
