import { qs } from '../util/dom.js';

const LARGURA_OVERLAY = 992;

// Gaveta lateral do Boost (índice do curso à esquerda, blocos à direita).
export class Gaveta {
    constructor(elemento, lado, chave) {
        this.elemento = elemento;
        this.lado = lado;
        this.chave = `apnp.gaveta.${chave}`;
        this.pagina = qs('#page');
        this.fundo = qs('.drawer-backdrop') ?? this.#criarFundo();
        this.togglers = [];
        const salvo = sessionStorage.getItem(this.chave);
        const padrao = window.innerWidth >= LARGURA_OVERLAY;
        if (salvo === null ? padrao : salvo === '1' && window.innerWidth >= LARGURA_OVERLAY) this.abrir(false);
        window.addEventListener('resize', () => this.#ajustar());
    }

    #criarFundo() {
        const f = document.createElement('div');
        f.className = 'drawer-backdrop';
        f.addEventListener('click', () => document.dispatchEvent(new CustomEvent('apnp:fechar-gavetas')));
        document.body.append(f);
        return f;
    }

    vincular(toggler) {
        this.togglers.push(toggler);
        this.#sincronizar();
        return this;
    }

    get aberta() {
        return this.elemento.classList.contains('show');
    }

    abrir(salvar = true) {
        this.elemento.classList.add('show');
        if (salvar) sessionStorage.setItem(this.chave, '1');
        document.addEventListener('apnp:fechar-gavetas', this.#fecharPorFundo);
        this.#ajustar();
    }

    fechar(salvar = true) {
        this.elemento.classList.remove('show');
        if (salvar) sessionStorage.setItem(this.chave, '0');
        document.removeEventListener('apnp:fechar-gavetas', this.#fecharPorFundo);
        this.#ajustar();
    }

    alternar() {
        this.aberta ? this.fechar() : this.abrir();
    }

    #fecharPorFundo = () => this.fechar();

    #ajustar() {
        const largo = window.innerWidth >= LARGURA_OVERLAY;
        this.pagina?.classList.toggle(`show-drawer-${this.lado}`, this.aberta && largo);
        const algumaAberta = document.querySelector('.drawer.show:not(.drawer-primary)') || document.querySelector('.drawer-primary.show');
        this.fundo.classList.toggle('show', Boolean(algumaAberta) && !largo);
        this.#sincronizar();
    }

    #sincronizar() {
        for (const t of this.togglers) t.classList.toggle('d-none', this.aberta);
    }
}
