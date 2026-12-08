import { api } from '../api/ApiClient.js';
import { Estado } from '../componentes/Estado.js';
import { el, icone, html, parametro } from '../util/dom.js';
import { formatarDataMoodle } from '../util/datas.js';
import { formatarNota } from '../util/notas.js';
import { duracaoTexto } from '../modelos/Questionario.js';
import { montarAtividade } from './atividadeBase.js';

const LETRAS = 'abcdefghij';

function caixaRevisao(q, i) {
    const marcada = q.alternativaMarcadaId;
    const correta = q.alternativas.find((a) => a.correta);
    const vf = q.alternativas.length === 2 && q.alternativas.every((a) => ['Verdadeiro', 'Falso'].includes(a.texto));
    const situacao = marcada == null ? 'notanswered' : (q.acertou ? 'correct' : 'incorrect');
    return el('div', { class: `que multichoice deferredfeedback ${situacao}`, id: `question-${q.questaoId}` },
        el('div', { class: 'info' },
            el('h3', { class: 'no' }, 'Questão ', el('span', { class: 'qno' }, String(i + 1))),
            el('div', { class: 'state' }, marcada == null ? 'Não respondido' : (q.acertou ? 'Correto' : 'Incorreto')),
            el('div', { class: 'grade' }, `Atingiu ${formatarNota(q.acertou ? q.valor : 0)} de ${formatarNota(q.valor)}`)),
        el('div', { class: 'content' },
            el('div', { class: 'formulation clearfix' },
                el('div', { class: 'qtext' }, html(q.enunciado.replace(/\n/g, '<br>'))),
                el('fieldset', { class: 'ablock' },
                    el('legend', { class: 'prompt h6 fw-normal' }, 'Escolha uma opção:'),
                    el('div', { class: 'answer' }, ...q.alternativas.map((a, k) => {
                        const escolhida = a.id === marcada;
                        return el('div', { class: `r${k % 2} ${escolhida ? (a.correta ? 'correct' : 'incorrect') : ''}` },
                            el('input', { type: 'radio', disabled: true, checked: escolhida, 'aria-label': a.texto }),
                            el('span', {}, vf ? a.texto : `${LETRAS[k]}. ${a.texto}`),
                            escolhida ? icone(a.correta ? 'fa-solid fa-check' : 'fa-solid fa-xmark', a.correta ? 'Correto' : 'Incorreto') : null);
                    })))),
            el('div', { class: 'outcome' }, el('div', { class: 'rightanswer' }, `A resposta correta é: ${correta?.texto ?? '-'}`))));
}

const ctx = await montarAtividade({ semCabecalho: true, extraTrilha: [{ texto: 'Revisão' }], layoutExtra: { gavetaBlocos: true, limitada: false } });
if (ctx) {
    const { atividade, corpo, layout } = ctx;
    try {
        const r = await api.get(`/tentativas/${parametro('tentativa')}/revisao`);
        const pct = Number(r.notaMaxima) ? Math.round((Number(r.nota) / Number(r.notaMaxima)) * 100) : 0;
        const linha = (rot, val) => el('tr', {}, el('th', { scope: 'row', class: 'cell' }, rot), el('td', { class: 'cell' }, val));
        corpo.append(el('table', { class: 'generaltable generalbox quizreviewsummary table mb-4' }, el('tbody', {},
            linha('Iniciado em', formatarDataMoodle(r.iniciadaEm)),
            linha('Estado', 'Finalizada'),
            linha('Completo em', formatarDataMoodle(r.finalizadaEm)),
            linha('Tempo empregado', duracaoTexto(new Date(r.finalizadaEm) - new Date(r.iniciadaEm))),
            linha('Notas', `${formatarNota(r.pontos)}/${formatarNota(r.pontosMaximos)}`),
            linha('Avaliar', el('span', {}, el('b', {}, formatarNota(r.nota)), ` de um máximo de ${formatarNota(r.notaMaxima)}(${pct}%)`)))));
        const nav = el('div', { class: 'qn_buttons' });
        r.questoes.forEach((q, i) => {
            const estado = q.alternativaMarcadaId == null ? '' : (q.acertou ? ' correct' : ' incorrect');
            nav.append(el('a', { class: `qnbutton${estado}`, href: `#question-${q.questaoId}`, 'aria-label': `Questão ${i + 1}` }, String(i + 1)));
            corpo.append(caixaRevisao(q, i));
        });
        const fim = `/mod/quiz/view.html?id=${atividade.id}`;
        corpo.append(el('div', { class: 'submitbtns' }, el('a', { class: 'btn btn-primary proxima', href: fim }, 'Terminar revisão')));
        layout.blocos.append(el('section', { class: 'block block_quiz_navblock card mb-3', role: 'region', 'aria-label': 'Navegação do questionário' },
            el('div', { class: 'card-body p-3' }, el('h5', { class: 'card-title d-inline' }, 'Navegação do questionário'),
                el('div', { class: 'card-text content mt-3' }, nav, el('a', { href: fim }, 'Terminar revisão')))));
        if (window.innerWidth >= 992) layout.gavetaBlocos.abrir();
    } catch (erro) {
        Estado.erro(corpo, erro.message);
    }
}
