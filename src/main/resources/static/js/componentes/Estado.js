import { el, icone, limpar } from '../util/dom.js';

// Estados de carregando / erro / vazio (requisito de interatividade do Front-end III).
export class Estado {
    /** Esqueleto tonal no lugar do conteúdo; o texto fica só para leitores de tela. */
    static carregando(alvo, texto = 'Carregando...', linhas = 3) {
        const barras = Array.from({ length: linhas }, () => el('span', { class: 'esqueleto-linha' }));
        limpar(alvo).append(el('div', { class: 'esqueleto', role: 'status', 'aria-busy': 'true' },
            el('span', { class: 'visually-hidden' }, texto),
            el('span', { class: 'esqueleto-bloco', 'aria-hidden': 'true' }),
            ...barras.map((b) => { b.setAttribute('aria-hidden', 'true'); return b; })));
    }

    static erro(alvo, mensagem, tentarDeNovo = null) {
        limpar(alvo).append(el('div', { class: 'alert alert-danger d-flex align-items-center', role: 'alert' },
            icone('fa-circle-exclamation'),
            el('span', { class: 'flex-grow-1' }, mensagem),
            tentarDeNovo ? el('button', { type: 'button', class: 'btn btn-sm btn-secondary ms-3', onclick: tentarDeNovo }, 'Tentar novamente') : null));
    }

    static vazio(alvo, mensagem, iconeClasse = 'fa-inbox') {
        limpar(alvo).append(el('div', { class: 'estado-vazio' }, icone(iconeClasse), el('p', { class: 'mb-0' }, mensagem)));
    }
}
