import { api } from '../api/ApiClient.js';
import { Estado } from '../componentes/Estado.js';
import { Modal } from '../componentes/Modal.js';
import { Toast } from '../componentes/Toast.js';
import { el, htmlConfiavel, limpar, parametro } from '../util/dom.js';
import { formatarDataMoodle } from '../util/datas.js';
import { Layout } from '../componentes/Layout.js';
import { montarAtividade } from './atividadeBase.js';
import { corPessoa } from '../util/corPessoa.js';

const estiloAvatar = (nome) => { const c = corPessoa(nome); return `background:${c.fundo};color:${c.texto}`; };

/** Um post no estilo Moodle: avatar, assunto, "por Fulano - data", mensagem e ações. */
function post(p, assunto, primeiro, aoResponder) {
    const mensagem = el('div', { class: 'post-content-container' });
    htmlConfiavel(mensagem, p.mensagemHtml); // o servidor já escapou o texto: só <br> chega como HTML
    return el('article', { class: `forum-post-container${primeiro ? '' : ' indent'}`, id: `p${p.id}` },
        el('div', { class: 'forumpost' },
            el('div', { class: 'd-flex gap-3' },
                el('span', { class: 'avatar-iniciais grande', 'aria-hidden': 'true', style: estiloAvatar(p.autor) }, p.iniciais),
                el('div', { class: 'flex-grow-1 min-w-0' },
                    el('h3', { class: 'h6 mb-0 fw-bold' }, primeiro ? assunto : `Re: ${assunto}`),
                    el('div', { class: 'mb-3 text-muted small' }, 'por ', el('strong', { class: 'text-body' }, p.autor), ` - ${formatarDataMoodle(p.criadaEm)}`),
                    mensagem,
                    el('div', { class: 'post-actions text-end' },
                        el('button', { type: 'button', class: 'btn btn-link btn-sm', onclick: aoResponder }, 'Responder'))))));
}

const discussaoId = parametro('d');
let discussao;
try {
    discussao = await api.get(`/discussoes/${discussaoId}`);
} catch (erro) {
    const layout = await Layout.montar({ titulo: 'Fórum' });
    Estado.erro(layout.regiao, erro.message);
}

const ctx = discussao ? await montarAtividade({ semCabecalho: true, extraTrilha: [{ texto: discussao.assunto }] }) : null;
if (ctx) {
    const { atividade, corpo } = ctx;
    const area = el('div', { class: 'discussion-container' });
    corpo.append(area);

    const caixaResposta = () => {
        area.querySelector('.caixa-resposta')?.remove();
        const texto = el('textarea', { class: 'form-control', rows: 5, id: 'resposta', 'aria-label': 'Sua resposta' });
        const enviar = el('button', { type: 'submit', class: 'btn btn-primary btn-sm' }, 'Enviar resposta');
        const form = el('form', { class: 'caixa-resposta indent', onsubmit: async (e) => {
            e.preventDefault();
            if (!texto.value.trim()) { texto.classList.add('is-invalid'); texto.focus(); return; }
            enviar.disabled = true;
            try {
                discussao = await api.post(`/discussoes/${discussao.id}/respostas`, { mensagem: texto.value });
                Toast.sucesso('Sua mensagem foi publicada.');
                desenhar();
                document.getElementById(`p${discussao.posts.at(-1).id}`)?.scrollIntoView({ block: 'center' });
            } catch (erro) {
                Toast.erro(erro.message);
                enviar.disabled = false;
            }
        } }, el('label', { class: 'form-label', for: 'resposta' }, `Responder a "${discussao.assunto}"`), texto,
        el('div', { class: 'invalid-feedback' }, 'Escreva uma mensagem.'),
        el('div', { class: 'd-flex gap-2 mt-2' }, enviar, el('button', { type: 'button', class: 'btn btn-secondary btn-sm', onclick: () => form.remove() }, 'Cancelar')));
        area.append(form);
        texto.focus();
    };

    function desenhar() {
        limpar(area);
        area.append(el('h2', { class: 'h3 mb-3' }, discussao.assunto));
        if (discussao.podeExcluir) {
            area.append(el('div', { class: 'text-end mb-2' }, el('button', { type: 'button', class: 'btn btn-outline-danger btn-sm', onclick: async () => {
                if (!(await Modal.confirmar('Tem certeza de que deseja excluir este tópico e todas as respostas?', { titulo: 'Excluir', botao: 'Excluir', perigo: true }))) return;
                try {
                    await api.delete(`/discussoes/${discussao.id}`);
                    location.href = `/mod/forum/view.html?id=${atividade.id}`;
                } catch (erro) { Toast.erro(erro.message); }
            } }, 'Excluir tópico')));
        }
        discussao.posts.forEach((p, i) => area.append(post(p, discussao.assunto, i === 0, caixaResposta)));
    }
    desenhar();
}
