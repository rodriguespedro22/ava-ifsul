import { api } from '../api/ApiClient.js';
import { Estado } from '../componentes/Estado.js';
import { Modal } from '../componentes/Modal.js';
import { Toast } from '../componentes/Toast.js';
import { el, icone, limpar } from '../util/dom.js';
import { formatarNota } from '../util/notas.js';
import { montarAtividade } from './atividadeBase.js';
import { abasQuiz } from './abasQuiz.js';

const TIPOS = { MULTIPLA_ESCOLHA: 'Múltipla escolha', VERDADEIRO_FALSO: 'Verdadeiro/Falso' };

/** Lê as alternativas do modal e devolve a mensagem de erro (ou null). */
function validar(req) {
    if (!req.enunciado) return 'Preencha o texto da questão.';
    if (!(req.valor > 0)) return 'O valor deve ser maior que zero.';
    if (req.alternativas.length < 2) return 'Informe pelo menos 2 alternativas.';
    if (req.alternativas.filter((a) => a.correta).length !== 1) return 'Marque exatamente uma alternativa correta.';
    return null;
}

/** Modal da questão: texto, valor e alternativas (V/F: escolher a resposta correta). Resolve true quando salvou. */
function formularioQuestao(tipo, questao, salvar) {
    let modal;
    const alerta = el('div', { class: 'alert alert-danger d-none', role: 'alert' });
    const enunciado = el('textarea', { class: 'form-control', id: 'q-enunciado', rows: 4 });
    enunciado.value = questao?.enunciado ?? '';
    const valor = el('input', { class: 'form-control', id: 'q-valor', type: 'number', step: '0.01', min: '0.01', style: 'max-width: 8rem' });
    valor.value = questao?.valor ?? 1;
    const lista = el('div', {});
    const linhaAlt = (texto = '', correta = false) => {
        const linha = el('div', { class: 'alternativa-linha' },
            el('input', { type: 'radio', name: 'q-correta', class: 'form-check-input', checked: correta, 'aria-label': 'Alternativa correta', title: 'Correta' }),
            el('input', { type: 'text', class: 'form-control', value: texto, 'aria-label': 'Texto da alternativa', placeholder: 'Texto da alternativa' }),
            el('button', { type: 'button', class: 'btn btn-link text-danger p-0', title: 'Remover alternativa', onclick: () => linha.remove() },
                icone('fa-solid fa-trash', 'Remover')));
        lista.append(linha);
    };
    let parte;
    if (tipo === 'VERDADEIRO_FALSO') {
        const verdadeira = questao ? questao.alternativas.find((a) => a.correta)?.texto !== 'Falso' : true;
        parte = el('fieldset', { class: 'mb-3' }, el('legend', { class: 'form-label fs-6' }, 'Resposta correta'),
            ...['Verdadeiro', 'Falso'].map((v) => el('div', { class: 'form-check form-check-inline' },
                el('input', { class: 'form-check-input', type: 'radio', name: 'q-vf', id: `q-vf-${v}`, checked: (v === 'Verdadeiro') === verdadeira }),
                el('label', { class: 'form-check-label', for: `q-vf-${v}` }, v))));
    } else {
        (questao?.alternativas ?? [{ texto: '', correta: true }, {}, {}, {}]).forEach((a) => linhaAlt(a.texto ?? '', Boolean(a.correta)));
        parte = el('fieldset', { class: 'mb-3' }, el('legend', { class: 'form-label fs-6' }, 'Alternativas (marque a correta)'), lista,
            el('button', { type: 'button', class: 'btn btn-secondary btn-sm', onclick: () => linhaAlt() }, icone('fa-solid fa-plus me-1'), 'Adicionar alternativa'));
    }
    const ok = el('button', { type: 'button', class: 'btn btn-primary', onclick: async () => {
        const alternativas = tipo === 'VERDADEIRO_FALSO'
            ? ['Verdadeiro', 'Falso'].map((v) => ({ texto: v, correta: modal.dialogo.querySelector(`#q-vf-${v}`).checked }))
            : [...lista.children].map((l) => ({ texto: l.querySelector('input[type=text]').value.trim(), correta: l.querySelector('input[type=radio]').checked }))
                .filter((a) => a.texto);
        const req = { enunciado: enunciado.value.trim(), tipo, valor: Number(valor.value), alternativas };
        const msg = validar(req);
        if (msg) { alerta.textContent = msg; alerta.classList.remove('d-none'); return; }
        ok.disabled = true;
        try {
            await salvar(req);
            modal.fechar(true);
        } catch (erro) {
            alerta.textContent = [erro.message, ...Object.values(erro.campos ?? {})].join(' ');
            alerta.classList.remove('d-none');
        } finally {
            ok.disabled = false;
        }
    } }, 'Salvar mudanças');
    modal = new Modal({
        titulo: `${questao ? 'Editando' : 'Adicionando'} uma questão ${TIPOS[tipo]}`, tamanho: 'modal-lg',
        corpo: el('div', {}, alerta,
            el('div', { class: 'mb-3' }, el('label', { class: 'form-label', for: 'q-enunciado' }, 'Texto da questão'), enunciado),
            el('div', { class: 'mb-3' }, el('label', { class: 'form-label', for: 'q-valor' }, 'Nota padrão (valor)'), valor),
            parte),
        botoes: [ok, el('button', { type: 'button', class: 'btn btn-secondary', onclick: () => modal.fechar(false) }, 'Cancelar')],
    });
    return modal.abrir().then((v) => v === true);
}

const ctx = await montarAtividade({ semCabecalho: true, abas: (a, c) => abasQuiz(a, c, 'questoes'), extraTrilha: [{ texto: 'Questões' }] });
if (ctx && !ctx.professor) {
    Estado.erro(ctx.corpo, 'Apenas professores do curso podem editar as questões.');
} else if (ctx) {
    const { atividade, corpo } = ctx;

    async function salvarNotaMaxima(a, notaMaxima) {
        const d = a.detalhes;
        await api.put(`/atividades/${a.id}`, {
            tipo: 'QUESTIONARIO', titulo: a.titulo, descricaoHtml: a.descricaoHtml, visivel: a.visivel,
            disponivelDe: a.disponivelDe, disponivelAte: a.disponivelAte, abertura: d.abertura, fechamento: d.fechamento,
            tempoLimiteMin: d.tempoLimiteMin, tentativasPermitidas: d.tentativasPermitidas, notaMaxima,
        });
    }

    const carregar = async () => {
        Estado.carregando(corpo);
        let questoes;
        let a;
        try {
            [questoes, a] = await Promise.all([api.get(`/questionarios/${atividade.id}/questoes`), api.get(`/atividades/${atividade.id}`)]);
        } catch (erro) {
            Estado.erro(corpo, erro.message, carregar);
            return;
        }
        limpar(corpo);
        const total = questoes.reduce((s, q) => s + Number(q.valor), 0);
        const notaMax = el('input', { type: 'number', class: 'form-control form-control-sm', id: 'nota-maxima', step: '0.01', min: '0.01', value: a.detalhes.notaMaxima });
        corpo.append(el('h2', { class: 'h3' }, 'Questões'),
            el('div', { class: 'cabecalho-edicao' },
                el('span', {}, `Questões: ${questoes.length} | Total de notas: ${formatarNota(total)}`),
                el('form', { class: 'nota-maxima', onsubmit: async (e) => {
                    e.preventDefault();
                    try {
                        await salvarNotaMaxima(a, Number(notaMax.value));
                        Toast.sucesso('Nota máxima salva.');
                        await carregar();
                    } catch (erro) { Toast.erro(erro.message); }
                } }, el('label', { for: 'nota-maxima' }, 'Nota máxima'), notaMax, el('button', { type: 'submit', class: 'btn btn-secondary btn-sm' }, 'Salvar'))));
        const lista = el('ol', { class: 'lista-questoes' });
        if (!questoes.length) lista.append(el('li', { class: 'text-muted' }, 'Nenhuma questão ainda. Use os botões abaixo para criar a primeira.'));
        questoes.forEach((q, i) => lista.append(el('li', {},
            el('span', { class: 'numero' }, String(i + 1)),
            icone(q.tipo === 'VERDADEIRO_FALSO' ? 'fa-solid fa-circle-half-stroke' : 'fa-solid fa-list-ul', TIPOS[q.tipo]),
            el('span', { class: 'texto', title: q.enunciado }, q.enunciado),
            el('span', { class: 'valor' }, `${formatarNota(q.valor)} pt`),
            el('span', { class: 'acoes' },
                el('button', { type: 'button', title: `Editar questão ${i + 1}`, onclick: async () => {
                    if (await formularioQuestao(q.tipo, q, (r) => api.put(`/questoes/${q.id}`, r))) { Toast.sucesso('Questão atualizada.'); await carregar(); }
                } }, icone('fa-solid fa-gear', 'Editar')),
                el('button', { type: 'button', class: 'excluir', title: `Excluir questão ${i + 1}`, onclick: async () => {
                    if (!(await Modal.confirmar('Tem certeza que deseja remover esta questão?', { titulo: 'Remover', botao: 'Remover', perigo: true }))) return;
                    try { await api.delete(`/questoes/${q.id}`); Toast.sucesso('Questão removida.'); await carregar(); } catch (erro) { Toast.erro(erro.message); }
                } }, icone('fa-solid fa-trash', 'Excluir'))))));
        corpo.append(lista, el('div', { class: 'd-flex flex-wrap gap-2 mt-3' },
            ...Object.entries(TIPOS).map(([tipo, nome]) => el('button', { type: 'button', class: 'btn btn-primary', onclick: async () => {
                if (await formularioQuestao(tipo, null, (r) => api.post(`/questionarios/${atividade.id}/questoes`, r))) { Toast.sucesso('Questão adicionada.'); await carregar(); }
            } }, icone('fa-solid fa-plus me-1'), `Adicionar ${nome}`))));
    };
    await carregar();
}
