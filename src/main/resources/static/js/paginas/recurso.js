import { api } from '../api/ApiClient.js';
import { Toast } from '../componentes/Toast.js';
import { el } from '../util/dom.js';
import { montarAtividade } from './atividadeBase.js';

const ctx = await montarAtividade();
if (ctx) {
    const { atividade, corpo } = ctx;
    const arquivoId = atividade.detalhes.arquivoId;
    const nome = atividade.detalhes.nomeArquivo ?? atividade.titulo;
    if (!arquivoId) {
        corpo.append(el('div', { class: 'alert alert-info' }, 'Nenhum arquivo disponível.'));
    } else {
        const link = el('a', { href: '#', onclick: (e) => { e.preventDefault(); api.baixar(`/arquivos/${arquivoId}`).catch((x) => Toast.erro(x.message)); } }, nome);
        corpo.append(el('div', { class: 'resourceworkaround' }, 'Clique no link ', link, ' para baixar o arquivo.'));
    }
}
