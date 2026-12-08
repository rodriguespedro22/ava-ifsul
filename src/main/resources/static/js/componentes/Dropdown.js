// Requisito 4: componente que cria/remove a classe e o listener de fechar.
export class Dropdown {
    static #aberto = null;

    constructor(botao, menu) {
        this.botao = botao;
        this.menu = menu;
        this.fecharFora = (e) => {
            if (!this.menu.contains(e.target) && !this.botao.contains(e.target)) this.fechar();
        };
        this.fecharEsc = (e) => { if (e.key === 'Escape') { this.fechar(); this.botao.focus(); } };
        // Sem o Popper do Bootstrap: este atributo liga as regras de CSS que posicionam o menu
        // logo abaixo do botão (top: 100%) e, com .dropdown-menu-end, alinhado pela direita.
        menu.setAttribute('data-bs-popper', 'static');
        botao.setAttribute('aria-expanded', 'false');
        botao.addEventListener('click', (e) => { e.preventDefault(); this.alternar(); });
    }

    abrir() {
        if (Dropdown.#aberto && Dropdown.#aberto !== this) Dropdown.#aberto.fechar();
        this.menu.classList.add('show');
        this.botao.classList.add('show');
        this.botao.setAttribute('aria-expanded', 'true');
        this.manterNaTela();
        document.addEventListener('click', this.fecharFora);
        document.addEventListener('keydown', this.fecharEsc);
        Dropdown.#aberto = this;
    }

    fechar() {
        this.menu.classList.remove('show');
        this.botao.classList.remove('show');
        this.botao.setAttribute('aria-expanded', 'false');
        document.removeEventListener('click', this.fecharFora);
        document.removeEventListener('keydown', this.fecharEsc);
        if (Dropdown.#aberto === this) Dropdown.#aberto = null;
    }

    /** Se o menu passar da borda da janela, desloca-o para dentro (8 px de margem). */
    manterNaTela() {
        this.menu.style.transform = '';
        const r = this.menu.getBoundingClientRect();
        const margem = 8;
        let dx = 0;
        if (r.right > window.innerWidth - margem) dx = window.innerWidth - margem - r.right;
        if (r.left + dx < margem) dx = margem - r.left;
        if (dx) this.menu.style.transform = `translateX(${Math.round(dx)}px)`;
    }

    alternar() {
        this.menu.classList.contains('show') ? this.fechar() : this.abrir();
    }
}
