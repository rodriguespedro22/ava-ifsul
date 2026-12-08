import { Layout } from '../componentes/Layout.js';
import { LinhaDoTempo } from '../componentes/LinhaDoTempo.js';
import { Calendario } from '../componentes/Calendario.js';
import { SemanaFaixa, rotuloSemana, inicioDaSemana } from '../componentes/SemanaFaixa.js';
import { api } from '../api/ApiClient.js';
import { feriados } from '../api/FeriadosService.js';
import { el, limpar } from '../util/dom.js';
import { saudacao } from '../util/saudacao.js';
import { corDisciplina } from '../util/coresDisciplina.js';
import { urlAtividade } from '../util/icones.js';

// Requisito 5: Painel (my/index.html) — saudação, contadores, semana, próximo passo, disciplinas, avisos,
// linha do tempo e calendário.
const layout = await Layout.montar({ titulo: 'Início', ativo: 'myhome', classeBody: 'pagelayout-mydashboard path-my painel-novo', semTitulo: true });
const usuario = layout.usuario;
const agora = new Date();
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const DIAS_LONGOS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const num = (v, casas = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const estado = (texto, papel = 'status') => el('p', { class: 'painel-estado', role: papel }, texto);
const erro = (texto, tentar) => el('div', { class: 'painel-estado', role: 'alert' }, `${texto} `,
    tentar ? el('button', { type: 'button', class: 'painel-link-botao', onclick: tentar }, 'Tentar novamente') : null);

function painel(classe, id, titulo, { chip = null, link = null } = {}) {
    const chipEl = el('span', { class: 'painel-chip', hidden: true });
    const corpo = el('div', { class: 'painel-corpo' }, estado('Carregando...'));
    const secao = el('section', { class: `painel-bloco ${classe}`, 'aria-labelledby': id, id: classe === 'painel-calendario' ? 'calendario' : null },
        el('div', { class: 'painel-ph' }, el('h2', { id }, titulo), chipEl,
            link ? el('a', { href: link.href }, link.texto) : null),
        corpo);
    const definirChip = (t) => { chipEl.textContent = t ?? ''; chipEl.hidden = !t; };
    if (chip) definirChip(chip);
    return { secao, corpo, definirChip };
}

function tile(rotulo) {
    const v = el('span', { class: 'painel-tile-v' }, '–');
    const c = el('span', { class: 'painel-tile-c' }, 'Carregando...');
    const l = el('span', { class: 'painel-tile-l' }, rotulo);
    const secao = el('section', { class: 'painel-tile', 'aria-label': rotulo }, l, v, c);
    return { secao, preencher: (valor, comentario, rot) => { v.textContent = valor; c.textContent = comentario; if (rot) l.textContent = rot; } };
}

const quandoTexto = (quando) => {
    const d = new Date(quando);
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    const dias = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - hoje) / 86400000);
    const h = String(quando).slice(11, 16);
    if (dias === 0) return `hoje, ${h}`;
    if (dias === 1) return `amanhã, ${h}`;
    return `${DIAS_LONGOS[d.getDay()].toLowerCase()}, ${d.getDate()} de ${MESES[d.getMonth()]}, ${h}`;
};
const dataCurta = (iso) => {
    const d = new Date(iso);
    if (d.toDateString() === agora.toDateString()) return `hoje, ${String(iso).slice(11, 16)}`;
    return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`;
};

// ---------- Estrutura ----------
const titulo = el('h1', { class: 'painel-titulo' }, `Olá, ${usuario.nome ?? ''}.`);
const subtitulo = el('p', { class: 'painel-sub' }, `${DIAS_LONGOS[agora.getDay()]}, ${agora.getDate()} de ${MESES[agora.getMonth()]}`);
const tiles = [tile('Entregas nesta semana'), tile('Questionários nesta semana'), tile('Média até agora'), tile('Avisos recentes')];
const semana = painel('painel-semana', 'painel-semana-t', 'Sua semana', { chip: rotuloSemana(inicioDaSemana(agora)), link: { href: '#calendario', texto: 'Abrir calendário' } });
const proximo = painel('painel-proximo', 'painel-proximo-t', 'Próximo passo');
const disciplinas = painel('painel-metade', 'painel-disc-t', 'Disciplinas', { link: { href: '/my/courses.html', texto: 'Ver todas' } });
const avisos = painel('painel-metade', 'painel-avisos-t', 'Avisos recentes');
const linha = painel('painel-inteiro', 'linha-do-tempo-titulo', 'Linha do tempo');
const calendario = painel('painel-calendario', 'calendario-titulo', 'Calendário');

layout.regiao.append(el('div', { class: 'painel-col' },
    el('header', { class: 'painel-ola' }, titulo, subtitulo),
    ...tiles.map((t) => t.secao),
    semana.secao, proximo.secao, disciplinas.secao, avisos.secao, linha.secao, calendario.secao));

// ---------- Dados ----------
const pedir = (p) => api.get(p).then((v) => ({ ok: true, v }), (e) => ({ ok: false, e }));
const [cursosR, progressoR] = await Promise.all([pedir('/cursos'), pedir('/painel/progresso')]);
const cursos = cursosR.ok ? cursosR.v : [];
const professor = cursos.some((c) => c.meuPapel === 'PROFESSOR') && !cursos.some((c) => c.meuPapel === 'ALUNO');

const faixa = new SemanaFaixa(semana.corpo, { buscarSemana: (inicio) => api.get(`/painel/semana?inicio=${inicio}`), feriados, hoje: agora });
const eventos = await faixa.render();

// Saudação
if (eventos) {
    const s = saudacao(agora, usuario.nome, professor ? [] : eventos);
    limpar(titulo);
    if (s.destaque) {
        const i = s.titulo.lastIndexOf(s.destaque);
        titulo.append(s.titulo.slice(0, i), el('em', {}, s.destaque), s.titulo.slice(i + s.destaque.length));
    } else if (professor) {
        titulo.append(s.titulo.split('. ')[0] + '.');
    } else {
        titulo.append(s.titulo);
    }
}

function renderContadores() {
    const prog = progressoR.ok ? progressoR.v : null;
    if (professor) {
        const aCorrigir = prog ? prog.reduce((s, p) => s + (p.total - p.concluidas), 0) : null;
        const recebidos = prog ? prog.reduce((s, p) => s + p.total, 0) : null;
        const disc = prog ? prog.filter((p) => p.total - p.concluidas > 0).length : 0;
        tiles[0].preencher(aCorrigir ?? '–', prog ? `em ${plural(disc, 'disciplina', 'disciplinas')}` : 'Indisponível', 'Envios para corrigir');
        tiles[1].preencher(recebidos ?? '–', prog ? `${prog.reduce((s, p) => s + p.concluidas, 0)} já corrigidos` : 'Indisponível', 'Envios recebidos');
        const prazos = eventos ? eventos.filter((e) => e.marco !== 'ABRE') : null;
        tiles[2].preencher(prazos ? prazos.length : '–', prazos?.[0] ? `Próximo: ${prazos[0].titulo}` : (prazos ? 'Nenhum prazo' : 'Indisponível'), 'Prazos nesta semana');
    } else {
        const entregas = eventos ? eventos.filter((e) => e.marco === 'PRAZO') : null;
        tiles[0].preencher(entregas ? entregas.length : '–',
            entregas ? `${entregas.filter((e) => e.status === 'ENVIADA').length} já ${entregas.filter((e) => e.status === 'ENVIADA').length === 1 ? 'enviada' : 'enviadas'}` : 'Indisponível');
        const quizzes = eventos ? eventos.filter((e) => e.marco === 'FECHA') : null;
        const abertos = quizzes ? quizzes.filter((e) => e.status !== 'ENVIADA') : [];
        tiles[1].preencher(quizzes ? quizzes.length : '–', quizzes ? (abertos[0] ? abertos[0].titulo : 'Nenhum pendente') : 'Indisponível');
    }
    const comNota = prog ? prog.filter((p) => p.media != null) : [];
    const media = comNota.length ? comNota.reduce((s, p) => s + Number(p.media), 0) / comNota.length : null;
    tiles[professor ? 3 : 2].preencher(media == null ? '–' : num(media),
        !prog ? 'Indisponível' : (comNota.length ? `em ${plural(comNota.length, 'disciplina', 'disciplinas')}` : 'Nenhuma nota ainda'),
        professor ? 'Média das notas lançadas' : 'Média até agora');
}
renderContadores();

// Próximo passo
function renderProximo() {
    const c = limpar(proximo.corpo);
    if (professor) {
        if (!progressoR.ok) return c.append(erro('Não foi possível carregar a fila de correção.', () => location.reload()));
        const alvo = [...progressoR.v].sort((a, b) => (b.total - b.concluidas) - (a.total - a.concluidas))[0];
        if (!alvo || alvo.total - alvo.concluidas === 0) return c.append(estado('Nenhum envio aguardando correção.'));
        const n = alvo.total - alvo.concluidas;
        return c.append(el('div', { class: 'painel-what' }, el('span', {}, alvo.nome),
            el('b', {}, `${plural(n, 'envio aguardando', 'envios aguardando')} correção`),
            el('span', {}, `${alvo.concluidas} de ${alvo.total} já corrigidos`)),
        el('a', { class: 'painel-btn', href: `/course/view.html?id=${alvo.cursoId}` }, 'Abrir disciplina'));
    }
    if (!eventos) return c.append(erro('Não foi possível carregar suas entregas.', () => location.reload()));
    const e = eventos.find((x) => x.marco !== 'ABRE' && (x.status === 'PENDENTE' || x.status === 'VENCENDO') && new Date(x.quando) >= agora);
    if (!e) return c.append(estado('Tudo em dia nesta semana.'));
    const url = urlAtividade(e.tipo, e.atividadeId) ?? '#';
    const quiz = e.tipo === 'QUESTIONARIO';
    c.append(el('div', { class: 'painel-what' }, el('span', {}, e.cursoNome), el('b', {}, e.titulo),
        el('span', { class: 'painel-falta' }, `${quiz ? 'Fecha' : 'Vence'} ${quandoTexto(e.quando)}`),
        el('span', {}, quiz ? 'Ainda não respondido' : 'Nenhum arquivo enviado')),
    el('a', { class: 'painel-btn', href: url }, quiz ? 'Responder questionário' : 'Enviar tarefa'));
}
renderProximo();

// Disciplinas
function renderDisciplinas() {
    const c = limpar(disciplinas.corpo);
    if (!progressoR.ok) return c.append(erro('Não foi possível carregar as disciplinas.', () => location.reload()));
    const lista = progressoR.v;
    disciplinas.definirChip(String(lista.length));
    if (!lista.length) return c.append(estado('Você ainda não está em nenhuma disciplina.'));
    c.append(el('ul', { class: 'painel-lista' }, ...lista.map((p) => {
        const pct = p.total ? Math.round((p.concluidas / p.total) * 100) : 0;
        const desc = professor ? `${p.concluidas} de ${p.total} envios corrigidos` : `${p.concluidas} de ${p.total} atividades`;
        return el('li', {}, el('a', { class: 'painel-row', href: `/course/view.html?id=${p.cursoId}` },
            el('span', { class: 'painel-dot', style: `background:${corDisciplina(p.cursoId).ponto}`, 'aria-hidden': 'true' }),
            el('span', { class: 'painel-t' }, el('b', {}, p.nome), el('span', {}, [p.professor, desc].filter(Boolean).join(' · '))),
            el('span', { class: 'painel-bar', role: 'img', 'aria-label': `${pct}% concluído` }, el('i', { style: `width:${pct}%` })),
            el('span', { class: `painel-grade${p.media == null ? ' vazia' : ''}`, 'aria-label': p.media == null ? 'Sem média' : `Média ${num(Number(p.media))}` },
                p.media == null ? '–' : num(Number(p.media)))));
    })));
}
renderDisciplinas();

// Avisos: discussões dos fóruns do tipo AVISOS de cada disciplina.
async function renderAvisos() {
    const tileAvisos = tiles[3];
    if (!cursosR.ok) {
        limpar(avisos.corpo).append(erro('Não foi possível carregar os avisos.', renderAvisos));
        tileAvisos.preencher('–', 'Indisponível');
        return;
    }
    limpar(avisos.corpo).append(estado('Carregando...'));
    try {
        const porCurso = await Promise.all(cursos.map(async (curso) => {
            const secoes = await api.get(`/cursos/${curso.id}/conteudo`);
            const foruns = secoes.flatMap((s) => s.atividades ?? []).filter((a) => a.tipo === 'FORUM' && a.detalhes?.tipoForum === 'AVISOS');
            const listas = await Promise.all(foruns.map(async (f) => (await api.get(`/foruns/${f.id}/discussoes`))
                .map((d) => ({ ...d, forumId: f.id, cursoId: curso.id, cursoNome: curso.nomeBreve || curso.nomeCompleto }))));
            return listas.flat();
        }));
        const todos = porCurso.flat().sort((a, b) => String(b.criadaEm).localeCompare(String(a.criadaEm)));
        const semanaAtras = new Date(agora.getTime() - 7 * 86400000);
        const recentes = todos.filter((d) => new Date(d.criadaEm) >= semanaAtras);
        avisos.definirChip(recentes.length ? `${recentes.length} nesta semana` : null);
        tileAvisos.preencher(recentes.length, todos[0] ? `Último: ${todos[0].assunto}` : 'Nenhum aviso', 'Avisos nesta semana');
        const c = limpar(avisos.corpo);
        if (!todos.length) return c.append(estado('Nenhum aviso publicado.'));
        c.append(el('ul', { class: 'painel-lista' }, ...todos.slice(0, 3).map((d) => {
            const cor = corDisciplina(d.cursoId);
            return el('li', {}, el('a', { class: 'painel-row', href: `/mod/forum/discuss.html?id=${d.forumId}&d=${d.id}` },
                el('span', { class: 'painel-av', style: `background:${cor.fundo};color:${cor.texto}`, 'aria-hidden': 'true' }, d.iniciais ?? ''),
                el('span', { class: 'painel-t' }, el('b', {}, d.assunto), el('span', {}, `${d.autor} · ${d.cursoNome} · ${dataCurta(d.criadaEm)}`))));
        })));
    } catch {
        limpar(avisos.corpo).append(erro('Não foi possível carregar os avisos.', renderAvisos));
        tileAvisos.preencher('–', 'Indisponível');
    }
}
renderAvisos();

// Linha do tempo e calendário (mantidos do painel original).
limpar(linha.corpo);
new LinhaDoTempo(linha.corpo, api, { hoje: `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}` }).render();
limpar(calendario.corpo).classList.add('maincalendar');
new Calendario(calendario.corpo, {
    buscarEventos: (mes) => api.get(`/painel/eventos?mes=${mes}`),
    feriados,
    cursos,
}).render(agora.getFullYear(), agora.getMonth() + 1);
if (location.hash === '#calendario') requestAnimationFrame(() => calendario.secao.scrollIntoView());
