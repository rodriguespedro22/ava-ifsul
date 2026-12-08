import { api } from '../api/ApiClient.js';
import { Modal } from './Modal.js';
import { Toast } from './Toast.js';
import { FormularioMoodle } from './FormularioMoodle.js';
import { paraInputLocal } from '../util/datas.js';

export const TIPOS = [
    { tipo: 'TAREFA', nome: 'Tarefa', icone: 'fa-file-arrow-up', categoria: 'assessment' },
    { tipo: 'QUESTIONARIO', nome: 'Questionário', icone: 'fa-list-check', categoria: 'assessment' },
    { tipo: 'FORUM', nome: 'Fórum', icone: 'fa-comments', categoria: 'collaboration' },
    { tipo: 'ARQUIVO', nome: 'Arquivo', icone: 'fa-file-lines', categoria: 'content' },
    { tipo: 'LINK', nome: 'URL', icone: 'fa-link', categoria: 'content' },
    { tipo: 'ROTULO', nome: 'Área de texto e mídia', icone: 'fa-font', categoria: 'content' },
];

const NUMEROS = ['notaMaxima', 'tempoLimiteMin', 'tentativasPermitidas'];
const vazio = (v) => v === null || v === undefined || (typeof v === 'string' && v.trim() === '');

/** Converte os valores do formulário no AtividadeRequest da API. */
export function montarRequisicao(tipo, dados, atual = {}) {
    const r = { tipo, visivel: atual.visivel ?? true };
    for (const [k, v] of Object.entries(dados)) {
        if (k === 'arquivo') continue;
        if (typeof v === 'boolean') r[k] = v;
        else if (vazio(v)) r[k] = null;
        else if (NUMEROS.includes(k)) r[k] = Number(String(v).replace(',', '.'));
        else r[k] = String(v).trim();
    }
    return r;
}

const data = (nome, rotulo, valor, ajuda) => ({ nome, rotulo, tipo: 'datetime-local', valor: paraInputLocal(valor), ajuda });

/** Campos do formulário por tipo: Geral, Disponibilidade e Restrições de acesso. */
export function camposDoTipo(tipo, a = {}) {
    const d = a.detalhes ?? {};
    const rotulo = tipo === 'ROTULO';
    const campos = [
        { secao: 'Geral' },
        { nome: 'titulo', rotulo: rotulo ? 'Título (só para o professor)' : 'Nome', valor: a.titulo, obrigatorio: true },
        { nome: 'descricaoHtml', rotulo: rotulo ? 'Texto' : 'Descrição', tipo: 'textarea', valor: a.descricaoHtml,
            ajuda: 'Aceita HTML simples (parágrafos, listas, links).' },
    ];
    if (tipo === 'LINK') campos.push({ nome: 'url', rotulo: 'URL externa', tipo: 'url', valor: d.url, obrigatorio: true });
    if (tipo === 'ARQUIVO') {
        campos.push({ nome: 'arquivo', rotulo: 'Selecionar arquivos', tipo: 'file', obrigatorio: !d.arquivoId,
            ajuda: d.nomeArquivo ? `Arquivo atual: ${d.nomeArquivo}. Escolha outro para substituir. Máximo 20 MB.` : 'Tamanho máximo: 20 MB.' });
    }
    if (tipo === 'FORUM') {
        campos.push({ nome: 'tipoForum', rotulo: 'Tipo de fórum', tipo: 'select', valor: d.tipoForum ?? 'GERAL',
            opcoes: [{ valor: 'GERAL', texto: 'Fórum padrão para uso geral' }, { valor: 'AVISOS', texto: 'Avisos' }] });
    }
    if (tipo === 'TAREFA') {
        campos.push({ secao: 'Disponibilidade' },
            data('abertura', 'Permitir envios a partir de', d.abertura),
            data('vencimento', 'Data de entrega', d.vencimento),
            data('dataLimite', 'Data limite', d.dataLimite, 'Depois desta data não são aceitos envios.'),
            { secao: 'Tipos de envio' },
            { nome: 'permiteTexto', rotulo: 'Texto online', tipo: 'checkbox', valor: d.permiteTexto ?? true },
            { nome: 'permiteArquivo', rotulo: 'Envio de arquivos', tipo: 'checkbox', valor: d.permiteArquivo ?? true },
            { secao: 'Nota' },
            { nome: 'notaMaxima', rotulo: 'Nota máxima', tipo: 'number', valor: d.notaMaxima ?? 10 });
    }
    if (tipo === 'QUESTIONARIO') {
        campos.push({ secao: 'Duração' },
            data('abertura', 'Abrir o questionário', d.abertura),
            data('fechamento', 'Encerrar o questionário', d.fechamento),
            { nome: 'tempoLimiteMin', rotulo: 'Limite de tempo (minutos)', tipo: 'number', valor: d.tempoLimiteMin, ajuda: 'Vazio = sem limite.' },
            { secao: 'Nota' },
            { nome: 'tentativasPermitidas', rotulo: 'Tentativas permitidas', tipo: 'number', valor: d.tentativasPermitidas ?? 1, ajuda: 'Vazio = ilimitadas.' },
            { nome: 'notaMaxima', rotulo: 'Nota máxima', tipo: 'number', valor: d.notaMaxima ?? 10 });
    }
    campos.push({ secao: 'Restrições de acesso' },
        data('disponivelDe', 'Data: a partir de', a.disponivelDe, 'Antes disso o estudante vê a atividade com cadeado e a data de liberação.'),
        data('disponivelAte', 'Data: até', a.disponivelAte));
    return campos;
}

export class EditorAtividade {
    /** Abre o formulário de criação (secaoId) ou de edição (atividade). Resolve true quando salvou. */
    static abrir(tipo, secaoId, atividade = null) {
        const info = TIPOS.find((t) => t.tipo === tipo);
        let modal;
        const form = new FormularioMoodle(camposDoTipo(tipo, atividade ?? {}), {
            botao: 'Salvar e voltar ao curso',
            aoEnviar: async (dados) => {
                const req = montarRequisicao(tipo, dados, atividade ?? {});
                if (tipo === 'ARQUIVO') {
                    if (dados.arquivo) {
                        if (dados.arquivo.size > 20 * 1024 * 1024) throw new Error('O arquivo é maior que o limite de 20 MB.');
                        req.arquivoId = (await api.upload('/arquivos', dados.arquivo)).id;
                    } else {
                        req.arquivoId = atividade?.detalhes?.arquivoId ?? null;
                    }
                }
                if (atividade) await api.put(`/atividades/${atividade.id}`, req);
                else await api.post(`/secoes/${secaoId}/atividades`, req);
                Toast.sucesso(atividade ? 'Atividade atualizada.' : `${info.nome} adicionado(a).`);
                modal.fechar(true);
            },
        });
        const cancelar = form.elemento.querySelector('.felement .btn-primary');
        cancelar.after(Object.assign(document.createElement('button'), {
            type: 'button', className: 'btn btn-secondary', textContent: 'Cancelar', onclick: () => modal.fechar(false),
        }));
        modal = new Modal({
            titulo: atividade ? `Atualizando: ${info.nome}` : `Adicionando um(a) novo(a) ${info.nome}`,
            corpo: form.elemento, tamanho: 'modal-xl',
        });
        modal.rodape.remove();
        return modal.abrir().then((v) => v === true);
    }

    /** Seletor de atividades (modal com ícones grandes). Resolve com o tipo escolhido ou null. */
    static escolherTipo(el, icone) {
        let modal;
        const grade = el('div', { class: 'seletor-atividades' }, ...TIPOS.map((t) =>
            el('button', { type: 'button', class: 'opcao-atividade', onclick: () => modal.fechar(t.tipo) },
                el('span', { class: `activityiconcontainer ${t.categoria}` }, icone(`fa-solid ${t.icone}`)),
                el('span', { class: 'nome' }, t.nome))));
        modal = new Modal({ titulo: 'Adicionar uma atividade ou recurso', corpo: grade, tamanho: 'modal-lg' });
        modal.rodape.remove();
        return modal.abrir();
    }
}
