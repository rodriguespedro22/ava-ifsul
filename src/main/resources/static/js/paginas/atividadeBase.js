import { Layout } from '../componentes/Layout.js';
import { Estado } from '../componentes/Estado.js';
import { api } from '../api/ApiClient.js';
import { Atividade } from '../modelos/Atividade.js';
import { Curso } from '../modelos/Curso.js';
import { el, html, parametro } from '../util/dom.js';
import { trilhaCurso } from './abasCurso.js';
import { corDisciplina } from '../util/coresDisciplina.js';

/**
 * Carrega a atividade (?id=) e o curso, e monta o cabeçalho comum de atividade:
 * disciplina (tinta estável) + tipo, título, datas, espaço de status e descrição em painel tonal.
 * Devolve também definirStatus(texto, tom) para a página preencher o status (tom: 'ok' | 'alerta' | 'neutro').
 */
export async function montarAtividade({ abas = null, tituloAba = null, extraTrilha = [], layoutExtra = {}, semCabecalho = false } = {}) {
    const id = parametro('id');
    let atividade;
    let curso;
    try {
        atividade = Atividade.de(await api.get(`/atividades/${id}`));
        curso = new Curso(await api.get(`/cursos/${atividade.cursoId}`));
    } catch (erro) {
        const layout = await Layout.montar({ titulo: 'Atividade' });
        Estado.erro(layout.regiao, erro.message);
        return null;
    }
    const professor = curso.ehProfessor();
    const layout = await Layout.montar({
        titulo: atividade.titulo,
        tituloAba: tituloAba ?? `${curso.nomeBreve}: ${atividade.titulo}`,
        trilha: [...trilhaCurso(curso, { texto: atividade.titulo, href: atividade.url() }), ...extraTrilha],
        abas: typeof abas === 'function' ? abas(atividade, curso) : abas,
        limitada: true,
        podeEditar: (u) => u.ehAdmin() || professor,
        classeBody: `path-mod path-mod-${atividade.modulo()} pagelayout-incourse course-${curso.id}`,
        ...layoutExtra,
    });
    const cor = corDisciplina(curso.id);
    const status = el('span', { class: 'atv-status d-none', role: 'status' });
    const contexto = el('div', { class: 'atv-contexto' },
        el('a', { class: 'atv-disciplina', href: `/course/view.html?id=${curso.id}`, style: `background:${cor.fundo};color:${cor.texto}` },
            el('span', { class: 'atv-ponto', style: `background:${cor.ponto}`, 'aria-hidden': 'true' }), curso.nomeBreve),
        el('span', { class: 'atv-tipo' }, atividade.rotuloTipo()),
        status);
    const cabecalho = document.querySelector('#page-header .page-context-header');
    cabecalho?.parentElement.insertBefore(contexto, cabecalho);
    const datas = atividade.linhasDeData();
    if (!semCabecalho && (datas.length || atividade.descricaoHtml)) {
        layout.regiao.append(el('div', { class: 'activity-header atv-cabecalho', 'data-for': 'page-activity-header' },
            datas.length ? el('dl', { 'data-region': 'activity-dates', class: 'activity-dates atv-datas' },
                ...datas.map((linha) => {
                    const [rotulo, ...resto] = linha.split(': ');
                    return el('div', { class: 'atv-data' }, el('dt', {}, rotulo), el('dd', {}, resto.join(': ')));
                })) : null,
            atividade.descricaoHtml ? el('div', { class: 'activity-description atv-descricao', id: 'intro' }, el('div', { class: 'no-overflow' }, html(atividade.descricaoHtml))) : null));
    }
    const definirStatus = (texto, tom = 'neutro') => {
        status.textContent = texto ?? '';
        status.className = `atv-status atv-status-${tom}${texto ? '' : ' d-none'}`;
    };
    const corpo = el('div', { role: 'main' });
    layout.regiao.append(corpo);
    return { atividade, curso, layout, corpo, professor, definirStatus };
}

export function abasTarefa(atividade, curso, ativa) {
    if (!curso.ehProfessor()) return null;
    return [
        { texto: 'Tarefa', href: `/mod/assign/view.html?id=${atividade.id}`, ativa: ativa === 'tarefa' },
        { texto: 'Envios', href: `/mod/assign/grading.html?id=${atividade.id}`, ativa: ativa === 'envios' },
    ];
}

export function tamanhoLegivel(bytes) {
    if (bytes < 1024) return `${bytes} bytes`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}
