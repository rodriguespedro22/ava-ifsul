import { CONFIG } from '../config.js';
import { ESTADO } from '../estado.js';
import { api } from '../api/ApiClient.js';
import { el, icone } from '../util/dom.js';
import { Dropdown } from './Dropdown.js';

const LINKS = [
    { chave: 'home', texto: 'Página inicial', href: '/index.html' },
    { chave: 'myhome', texto: 'Painel', href: '/my/index.html' },
    { chave: 'mycourses', texto: 'Meus cursos', href: '/my/courses.html' },
];
const LINK_ADMIN = { chave: 'siteadminnode', texto: 'Administração do site', href: '/admin/users.html' };

// Barra superior do Boost: navegação primária, notificações, mensagens, menu do usuário e modo de edição.
export class Navbar {
    constructor(usuario, { ativo = null, podeEditar = false } = {}) {
        this.usuario = usuario;
        this.ativo = ativo;
        this.podeEditar = podeEditar;
    }

    links() {
        return this.usuario?.ehAdmin() ? [...LINKS, LINK_ADMIN] : LINKS;
    }

    elemento() {
        const hamburguer = el('button', { class: 'navbar-toggler aabtn d-block d-md-none px-1 my-1 border-0', type: 'button', 'data-gaveta': 'primaria' },
            el('span', { class: 'navbar-toggler-icon' }), el('span', { class: 'visually-hidden' }, 'Painel lateral'));
        const nav = el('nav', { class: 'navbar fixed-top bg-body navbar-expand', 'aria-label': 'Navegação no site' },
            el('div', { class: 'container-fluid' },
                hamburguer,
                el('a', { href: CONFIG.paginaInicial, class: 'navbar-brand d-none d-md-flex align-items-center m-0 me-4 p-0 aabtn' }, CONFIG.site),
                el('div', { class: 'primary-navigation d-none d-md-flex' },
                    el('nav', { class: 'moremenu navigation' },
                        el('ul', { role: 'menubar', class: 'nav more-nav navbar-nav' },
                            ...this.links().map((l) => el('li', { 'data-key': l.chave, class: 'nav-item', role: 'none' },
                                el('a', { role: 'menuitem', class: `nav-link${l.chave === this.ativo ? ' active' : ''}`, href: l.href,
                                    'aria-current': l.chave === this.ativo ? 'true' : null }, l.texto))),
                            this.#botaoMais()))),
                el('div', { id: 'usernavigation', class: 'navbar-nav ms-auto h-100' },
                    this.#notificacoes(), this.#mensagens(),
                    this.#menuUsuario(),
                    this.podeEditar ? this.#modoEdicao() : null)));
        this.raiz = nav;
        // Como o "moremenu" do Boost: links que não cabem vão para o menu "Mais".
        requestAnimationFrame(() => this.ajustarMais());
        let t;
        window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => this.ajustarMais(), 100); });
        return nav;
    }

    #botaoMais() {
        const botao = el('a', { class: 'dropdown-toggle nav-link', href: '#', role: 'menuitem', 'aria-haspopup': 'true', tabindex: '-1' }, 'Mais');
        const menu = el('ul', { class: 'dropdown-menu dropdown-menu-start', role: 'menu' });
        new Dropdown(botao, menu);
        return el('li', { class: 'dropdown nav-item d-none', role: 'none', 'data-region': 'morebutton' }, botao, menu);
    }

    ajustarMais() {
        const area = this.raiz?.querySelector('.primary-navigation');
        if (!area || getComputedStyle(area).display === 'none') return;
        const ul = area.querySelector('ul.more-nav');
        const mais = ul.querySelector('[data-region="morebutton"]');
        const menu = mais.querySelector('.dropdown-menu');
        for (const li of [...menu.children]) {
            li.querySelector('a').className = li.dataset.classe;
            ul.insertBefore(li, mais);
        }
        mais.classList.add('d-none');
        const cabe = () => ul.scrollWidth <= area.clientWidth;
        if (cabe()) return;
        mais.classList.remove('d-none');
        const itens = [...ul.querySelectorAll(':scope > li[data-key]')];
        while (!cabe() && itens.length) {
            const li = itens.pop();
            const a = li.querySelector('a');
            li.dataset.classe = a.className;
            a.className = `dropdown-item${a.classList.contains('active') ? ' active' : ''}`;
            menu.prepend(li);
        }
        mais.querySelector('.nav-link').classList.toggle('active', Boolean(menu.querySelector('.active')));
    }

    #notificacoes() {
        const toggle = el('div', { class: 'popover-region-toggle nav-link icon-no-margin', role: 'button', tabindex: '0',
            'aria-label': 'Mostrar janela de notificações sem novas notificações', title: 'Mostrar janela de notificações sem novas notificações' },
            icone('fa-bell'));
        const regiao = el('div', { class: 'popover-region collapsed popover-region-notifications', id: 'nav-notification-popover-container' },
            toggle,
            el('div', { class: 'popover-region-container', role: 'dialog', 'aria-label': 'Janela de notificação' },
                el('div', { class: 'popover-region-header-container' },
                    el('h3', { class: 'popover-region-header-text' }, 'Notificações'),
                    el('div', { class: 'popover-region-header-actions' },
                        el('button', { type: 'button', class: 'btn btn-sm btn-link m-0 py-0 icon-no-margin', title: 'Marcar tudo como lido', 'aria-label': 'Marcar tudo como lido' }, icone('fa-check')),
                        el('button', { type: 'button', class: 'btn btn-sm btn-link m-0 py-0 icon-no-margin', title: 'Fechar', 'aria-label': 'Fechar', onclick: () => regiao.classList.add('collapsed') }, icone('fa-xmark')))),
                el('div', { class: 'popover-region-content-container' }, el('p', { class: 'mt-3' }, 'Você não tem notificações')),
                el('div', { class: 'popover-region-footer-container' }, el('div', { class: 'popover-region-seeall-text' }, 'Mostrar todos'))));
        const alternar = () => regiao.classList.toggle('collapsed');
        toggle.addEventListener('click', alternar);
        toggle.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar(); } });
        document.addEventListener('click', (e) => { if (!regiao.contains(e.target)) regiao.classList.add('collapsed'); });
        return regiao;
    }

    #mensagens() {
        return el('div', { class: 'popover-region collapsed', 'data-region': 'popover-region-messages' },
            el('a', { class: 'nav-link popover-region-toggle position-relative icon-no-margin', href: '#', role: 'button',
                'aria-label': 'Alternar menu de mensagens', title: 'Alternar menu de mensagens', onclick: (e) => e.preventDefault() },
                icone('fa-message')));
    }

    #modoEdicao() {
        const entrada = el('input', { type: 'checkbox', class: 'form-check-input', id: 'apnp-modo-edicao', role: 'switch', checked: ESTADO.modoEdicao });
        entrada.addEventListener('change', () => {
            ESTADO.modoEdicao = entrada.checked;
            document.body.classList.toggle('editing', entrada.checked);
            document.dispatchEvent(new CustomEvent('apnp:modo-edicao', { detail: entrada.checked }));
        });
        document.body.classList.toggle('editing', ESTADO.modoEdicao);
        return el('form', { class: 'editmode-switch-form d-flex align-items-center', onsubmit: (e) => e.preventDefault() },
            el('label', { class: 'me-2 mb-0', for: 'apnp-modo-edicao' }, 'Modo de edição'),
            el('div', { class: 'form-check form-switch mb-0' }, entrada));
    }

    #menuUsuario() {
        const u = this.usuario;
        const botao = el('a', { href: '#', role: 'button', id: 'user-menu-toggle', 'aria-label': 'Menu do usuário', 'aria-haspopup': 'true', class: 'btn dropdown-toggle' },
            el('span', { class: 'userbutton' }, el('span', { class: 'avatars' },
                el('span', { class: 'avatar current' }, el('img', { src: '/img/avatar.svg', class: 'userpicture defaultuserpic', width: '35', height: '35', alt: '' })))));
        const sair = el('a', { href: '#', class: 'dropdown-item', role: 'menuitem' }, 'Sair');
        sair.addEventListener('click', async (e) => {
            e.preventDefault();
            try { await api.post('/auth/logout'); } finally { window.location.assign('/login/index.html'); }
        });
        const menu = el('div', { id: 'user-action-menu', class: 'dropdown-menu dropdown-menu-end' },
            el('div', { class: 'dropdown-item-text text-truncate fw-bold small pb-2' }, u.nomeCompleto()),
            el('a', { href: '/user/profile.html', class: 'dropdown-item', role: 'menuitem' }, 'Perfil'),
            el('a', { href: '/grade/overview.html', class: 'dropdown-item', role: 'menuitem' }, 'Notas'),
            el('a', { href: '/my/index.html#calendario', class: 'dropdown-item', role: 'menuitem' }, 'Calendário'),
            el('div', { class: 'dropdown-divider' }),
            el('a', { href: '/user/profile.html?editar=1', class: 'dropdown-item', role: 'menuitem' }, 'Preferências'),
            el('div', { class: 'dropdown-divider' }),
            sair);
        const dropdown = el('div', { class: 'dropdown' }, botao, menu);
        new Dropdown(botao, menu);
        return el('div', { class: 'd-flex align-items-stretch usermenu-container', 'data-region': 'usermenu' },
            el('div', { class: 'usermenu' }, dropdown));
    }

    /** Gaveta primária (menu hambúrguer no celular). */
    gavetaPrimaria() {
        return el('div', { id: 'theme_boost-drawers-primary', class: 'drawer drawer-left drawer-primary d-print-none' },
            el('div', { class: 'drawerheader' },
                el('span', { class: 'sitename' }, CONFIG.site),
                el('button', { class: 'btn btn-icon drawertoggle', 'data-fechar': 'primaria', 'aria-label': 'Fechar painel lateral' }, icone('fa-xmark'))),
            el('div', { class: 'drawercontent' },
                el('div', { class: 'list-group' },
                    ...this.links().map((l) => el('a', { href: l.href, class: `list-group-item list-group-item-action${l.chave === this.ativo ? ' active' : ''}` }, l.texto)))));
    }
}
