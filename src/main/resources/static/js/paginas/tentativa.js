import { api } from '../api/ApiClient.js';
import { Estado } from '../componentes/Estado.js';
import { Modal } from '../componentes/Modal.js';
import { Toast } from '../componentes/Toast.js';
import { el, html, limpar } from '../util/dom.js';
import { formatarNota } from '../util/notas.js';
import { Cronometro } from '../modelos/Questionario.js';
import { montarAtividade } from './atividadeBase.js';

const LETRAS = 'abcdefghij';

/** Tela da tentativa: uma questão por página, navegação na gaveta direita, cronômetro e envio. */
function iniciar({ atividade, corpo, layout }, tentativa) {
    const respostas = { ...tentativa.respostas };
    const questoes = tentativa.questoes;
    let pagina = 0; // questoes.length = página de resumo
    let enviando = false;
    let salvando = Promise.resolve(); // última gravação de resposta em andamento
    const cron = new Cronometro(tentativa.prazoFinal);
    const urlRevisao = `/mod/quiz/review.html?id=${atividade.id}&tentativa=${tentativa.id}`;

    async function enviar() {
        if (enviando) return;
        enviando = true;
        try {
            await salvando;
            await api.post(`/tentativas/${tentativa.id}/finalizar`);
        } catch (erro) {
            Toast.erro(erro.message);
        }
        location.href = urlRevisao;
    }

    const timer = cron.restante() !== null ? el('div', { id: 'quiz-timer', role: 'timer' }) : null;
    const botoesNav = el('div', { class: 'qn_buttons' });
    const progresso = el('p', { class: 'qn-progresso', 'aria-live': 'polite' });
    layout.blocos.append(el('section', { class: 'block block_quiz_navblock card mb-3', role: 'region', 'aria-label': 'Navegação do questionário' },
        el('div', { class: 'card-body p-3' },
            el('h5', { class: 'card-title d-inline' }, 'Navegação do questionário'),
            el('div', { class: 'card-text content mt-3' }, timer, progresso, botoesNav,
                el('a', { href: '#', class: 'endtestlink', onclick: (e) => { e.preventDefault(); irPara(questoes.length); } }, 'Finalizar tentativa ...')))));
    if (window.innerWidth >= 992) layout.gavetaBlocos.abrir();

    if (timer) {
        let intervalo = null;
        const tique = () => {
            timer.textContent = `Tempo restante ${cron.restante()}`;
            timer.classList.toggle('alerta', cron.segundosRestantes() < 60);
            if (cron.expirou()) {
                clearInterval(intervalo);
                Toast.mostrar('O tempo acabou. Sua tentativa foi enviada.', 'erro');
                enviar();
            }
        };
        intervalo = setInterval(tique, 1000);
        tique();
    }

    function desenharNav() {
        limpar(botoesNav);
        const feitas = questoes.filter((q) => respostas[q.id]).length;
        progresso.textContent = `${feitas} de ${questoes.length} respondidas`;
        questoes.forEach((q, i) => botoesNav.append(el('button', {
            type: 'button', class: `qnbutton${respostas[q.id] ? ' answersaved' : ''}${i === pagina ? ' thispage' : ''}`,
            title: respostas[q.id] ? 'Resposta salva' : 'Ainda não respondida', 'aria-label': `Questão ${i + 1}`,
            onclick: () => irPara(i),
        }, String(i + 1))));
    }

    async function irPara(n) {
        await salvando; // o resumo só é desenhado depois que a última resposta foi gravada
        pagina = n;
        desenhar();
        window.scrollTo({ top: 0 });
    }

    function salvar(q, alternativaId) {
        salvando = gravar(q, alternativaId);
        return salvando;
    }

    async function gravar(q, alternativaId) {
        try {
            await api.put(`/tentativas/${tentativa.id}/respostas`, { questaoId: q.id, alternativaId });
            if (alternativaId) respostas[q.id] = alternativaId; else delete respostas[q.id];
            desenharNav();
            const estado = corpo.querySelector('.que .state');
            if (estado) estado.textContent = alternativaId ? 'Resposta salva' : 'Ainda não respondida';
        } catch (erro) {
            Toast.erro(erro.message);
            // 409: o prazo acabou e o servidor já enviou a tentativa.
            if (erro.status === 409) location.href = urlRevisao;
        }
    }

    function caixaQuestao(q, i) {
        const nome = `q${q.id}`;
        const respondida = Boolean(respostas[q.id]);
        return el('div', { class: `que multichoice deferredfeedback ${respondida ? 'answersaved' : 'notyetanswered'}`, id: `question-${q.id}` },
            el('div', { class: 'info' },
                el('h3', { class: 'no' }, 'Questão ', el('span', { class: 'qno' }, String(i + 1))),
                el('div', { class: 'state' }, respondida ? 'Resposta salva' : 'Ainda não respondida'),
                el('div', { class: 'grade' }, `Vale ${formatarNota(q.valor)} ponto(s)`)),
            el('div', { class: 'content' },
                el('div', { class: 'formulation clearfix' },
                    el('div', { class: 'qtext' }, html(q.enunciado.replace(/\n/g, '<br>'))),
                    el('fieldset', { class: 'ablock' },
                        el('legend', { class: 'prompt h6 fw-normal' }, 'Escolha uma opção:'),
                        el('div', { class: 'answer' }, ...q.alternativas.map((a, k) => {
                            const id = `${nome}_${a.id}`;
                            return el('div', { class: `r${k % 2}` },
                                el('input', { type: 'radio', name: nome, id, value: a.id, checked: respostas[q.id] === a.id, onchange: () => salvar(q, a.id) }),
                                el('label', { for: id }, q.tipo === 'VERDADEIRO_FALSO' ? a.texto : `${LETRAS[k]}. ${a.texto}`));
                        }))),
                    el('div', { class: 'mt-2' }, el('a', { href: '#', class: 'limpar-escolha', onclick: (e) => {
                        e.preventDefault();
                        corpo.querySelectorAll(`input[name="${nome}"]`).forEach((r) => { r.checked = false; });
                        salvar(q, null);
                    } }, 'Limpar minha escolha')))));
    }

    function resumo() {
        return el('div', {},
            el('h2', { class: 'h3 mb-3' }, 'Resumo da tentativa'),
            el('p', { class: 'resumo-contagem' }, `${questoes.filter((q) => respostas[q.id]).length} de ${questoes.length} questões respondidas.`),
            el('table', { class: 'generaltable quizsummaryofattempt table' },
                el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Questão'), el('th', { scope: 'col' }, 'Estado'))),
                el('tbody', {}, ...questoes.map((q, i) => el('tr', {},
                    el('td', {}, el('a', { href: '#', onclick: (e) => { e.preventDefault(); irPara(i); } }, String(i + 1))),
                    el('td', {}, el('span', { class: `resumo-estado${respostas[q.id] ? ' salva' : ''}` }, respostas[q.id] ? 'Resposta salva' : 'Ainda não respondida')))))),
            el('div', { class: 'text-center my-3' },
                el('button', { type: 'button', class: 'btn btn-secondary mb-3', onclick: () => irPara(0) }, 'Retornar à tentativa'),
                cron.restante() !== null ? el('p', {}, 'Esta tentativa deve ser enviada antes do fim do tempo.') : null,
                el('div', {}, el('button', { type: 'button', class: 'btn btn-primary', onclick: async () => {
                    const ok = await Modal.confirmar('Uma vez enviadas, você não poderá mais alterar suas respostas desta tentativa.',
                        { titulo: 'Enviar tudo e terminar', botao: 'Enviar tudo e terminar' });
                    if (ok) enviar();
                } }, 'Enviar tudo e terminar'))));
    }

    function desenhar() {
        limpar(corpo);
        desenharNav();
        if (pagina >= questoes.length) { corpo.append(resumo()); return; }
        const ultima = pagina === questoes.length - 1;
        corpo.append(caixaQuestao(questoes[pagina], pagina),
            el('div', { class: 'submitbtns' },
                pagina > 0 ? el('button', { type: 'button', class: 'btn btn-secondary', onclick: () => irPara(pagina - 1) }, 'Página anterior') : null,
                el('button', { type: 'button', class: 'btn btn-primary proxima', onclick: () => irPara(pagina + 1) },
                    ultima ? 'Finalizar tentativa ...' : 'Próxima página')));
    }

    desenhar();
}

const ctx = await montarAtividade({ semCabecalho: true, layoutExtra: { gavetaBlocos: true, limitada: false } });
if (ctx) {
    try {
        iniciar(ctx, await api.post(`/questionarios/${ctx.atividade.id}/tentativas`));
    } catch (erro) {
        Estado.erro(ctx.corpo, erro.message);
    }
}
