import { el, icone } from '../util/dom.js';
import { comSaida } from './Modal.js';

// Notificações temporárias (como os toasts do Moodle, no canto inferior).
export class Toast {
    static #area() {
        let area = document.querySelector('.toast-wrapper');
        if (!area) {
            area = el('div', { class: 'toast-wrapper', role: 'status', 'aria-live': 'polite' });
            document.body.append(area);
        }
        return area;
    }

    static mostrar(texto, tipo = 'sucesso', duracao = 4000) {
        const classe = tipo === 'erro' ? 'toast-erro' : 'toast-sucesso';
        const fechar = el('button', { type: 'button', class: 'btn-close ms-2', 'aria-label': 'Fechar' });
        const toast = el('div', { class: `toast show align-items-center ${classe}` },
            el('div', { class: 'toast-body d-flex align-items-center' },
                icone(tipo === 'erro' ? 'fa-circle-exclamation' : 'fa-circle-check'),
                el('span', { class: 'flex-grow-1' }, texto), fechar));
        const remover = () => { if (toast.isConnected && !toast.classList.contains('saindo')) comSaida([toast]); };
        fechar.addEventListener('click', remover);
        Toast.#area().append(toast);
        setTimeout(remover, duracao);
        return toast;
    }

    static sucesso(texto) { return Toast.mostrar(texto, 'sucesso'); }
    static erro(texto) { return Toast.mostrar(texto, 'erro', 7000); }
}
