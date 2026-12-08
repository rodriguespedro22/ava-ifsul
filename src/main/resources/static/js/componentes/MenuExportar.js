import { Dropdown } from './Dropdown.js';
import { Toast } from './Toast.js';
import { api } from '../api/ApiClient.js';
import { el, icone } from '../util/dom.js';

/** Botão "Exportar" com "Arquivo JSON" / "Arquivo XML"; caminho recebe ?formato=json|xml. */
export function menuExportar(caminho) {
    const botao = el('button', { type: 'button', class: 'btn btn-secondary dropdown-toggle', 'aria-haspopup': 'true' }, 'Exportar');
    const item = (formato, texto) => el('li', {}, el('a', {
        class: 'dropdown-item', href: '#', role: 'menuitem',
        onclick: (e) => {
            e.preventDefault();
            dd.fechar();
            api.baixar(`${caminho}?formato=${formato}`).then((nome) => Toast.sucesso(`Arquivo "${nome}" baixado.`)).catch((x) => Toast.erro(x.message));
        },
    }, icone(formato === 'json' ? 'fa-solid fa-file-code me-2' : 'fa-solid fa-file-lines me-2'), texto));
    const menu = el('ul', { class: 'dropdown-menu dropdown-menu-end', role: 'menu' }, item('json', 'Arquivo JSON'), item('xml', 'Arquivo XML'));
    const dd = new Dropdown(botao, menu);
    return el('div', { class: 'dropdown d-inline-block' }, botao, menu);
}
