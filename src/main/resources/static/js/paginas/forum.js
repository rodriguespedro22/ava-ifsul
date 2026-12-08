import { api } from '../api/ApiClient.js';
import { Estado } from '../componentes/Estado.js';
import { Toast } from '../componentes/Toast.js';
import { el, icone, limpar } from '../util/dom.js';
import { formatarCurta } from '../util/datas.js';
import { montarAtividade } from './atividadeBase.js';

/** Formulário "Acrescentar um novo tópico" (assunto + mensagem), com erros por campo. */
function formularioTopico(forumId, aoCancelar) {
    const campo = (id, rotulo, controle) => el('div', { class: 'mb-3' },
        el('label', { class: 'form-label', for: id }, rotulo, el('span', { class: 'text-danger ms-1', title: 'Obrigatório' }, '*')),
        controle, el('div', { class: 'invalid-feedback', id: `${id}-erro` }));
    const assunto = el('input', { type: 'text', class: 'form-control', id: 'assunto', maxlength: 255, 'aria-describedby': 'assunto-erro' });
    const mensagem = el('textarea', { class: 'form-control', id: 'mensagem', rows: 8, 'aria-describedby': 'mensagem-erro' });
    const enviar = el('button', { type: 'submit', class: 'btn btn-primary' }, 'Postar no fórum');
    const form = el('form', { class: 'novo-topico', novalidate: true, onsubmit: async (e) => {
        e.preventDefault();
        [assunto, mensagem].forEach((c) => c.classList.remove('is-invalid'));
        enviar.disabled = true;
        try {
            const d = await api.post(`/foruns/${forumId}/discussoes`, { assunto: assunto.value, mensagem: mensagem.value });
            location.href = `/mod/forum/discuss.html?id=${forumId}&d=${d.id}`;
        } catch (erro) {
            const campos = erro.campos ?? {};
            for (const [nome, msg] of Object.entries(campos)) {
                const c = nome === 'assunto' ? assunto : mensagem;
                c.classList.add('is-invalid');
                form.querySelector(`#${nome}-erro`).textContent = msg;
            }
            if (!Object.keys(campos).length) Toast.erro(erro.message);
            enviar.disabled = false;
        }
    } },
    campo('assunto', 'Assunto', assunto),
    campo('mensagem', 'Mensagem', mensagem),
    el('div', { class: 'd-flex gap-2' }, enviar, el('button', { type: 'button', class: 'btn btn-secondary', onclick: aoCancelar }, 'Cancelar')));
    return form;
}

const ctx = await montarAtividade();
if (ctx) {
    const { atividade, corpo, professor } = ctx;
    const avisos = atividade.detalhes.tipoForum === 'AVISOS';
    const podeCriar = !avisos || professor;
    const area = el('div', {});
    corpo.append(area);

    const carregar = async () => {
        Estado.carregando(area);
        let lista;
        try {
            lista = await api.get(`/foruns/${atividade.id}/discussoes`);
        } catch (erro) {
            Estado.erro(area, erro.message, carregar);
            return;
        }
        limpar(area);
        if (podeCriar) {
            const botao = el('button', { type: 'button', class: 'btn btn-primary mb-3', onclick: () => {
                botao.replaceWith(formularioTopico(atividade.id, () => carregar()));
                area.querySelector('#assunto')?.focus();
            } }, avisos ? 'Acrescentar um novo tópico' : 'Acrescentar um novo tópico de discussão');
            area.append(botao);
        }
        if (!lista.length) {
            area.append(el('div', { class: 'forumnodiscuss alert alert-info' }, 'Ainda não há nenhum tópico de discussão neste fórum.'));
            return;
        }
        area.append(el('div', { class: 'table-responsive' }, el('table', { class: 'table discussion-list' },
            el('thead', {}, el('tr', {},
                el('th', { scope: 'col' }, 'Discussão'),
                el('th', { scope: 'col' }, 'Iniciado por'),
                el('th', { scope: 'col', class: 'text-center' }, 'Respostas'),
                el('th', { scope: 'col' }, 'Última mensagem'))),
            el('tbody', {}, ...lista.map((d) => el('tr', { class: 'discussion' },
                el('th', { scope: 'row', class: 'topic' }, el('a', { href: `/mod/forum/discuss.html?id=${atividade.id}&d=${d.id}` }, d.assunto)),
                el('td', { class: 'author' }, el('div', { class: 'd-flex align-items-center gap-2' },
                    el('span', { class: 'avatar-iniciais', 'aria-hidden': 'true' }, d.iniciais), d.autor)),
                el('td', { class: 'text-center' }, String(d.respostas)),
                el('td', { class: 'lastpost' }, el('div', {}, d.ultimoAutor), el('small', { class: 'text-muted' }, formatarCurta(d.ultimaMensagem)))))))));
    };
    if (!podeCriar) corpo.prepend(el('p', { class: 'text-muted small' }, icone('fa-solid fa-circle-info me-1'), 'Apenas professores publicam neste fórum de avisos. Você pode responder aos tópicos.'));
    await carregar();
}
