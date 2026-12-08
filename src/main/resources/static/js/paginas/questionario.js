import { api } from '../api/ApiClient.js';
import { Estado } from '../componentes/Estado.js';
import { Modal } from '../componentes/Modal.js';
import { Toast } from '../componentes/Toast.js';
import { el, limpar } from '../util/dom.js';
import { formatarDataMoodle } from '../util/datas.js';
import { formatarNota } from '../util/notas.js';
import { duracaoTexto } from '../modelos/Questionario.js';
import { montarAtividade } from './atividadeBase.js';
import { abasQuiz } from './abasQuiz.js';

const ctx = await montarAtividade({ abas: (a, c) => abasQuiz(a, c, 'quiz') });
if (ctx) {
    const { atividade, corpo, professor, definirStatus } = ctx;
    const d = atividade.detalhes;
    const limite = d.tempoLimiteMin ? duracaoTexto(d.tempoLimiteMin * 60000) : null;

    const carregar = async () => {
        Estado.carregando(corpo);
        let r;
        try {
            r = await api.get(`/questionarios/${atividade.id}/resumo`);
        } catch (erro) {
            Estado.erro(corpo, erro.message, carregar);
            return;
        }
        limpar(corpo);
        const max = r.notaMaxima ?? d.notaMaxima ?? 10;
        const fato = (rotulo, valor) => el('div', { class: 'quiz-fato' }, el('dt', {}, rotulo), el('dd', {}, valor));
        corpo.append(el('dl', { class: 'quizinfo' },
            fato('Tentativas permitidas', r.tentativasPermitidas ? String(r.tentativasPermitidas) : 'Ilimitado'),
            limite ? fato('Limite de tempo', limite) : null,
            fato('Método de avaliação', 'Nota mais alta')));

        if (professor) {
            corpo.append(el('div', { class: 'quizattempt' },
                el('p', {}, `Questões: ${r.totalQuestoes}`),
                el('a', { class: 'btn btn-primary', href: `/mod/quiz/edit.html?id=${atividade.id}` },
                    r.totalQuestoes ? 'Editar questões' : 'Adicionar questões')));
            return;
        }

        const finalizadas = r.tentativas.filter((t) => t.estado === 'FINALIZADA');
        if (r.emAndamentoId) definirStatus('Tentativa em andamento', 'alerta');
        else if (finalizadas.length) definirStatus(`Nota ${formatarNota(r.melhorNota)}/${formatarNota(max)}`, 'ok');
        else definirStatus(r.podeTentar ? 'Não respondido' : 'Fechado');
        if (r.tentativas.length) {
            corpo.append(el('h3', { class: 'mt-4' }, 'Resumo das suas tentativas anteriores'),
                el('div', { class: 'table-responsive' }, el('table', { class: 'generaltable quizattemptsummary table table-striped' },
                    el('thead', {}, el('tr', {}, ...['Tentativa', 'Estado', `Avaliar / ${formatarNota(max)}`, 'Revisão']
                        .map((t) => el('th', { scope: 'col' }, t)))),
                    el('tbody', {}, ...r.tentativas.map((t) => el('tr', {},
                        el('td', {}, String(t.numero)),
                        el('td', {}, t.estado === 'FINALIZADA'
                            ? el('span', {}, 'Finalizada', el('br'), el('span', { class: 'small text-muted' }, `Enviado ${formatarDataMoodle(t.finalizadaEm)}`))
                            : 'Em andamento'),
                        el('td', {}, formatarNota(t.nota)),
                        el('td', {}, t.estado === 'FINALIZADA'
                            ? el('a', { href: `/mod/quiz/review.html?id=${atividade.id}&tentativa=${t.id}` }, 'Revisão') : '')))))));
            if (finalizadas.length) {
                corpo.append(el('p', { class: 'text-center fw-bold mt-3' },
                    `Sua nota final neste questionário é ${formatarNota(r.melhorNota)}/${formatarNota(max)}.`));
            }
        }

        const area = el('div', { class: 'quizattempt' });
        if (r.emAndamentoId) {
            area.append(el('a', { class: 'btn btn-primary', href: `/mod/quiz/attempt.html?id=${atividade.id}` }, 'Continuar a última tentativa'));
        } else if (r.podeTentar) {
            area.append(el('button', { type: 'button', class: 'btn btn-primary', onclick: () => comecar() },
                finalizadas.length ? 'Tentar o questionário novamente' : 'Tentar responder o questionário agora'));
        } else {
            area.append(el('p', {}, r.motivo));
        }
        area.append(el('div', { class: 'mt-3' },
            el('a', { class: 'btn btn-secondary', href: `/course/view.html?id=${atividade.cursoId}` }, 'Voltar ao curso')));
        corpo.append(area);
    };

    async function comecar() {
        if (limite) {
            const ok = await Modal.confirmar(`O questionário tem um limite de tempo de ${limite}. O tempo começará a contar a partir do momento em que você iniciar sua tentativa e você deve enviar antes que o tempo acabe. Tem certeza que você deseja começar agora?`,
                { titulo: 'Iniciar tentativa', botao: 'Iniciar tentativa' });
            if (!ok) return;
        }
        try {
            await api.post(`/questionarios/${atividade.id}/tentativas`);
            location.href = `/mod/quiz/attempt.html?id=${atividade.id}`;
        } catch (erro) {
            Toast.erro(erro.message);
        }
    }

    await carregar();
}
