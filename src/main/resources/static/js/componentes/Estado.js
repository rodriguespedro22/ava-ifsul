import { el, icone, limpar } from '../util/dom.js';

// Estados de carregando / erro / vazio (requisito de interatividade do Front-end III).
export class Estado {
    static carregando(alvo, texto = 'Carregando...') {
        limpar(alvo).append(el('div', { class: 'estado-carregando', role: 'status' },
            el('span', { class: 'spinner-border spinner-border-sm text-secondary me-2', 'aria-hidden': 'true' }),
            el('span', {}, texto)));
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
