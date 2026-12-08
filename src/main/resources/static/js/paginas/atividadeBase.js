import { Layout } from '../componentes/Layout.js';
import { Estado } from '../componentes/Estado.js';
import { api } from '../api/ApiClient.js';
import { Atividade } from '../modelos/Atividade.js';
import { Curso } from '../modelos/Curso.js';
import { el, icone, html, parametro } from '../util/dom.js';
import { trilhaCurso } from './abasCurso.js';

/**
 * Carrega a atividade (?id=) e o curso, e monta o cabeçalho padrão de atividade do Moodle:
 * ícone colorido + título + caixa cinza com datas e descrição.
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
    const { classe, categoria } = atividade.icone();
    const professor = curso.ehProfessor();
    const layout = await Layout.montar({
        titulo: atividade.titulo,
        tituloAba: tituloAba ?? `${curso.nomeBreve}: ${atividade.titulo}`,
        trilha: [...trilhaCurso(curso, { texto: atividade.titulo, href: atividade.url() }), ...extraTrilha],
        abas: typeof abas === 'function' ? abas(atividade, curso) : abas,
        imagem: el('div', { class: `${categoria} activityiconcontainer me-2 modicon_${atividade.modulo()}` }, icone(classe)),
        limitada: true,
        podeEditar: (u) => u.ehAdmin() || professor,
        classeBody: `path-mod path-mod-${atividade.modulo()} pagelayout-incourse course-${curso.id}`,
        ...layoutExtra,
    });
    const datas = atividade.linhasDeData();
    if (!semCabecalho && (datas.length || atividade.descricaoHtml)) {
        layout.regiao.append(el('div', { class: 'activity-header', 'data-for': 'page-activity-header' },
            el('div', { 'data-region': 'activity-information', class: 'activity-information' },
                datas.length ? el('div', { 'data-region': 'activity-dates', class: 'activity-dates' },
                    ...datas.map((linha) => {
                        const [rotulo, ...resto] = linha.split(': ');
                        return el('div', {}, el('strong', {}, `${rotulo}:`), ` ${resto.join(': ')}`);
                    })) : null),
            atividade.descricaoHtml ? el('div', { class: 'activity-description', id: 'intro' }, el('div', { class: 'no-overflow' }, html(atividade.descricaoHtml))) : null));
    }
    const corpo = el('div', { role: 'main' });
    layout.regiao.append(corpo);
    return { atividade, curso, layout, corpo, professor };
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
