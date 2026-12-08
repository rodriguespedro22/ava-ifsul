import { el } from '../util/dom.js';
import { montarAtividade } from './atividadeBase.js';

const ctx = await montarAtividade();
if (ctx) {
    const { atividade, corpo } = ctx;
    const endereco = atividade.detalhes.url ?? '';
    // Só links http(s) viram âncora clicável (evita javascript: vindo do conteúdo).
    const seguro = /^https?:\/\//i.test(endereco);
    corpo.append(el('div', { class: 'urlworkaround' }, 'Clique no link ',
        seguro ? el('a', { href: endereco, target: '_blank', rel: 'noopener' }, endereco) : el('code', {}, endereco || '(sem endereço)'),
        ' para abrir o recurso.'));
}
