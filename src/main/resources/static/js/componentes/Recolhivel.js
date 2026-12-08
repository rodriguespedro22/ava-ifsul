// Seções recolhíveis com chevron + "Contrair tudo / Expandir tudo".
export class Recolhivel {
    constructor(botao, conteudo, chave = null) {
        this.botao = botao;
        this.conteudo = conteudo;
        this.chave = chave ? `apnp.recolhido.${chave}` : null;
        botao.addEventListener('click', (e) => { e.preventDefault(); this.alternar(); });
        if (this.chave && localStorage.getItem(this.chave) === '1') this.contrair(false);
        else this.expandir(false);
    }

    get aberto() {
        return !this.conteudo.classList.contains('d-none');
    }

    expandir(salvar = true) {
        this.conteudo.classList.remove('d-none');
        this.botao.classList.remove('collapsed');
        this.botao.setAttribute('aria-expanded', 'true');
        if (salvar && this.chave) localStorage.removeItem(this.chave);
        this.botao.dispatchEvent(new CustomEvent('apnp:recolhivel', { bubbles: true }));
    }

    contrair(salvar = true) {
        this.conteudo.classList.add('d-none');
        this.botao.classList.add('collapsed');
        this.botao.setAttribute('aria-expanded', 'false');
        if (salvar && this.chave) localStorage.setItem(this.chave, '1');
        this.botao.dispatchEvent(new CustomEvent('apnp:recolhivel', { bubbles: true }));
    }

    alternar() {
        this.aberto ? this.contrair() : this.expandir();
    }
}

/** Liga o link "Contrair tudo / Expandir tudo" a um conjunto de Recolhivel. */
export class GrupoRecolhivel {
    constructor(link, itens) {
        this.link = link;
        this.itens = itens;
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const contrair = this.itens.some((i) => i.aberto);
            this.itens.forEach((i) => (contrair ? i.contrair() : i.expandir()));
        });
        document.addEventListener('apnp:recolhivel', () => this.atualizar());
        this.atualizar();
    }

    atualizar() {
        const algumAberto = this.itens.some((i) => i.aberto);
        this.link.textContent = algumAberto ? 'Contrair tudo' : 'Expandir tudo';
    }
}
