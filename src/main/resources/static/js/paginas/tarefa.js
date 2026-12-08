import { api } from '../api/ApiClient.js';
import { Envio } from '../modelos/Envio.js';
import { Estado } from '../componentes/Estado.js';
import { Modal } from '../componentes/Modal.js';
import { Toast } from '../componentes/Toast.js';
import { el, icone, limpar, parametro } from '../util/dom.js';
import { formatarDataMoodle, tempoRelativo } from '../util/datas.js';
import { montarAtividade, abasTarefa, tamanhoLegivel } from './atividadeBase.js';

const LIMITE_BYTES = 20 * 1024 * 1024;
const editando = parametro('action') === 'editsubmission';

const linha = (rotulo, conteudo, classe = '') =>
    el('tr', {}, el('th', { class: 'cell c0', scope: 'row' }, rotulo), el('td', { class: `cell c1 lastcol ${classe}` }, conteudo));

function listaArquivos(arquivos) {
    if (!arquivos?.length) return '';
    return el('ul', { class: 'arquivos-envio' }, ...arquivos.map((a) =>
        el('li', {}, icone('fa-regular fa-file-lines me-1'),
            el('a', { href: '#', onclick: (e) => { e.preventDefault(); api.baixar(`/arquivos/${a.id}`).catch((x) => Toast.erro(x.message)); } }, a.nomeOriginal),
            el('span', { class: 'text-muted small ms-2' }, tamanhoLegivel(a.tamanho)))));
}

function classeTempo(status) {
    const t = status.tempoRestante ?? '';
    if (/atrasad[ao] por/i.test(t) && !status.envio) return 'overdue';
    if (/antes do prazo/i.test(t)) return 'earlysubmission';
    if (/atrasada/i.test(t)) return 'latesubmission';
    return '';
}

async function telaAluno({ atividade, corpo, definirStatus = () => {} }) {
    Estado.carregando(corpo);
    let status;
    try {
        status = await api.get(`/tarefas/${atividade.id}/meu-status`);
    } catch (erro) {
        Estado.erro(corpo, erro.message, () => telaAluno({ atividade, corpo, definirStatus }));
        return;
    }
    limpar(corpo);
    const envio = new Envio(status.envio ?? {});
    const temEnvio = Boolean(status.envio);
    const max = atividade.detalhes.notaMaxima ?? 10;
    const atrasada = !temEnvio && /atrasad/i.test(status.tempoRestante ?? '');
    definirStatus(envio.avaliado() ? `Avaliada: ${envio.notaFormatada(max)}` : status.statusEnvio,
        envio.avaliado() || envio.status === 'ENVIADO' ? 'ok' : atrasada ? 'alerta' : 'neutro');

    if (status.podeEditar) {
        const acoes = el('div', { class: 'd-flex gap-2 mb-3 flex-wrap' },
            el('a', { class: 'btn btn-primary', href: `?id=${atividade.id}&action=editsubmission` }, temEnvio ? 'Editar envio' : 'Adicionar envio'));
        if (envio.status === 'RASCUNHO') {
            acoes.append(el('button', { class: 'btn btn-secondary', type: 'button', onclick: () => enviarParaAvaliacao(atividade, envio) }, 'Enviar tarefa'));
        }
        corpo.append(acoes);
    } else if (!status.aceitandoEnvios && !temEnvio) {
        corpo.append(el('div', { class: 'alert alert-info' }, 'Esta tarefa não está aceitando envios.'));
    }

    corpo.append(el('div', { class: 'submissionstatustable' },
        el('h3', {}, 'Status de envio'),
        el('div', { class: 'box py-3 boxaligncenter submissionsummarytable' },
            el('table', { class: 'generaltable table-striped table-bordered' },
                el('tbody', {},
                    linha('Status de envio', status.statusEnvio, envio.classeStatus(!temEnvio && /atrasad/i.test(status.tempoRestante ?? ''))),
                    linha('Status da avaliação', status.statusAvaliacao, envio.avaliado() ? 'submissiongraded' : 'submissionnotgraded'),
                    linha('Tempo restante', status.tempoRestante ?? '-', classeTempo(status)),
                    linha('Última modificação', status.ultimaModificacao ? formatarDataMoodle(status.ultimaModificacao) : '-'),
                    atividade.detalhes.permiteTexto !== false
                        ? linha('Envio de texto online', envio.texto ? el('div', { class: 'texto-envio' }, envio.texto) : '') : null,
                    atividade.detalhes.permiteArquivo !== false
                        ? linha('Envio de arquivos', listaArquivos(envio.arquivos)) : null,
                    linha('Comentários sobre o envio', el('span', { class: 'text-muted' }, 'Comentários (0)')))))));

    if (envio.avaliado()) {
        corpo.append(el('div', { class: 'feedback mt-4' },
            el('h3', {}, 'Feedback'),
            el('div', { class: 'box py-3 boxaligncenter feedbacktable' },
                el('table', { class: 'generaltable table-striped table-bordered' },
                    el('tbody', {},
                        linha('Nota', envio.notaFormatada(max)),
                        linha('Avaliado em', envio.avaliadoEm ? formatarDataMoodle(envio.avaliadoEm) : '-'),
                        linha('Avaliado por', envio.avaliadoPorNome ?? '-'),
                        linha('Comentários de feedback', envio.feedback ? el('div', { class: 'texto-envio' }, envio.feedback) : ''))))));
    }
}

async function enviarParaAvaliacao(atividade, envio) {
    const ok = await Modal.confirmar('Tem certeza que quer enviar seu trabalho para avaliação? Você não poderá fazer mais nenhuma mudança.',
        { titulo: 'Enviar tarefa', botao: 'Continuar' });
    if (!ok) return;
    try {
        await api.put(`/tarefas/${atividade.id}/meu-envio`, {
            texto: envio.texto ?? '', arquivoIds: (envio.arquivos ?? []).map((a) => a.id), enviarParaAvaliacao: true,
        });
        Toast.sucesso('Tarefa enviada para avaliação.');
        location.href = `?id=${atividade.id}`;
    } catch (erro) {
        Toast.erro(erro.message);
    }
}

async function telaEdicao({ atividade, corpo }) {
    Estado.carregando(corpo);
    let status;
    try {
        status = await api.get(`/tarefas/${atividade.id}/meu-status`);
    } catch (erro) {
        Estado.erro(corpo, erro.message);
        return;
    }
    limpar(corpo);
    if (!status.podeEditar) {
        corpo.append(el('div', { class: 'alert alert-warning' }, 'Não é possível editar este envio.'),
            el('a', { class: 'btn btn-secondary', href: `?id=${atividade.id}` }, 'Voltar'));
        return;
    }
    const atual = status.envio ?? {};
    const arquivos = [...(atual.arquivos ?? [])];
    const form = el('form', { class: 'mform', novalidate: true });
    const alerta = el('div', { class: 'alert alert-danger d-none', role: 'alert' });
    form.append(alerta);

    let texto = null;
    if (atividade.detalhes.permiteTexto !== false) {
        texto = el('textarea', { class: 'form-control', id: 'id_texto', name: 'texto', rows: 10 });
        texto.value = atual.texto ?? '';
        form.append(el('div', { class: 'mb-3 row' },
            el('label', { class: 'col-md-3 col-form-label', for: 'id_texto' }, 'Texto online'),
            el('div', { class: 'col-md-9' }, texto)));
    }

    if (atividade.detalhes.permiteArquivo !== false) {
        const lista = el('ul', { class: 'fp-lista' });
        const seletor = el('input', { type: 'file', class: 'd-none', multiple: true, onchange: () => { enviarArquivos([...seletor.files]); seletor.value = ''; } });
        const mensagem = el('div', { class: 'dndupload-message' },
            el('strong', {}, 'Arraste e solte arquivos aqui'),
            el('span', {}, 'ou ', el('button', { type: 'button', class: 'btn btn-link p-0 align-baseline', onclick: () => seletor.click() }, 'escolha no computador')));
        const area = el('div', { class: 'fp-area' }, lista, mensagem);
        const gerenciador = el('div', { class: 'filemanager' },
            el('div', { class: 'fp-toolbar' },
                el('button', { type: 'button', class: 'btn btn-secondary btn-sm', title: 'Adicionar...', onclick: () => seletor.click() }, icone('fa-solid fa-file-circle-plus me-1'), 'Adicionar...')),
            area, seletor);
        const desenhar = () => {
            limpar(lista);
            mensagem.classList.toggle('d-none', arquivos.length > 0);
            for (const a of arquivos) {
                lista.append(el('li', {}, icone('fa-regular fa-file-lines'), a.nomeOriginal,
                    el('span', { class: 'tamanho' }, tamanhoLegivel(a.tamanho)),
                    el('button', { type: 'button', class: 'btn btn-link btn-sm text-danger p-0 ms-2', title: `Remover ${a.nomeOriginal}`,
                        onclick: () => { arquivos.splice(arquivos.indexOf(a), 1); desenhar(); } }, icone('fa-solid fa-trash', 'Remover'))));
            }
        };
        async function enviarArquivos(lote) {
            for (const f of lote) {
                if (f.size > LIMITE_BYTES) { Toast.erro(`O arquivo "${f.name}" é maior que o limite de 20 MB.`); continue; }
                try {
                    arquivos.push(await api.upload('/arquivos', f));
                    desenhar();
                } catch (erro) {
                    Toast.erro(erro.message);
                }
            }
        }
        for (const ev of ['dragenter', 'dragover']) gerenciador.addEventListener(ev, (e) => { e.preventDefault(); gerenciador.classList.add('arrastando'); });
        for (const ev of ['dragleave', 'drop']) gerenciador.addEventListener(ev, (e) => { e.preventDefault(); gerenciador.classList.remove('arrastando'); });
        gerenciador.addEventListener('drop', (e) => enviarArquivos([...e.dataTransfer.files]));
        desenhar();
        form.append(el('div', { class: 'mb-3 row' },
            el('label', { class: 'col-md-3 col-form-label' }, 'Envio de arquivos'),
            el('div', { class: 'col-md-9' }, gerenciador,
                el('div', { class: 'fp-restricoes' }, 'Tamanho máximo para novos arquivos: 20 MB'))));
    }

    const salvar = el('button', { type: 'submit', class: 'btn btn-primary' }, 'Salvar mudanças');
    form.append(el('div', { class: 'd-flex gap-2 mt-3' }, salvar,
        el('a', { class: 'btn btn-secondary', href: `?id=${atividade.id}` }, 'Cancelar')));
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        salvar.disabled = true;
        alerta.classList.add('d-none');
        try {
            await api.put(`/tarefas/${atividade.id}/meu-envio`, {
                texto: texto ? texto.value : (atual.texto ?? ''), arquivoIds: arquivos.map((a) => a.id), enviarParaAvaliacao: false,
            });
            Toast.sucesso('Mudanças salvas.');
            location.href = `?id=${atividade.id}`;
        } catch (erro) {
            alerta.textContent = erro.message;
            alerta.classList.remove('d-none');
            salvar.disabled = false;
        }
    });
    corpo.append(form);
}

async function telaProfessor({ atividade, corpo }) {
    Estado.carregando(corpo);
    let envios;
    let participantes;
    try {
        [envios, participantes] = await Promise.all([
            api.get(`/tarefas/${atividade.id}/envios`),
            api.get(`/cursos/${atividade.cursoId}/participantes`),
        ]);
    } catch (erro) {
        Estado.erro(corpo, erro.message);
        return;
    }
    limpar(corpo);
    const modelos = envios.map((e) => new Envio(e));
    const alunos = participantes.filter((p) => p.papel === 'ALUNO').length;
    const venc = atividade.detalhes.vencimento;
    let restante = '-';
    if (venc) {
        const ms = new Date(venc) - new Date();
        restante = ms > 0 ? tempoRelativo(ms) : 'A tarefa está encerrada';
    }
    corpo.append(
        el('div', { class: 'd-flex gap-2 mb-3' },
            el('a', { class: 'btn btn-primary', href: `/mod/assign/grading.html?id=${atividade.id}` }, 'Ver todos os envios'),
            el('a', { class: 'btn btn-secondary', href: `/mod/assign/grading.html?id=${atividade.id}&filtro=precisa` }, 'Avaliar')),
        el('div', { class: 'gradingsummary' },
            el('h3', {}, 'Sumário de avaliação'),
            el('div', { class: 'box py-3 boxaligncenter gradingsummarytable' },
                el('table', { class: 'generaltable table-striped table-bordered' },
                    el('tbody', {},
                        linha('Participantes', String(alunos)),
                        linha('Rascunho', String(modelos.filter((m) => m.status === 'RASCUNHO').length)),
                        linha('Enviados', String(modelos.filter((m) => m.status === 'ENVIADO').length)),
                        linha('Precisa de avaliação', String(modelos.filter((m) => m.precisaDeAvaliacao()).length)),
                        linha('Tempo restante', restante))))));
}

// Inicialização no fim do módulo: as constantes acima já existem quando o await começa.
const ctx = await montarAtividade({ abas: (a, c) => abasTarefa(a, c, 'tarefa') });
if (ctx) {
    if (ctx.professor) await telaProfessor(ctx);
    else if (editando) await telaEdicao(ctx);
    else await telaAluno(ctx);
}
