import { api } from '../api/ApiClient.js';
import { Atividade } from '../modelos/Atividade.js';
import { Estado } from '../componentes/Estado.js';
import { menuExportar } from '../componentes/MenuExportar.js';
import { el, icone, limpar } from '../util/dom.js';
import { formatarNota, intervalo, porcentagem } from '../util/notas.js';
import { montarPaginaCurso } from './cursoBase.js';

// Abaixo de 60% da nota máxima: destacada em vermelho.
const reprovada = (nota, max) => nota != null && max > 0 && Number(nota) < 0.6 * max;

function itemAtividade(coluna, comTipo = false) {
    const a = Atividade.de(coluna);
    const { classe, categoria } = a.icone();
    return el('span', { class: 'item-ativ' },
        el('span', { class: `activityiconcontainer small ${categoria}` }, icone(classe)),
        el('span', {}, comTipo ? el('span', { class: 'tipo' }, a.rotuloTipo()) : null,
            el('a', { href: a.url() ?? '#' }, a.titulo)));
}

function relatorioProfessor(alvo, rel) {
    const media = (valores) => {
        const v = valores.filter((x) => x !== null && x !== undefined).map(Number);
        return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null;
    };
    alvo.append(el('div', { class: 'gradereport-grader' },
        el('table', { class: 'generaltable table table-hover', id: 'user-grades' },
            el('thead', {}, el('tr', {},
                el('th', { class: 'usuario-fixo', scope: 'col' }, 'Nome / Sobrenome'),
                el('th', { scope: 'col' }, 'Endereço de email'),
                ...rel.colunas.map((c) => el('th', { scope: 'col' }, itemAtividade(c))),
                el('th', { scope: 'col', class: 'total' }, icone('fa-solid fa-calculator me-1'), 'Total do curso'))),
            el('tbody', {}, ...rel.linhas.map((l) => el('tr', {},
                el('th', { class: 'usuario-fixo', scope: 'row' }, el('span', { class: 'usuario-celula' },
                    el('img', { src: '/img/avatar.svg', alt: '' }), el('a', { href: `/user/profile.html?id=${l.alunoId}` }, l.nome))),
                el('td', {}, l.email),
                ...rel.colunas.map((c) => el('td', { class: `nota${reprovada(l.notas?.[c.id], c.notaMaxima) ? ' nota-reprovada' : ''}`, title: l.feedbacks?.[c.id] ?? '' }, formatarNota(l.notas?.[c.id]))),
                el('td', { class: 'nota total' }, formatarNota(l.total))))),
            el('tfoot', {}, el('tr', {},
                el('th', { class: 'usuario-fixo', scope: 'row' }, 'Média geral'),
                el('td', {}),
                ...rel.colunas.map((c) => el('td', { class: 'nota' }, formatarNota(media(rel.linhas.map((l) => l.notas?.[c.id]))))),
                el('td', { class: 'nota total' }, formatarNota(media(rel.linhas.map((l) => l.total)))))))));
    if (!rel.linhas.length) alvo.append(el('p', { class: 'mt-3 text-muted' }, 'Nenhum estudante inscrito neste curso.'));
}

function relatorioAluno(alvo, rel, curso) {
    const l = rel.linhas[0] ?? { notas: {}, feedbacks: {}, total: null };
    const totalMax = Number(rel.totalMaximo) || 0;
    const peso = (max) => (totalMax ? porcentagem(max, totalMax) : '-');
    const contribuicao = (nota) => (totalMax ? porcentagem(nota, totalMax) : '-');
    alvo.append(el('div', { class: 'table-responsive' },
        el('table', { class: 'table generaltable user-grade' },
            el('thead', {}, el('tr', {}, ...['Item de nota', 'Peso calculado', 'Nota', 'Intervalo', 'Porcentagem', 'Feedback', 'Contribuição para o total do curso']
                .map((t, i) => el('th', { scope: 'col', class: `header c${i}` }, t)))),
            el('tbody', {},
                el('tr', {}, el('th', { class: 'level1', colspan: 7 }, curso.nomeCompleto)),
                ...rel.colunas.map((c) => {
                    const nota = l.notas?.[c.id];
                    return el('tr', {},
                        el('th', { scope: 'row' }, itemAtividade(c, true)),
                        el('td', {}, peso(c.notaMaxima)),
                        el('td', { class: reprovada(nota, c.notaMaxima) ? 'nota-reprovada' : '' }, formatarNota(nota)),
                        el('td', {}, intervalo(c.notaMaxima)),
                        el('td', {}, porcentagem(nota, c.notaMaxima)),
                        el('td', {}, l.feedbacks?.[c.id] ?? ''),
                        el('td', {}, contribuicao(nota)));
                }),
                el('tr', { class: 'baggt' },
                    el('th', { scope: 'row' }, icone('fa-solid fa-calculator me-2'), 'Total do curso'),
                    el('td', {}, '-'),
                    el('td', {}, formatarNota(l.total)),
                    el('td', {}, intervalo(totalMax)),
                    el('td', {}, porcentagem(l.total, totalMax)),
                    el('td', {}, ''),
                    el('td', {}, '-'))))));
}

const ctx = await montarPaginaCurso('notas', 'Notas');
if (ctx) {
    const { curso, layout, professor } = ctx;
    const barra = el('div', { class: 'tertiary-navigation' },
        el('h2', {}, professor ? 'Relatório de notas' : 'Relatório do usuário'));
    if (professor) barra.append(menuExportar(`/cursos/${curso.id}/notas/exportar`));
    const corpo = el('div', {});
    layout.regiao.append(barra, corpo);
    const carregar = async () => {
        Estado.carregando(corpo);
        try {
            const rel = await api.get(`/cursos/${curso.id}/notas`);
            limpar(corpo);
            if (!rel.colunas.length) { Estado.vazio(corpo, 'Este curso ainda não tem itens de nota.'); return; }
            professor ? relatorioProfessor(corpo, rel) : relatorioAluno(corpo, rel, curso);
        } catch (erro) {
            Estado.erro(corpo, erro.message, carregar);
        }
    };
    await carregar();
}
