import { api } from '../api/ApiClient.js';
import { Envio } from '../modelos/Envio.js';
import { Estado } from '../componentes/Estado.js';
import { Modal } from '../componentes/Modal.js';
import { Toast } from '../componentes/Toast.js';
import { el, icone, limpar, parametro } from '../util/dom.js';
import { formatarDataMoodle } from '../util/datas.js';
import { montarAtividade, abasTarefa } from './atividadeBase.js';

const ctx = await montarAtividade({ abas: (a, c) => abasTarefa(a, c, 'envios'), extraTrilha: [{ texto: 'Envios' }] });
if (ctx) {
    if (!ctx.professor) Estado.erro(ctx.corpo, 'Apenas professores do curso podem ver os envios.');
    else await iniciar(ctx);
}

async function iniciar({ atividade, corpo }) {
    const max = atividade.detalhes.notaMaxima ?? 10;
    let filtro = parametro('filtro') ?? '';
    let busca = '';
    const filtroSel = el('select', { class: 'form-select form-select-sm w-auto', id: 'filtro-envios', 'aria-label': 'Filtro' },
        el('option', { value: '' }, 'Todos'),
        el('option', { value: 'nao' }, 'Não enviado'),
        el('option', { value: 'precisa' }, 'Precisa de avaliação'),
        el('option', { value: 'rascunho' }, 'Rascunho'));
    filtroSel.value = filtro;
    const buscaInput = el('input', { type: 'search', class: 'form-control form-control-sm w-auto', placeholder: 'Pesquisar usuários', 'aria-label': 'Pesquisar usuários' });
    const tabelaArea = el('div', { class: 'table-responsive' });
    corpo.append(
        el('div', { class: 'd-flex flex-wrap gap-2 align-items-center mb-3' },
            buscaInput, el('label', { for: 'filtro-envios', class: 'ms-2 small' }, 'Status'), filtroSel),
        tabelaArea);

    let linhas = [];
    async function carregar() {
        Estado.carregando(tabelaArea);
        try {
            const [envios, participantes] = await Promise.all([
                api.get(`/tarefas/${atividade.id}/envios`),
                api.get(`/cursos/${atividade.cursoId}/participantes`),
            ]);
            const porAluno = new Map(envios.map((e) => [e.alunoId, new Envio(e)]));
            linhas = participantes.filter((p) => p.papel === 'ALUNO').map((p) => ({
                alunoId: p.usuarioId, nome: p.nomeCompleto, email: p.email, envio: porAluno.get(p.usuarioId) ?? null,
            }));
            desenhar();
        } catch (erro) {
            Estado.erro(tabelaArea, erro.message, carregar);
        }
    }

    function passa(l) {
        if (busca && !`${l.nome} ${l.email}`.toLowerCase().includes(busca)) return false;
        if (filtro === 'nao') return !l.envio || l.envio.status !== 'ENVIADO';
        if (filtro === 'precisa') return Boolean(l.envio?.precisaDeAvaliacao());
        if (filtro === 'rascunho') return l.envio?.status === 'RASCUNHO';
        return true;
    }

    function desenhar() {
        limpar(tabelaArea);
        const visiveis = linhas.filter(passa);
        if (!visiveis.length) { Estado.vazio(tabelaArea, 'Nenhum usuário corresponde aos filtros.'); return; }
        tabelaArea.append(el('table', { class: 'generaltable table table-striped table-hover tabela-envios' },
            el('thead', {}, el('tr', {},
                ...['Nome', 'Endereço de email', 'Status', 'Nota', 'Editar', 'Última modificação (envio)', 'Envio de texto online', 'Envio de arquivos', 'Comentários de feedback']
                    .map((t) => el('th', { scope: 'col' }, t)))),
            el('tbody', {}, ...visiveis.map((l) => linhaTabela(l)))));
    }

    function linhaTabela(l) {
        const e = l.envio;
        const badges = el('div', {},
            el('div', { class: e?.status === 'ENVIADO' ? 'submissionstatussubmitted' : '' }, e ? e.textoStatus() : 'Nenhum envio'),
            e?.avaliado() ? el('span', { class: 'badge bg-success' }, 'Avaliado') : null,
            e?.atrasado ? el('span', { class: 'badge bg-danger ms-1' }, 'Atrasado') : null);
        return el('tr', {},
            el('td', {}, el('div', { class: 'usuario' }, el('img', { src: '/img/avatar.svg', alt: '' }),
                el('a', { href: `/user/profile.html?id=${l.alunoId}` }, l.nome))),
            el('td', {}, l.email),
            el('td', {}, badges),
            el('td', {}, e?.avaliado() ? e.notaFormatada(max) : '-'),
            el('td', {}, el('button', { type: 'button', class: 'btn btn-primary btn-sm', onclick: () => avaliar(l) }, 'Nota')),
            el('td', {}, e?.atualizadoEm ? formatarDataMoodle(e.atualizadoEm) : '-'),
            el('td', {}, e?.texto ? el('div', { class: 'texto-curto', title: e.texto }, e.texto) : ''),
            el('td', {}, ...(e?.arquivos ?? []).map((a) => el('div', {},
                el('a', { href: '#', onclick: (ev) => { ev.preventDefault(); api.baixar(`/arquivos/${a.id}`).catch((x) => Toast.erro(x.message)); } },
                    icone('fa-regular fa-file-lines me-1'), a.nomeOriginal)))),
            el('td', {}, e?.feedback ?? ''));
    }

    async function avaliar(l) {
        const e = l.envio;
        const salvo = await Modal.formulario({
            titulo: `Nota: ${l.nome}`,
            campos: [
                { nome: 'nota', rotulo: `Nota de 0 a ${String(max).replace('.', ',')}`, tipo: 'number', passo: '0.01', min: 0, max, valor: e?.nota ?? '', obrigatorio: true },
                { nome: 'feedback', rotulo: 'Comentários de feedback', tipo: 'textarea', valor: e?.feedback ?? '' },
            ],
            validar: (d) => (d.nota < 0 || d.nota > Number(max) ? `A nota deve estar entre 0 e ${max}.` : null),
            aoEnviar: (d) => (e?.id
                ? api.put(`/envios/${e.id}/avaliacao`, d)
                : api.put(`/tarefas/${atividade.id}/alunos/${l.alunoId}/avaliacao`, d)),
        });
        if (salvo) { Toast.sucesso('Nota salva.'); await carregar(); }
    }

    filtroSel.addEventListener('change', () => { filtro = filtroSel.value; desenhar(); });
    let t;
    buscaInput.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { busca = buscaInput.value.trim().toLowerCase(); desenhar(); }, 300); });
    await carregar();
}
