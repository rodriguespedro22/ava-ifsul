import { api } from '../api/ApiClient.js';
import { Estado } from '../componentes/Estado.js';
import { Modal } from '../componentes/Modal.js';
import { Toast } from '../componentes/Toast.js';
import { menuExportar } from '../componentes/MenuExportar.js';
import { el, icone, limpar } from '../util/dom.js';
import { tempoRelativo } from '../util/datas.js';
import { montarPaginaCurso } from './cursoBase.js';

const PAPEIS = { ALUNO: 'Estudante', PROFESSOR: 'Professor' };
const LETRAS = ['Todos', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

const ultimoAcesso = (iso) => (iso ? tempoRelativo(Date.now() - new Date(iso).getTime()) : 'Nunca');

function inscrever(curso, aoConcluir) {
    let escolhido = null;
    const busca = el('input', { type: 'search', class: 'form-control', id: 'busca-usuarios', placeholder: 'Pesquisar', autocomplete: 'off' });
    const resultados = el('div', { class: 'resultados-usuarios', role: 'radiogroup', 'aria-label': 'Usuários encontrados' });
    const papel = el('select', { class: 'form-select', id: 'papel-inscricao' },
        el('option', { value: 'ALUNO' }, 'Estudante'), el('option', { value: 'PROFESSOR' }, 'Professor'));
    const pesquisar = async () => {
        const termo = busca.value.trim();
        limpar(resultados);
        if (termo.length < 2) { resultados.append(el('p', { class: 'text-muted small m-2' }, 'Digite ao menos 2 letras do nome, usuário ou email.')); return; }
        try {
            const lista = await api.get(`/usuarios?busca=${encodeURIComponent(termo)}`);
            if (!lista.length) { resultados.append(el('p', { class: 'text-muted small m-2' }, 'Nenhum usuário encontrado.')); return; }
            for (const u of lista) {
                const radio = el('input', { type: 'radio', name: 'usuario', value: u.id, class: 'form-check-input', 'aria-label': `${u.nome} ${u.sobrenome} (${u.email})`, onchange: () => { escolhido = u.id; } });
                resultados.append(el('label', {}, radio, el('span', {}, `${u.nome} ${u.sobrenome}`, el('span', { class: 'email d-block' }, u.email))));
            }
        } catch (erro) {
            resultados.append(el('p', { class: 'text-danger small m-2' }, erro.message));
        }
    };
    let t;
    busca.addEventListener('input', () => { clearTimeout(t); t = setTimeout(pesquisar, 300); });
    pesquisar();

    let modal;
    const confirmar = el('button', { type: 'button', class: 'btn btn-primary', onclick: async () => {
        if (!escolhido) { Toast.erro('Selecione um usuário.'); return; }
        confirmar.disabled = true;
        try {
            await api.post(`/cursos/${curso.id}/matriculas`, { usuarioId: escolhido, papel: papel.value });
            Toast.sucesso('Usuário inscrito.');
            modal.fechar(true);
            aoConcluir();
        } catch (erro) {
            Toast.erro(erro.message);
        } finally {
            confirmar.disabled = false;
        }
    } }, 'Inscrever usuários');
    const cancelar = el('button', { type: 'button', class: 'btn btn-secondary', onclick: () => modal.fechar(false) }, 'Cancelar');
    modal = new Modal({
        titulo: 'Inscrever usuários',
        corpo: el('div', {},
            el('div', { class: 'mb-3' }, el('label', { class: 'form-label', for: 'busca-usuarios' }, 'Selecionar usuários'), busca),
            el('div', { class: 'mb-3' }, resultados),
            el('div', { class: 'mb-0' }, el('label', { class: 'form-label', for: 'papel-inscricao' }, 'Atribuir papel'), papel)),
        botoes: [confirmar, cancelar],
    });
    modal.abrir();
    busca.focus();
}

const ctx = await montarPaginaCurso('participantes', 'Participantes');
if (ctx) {
    const { curso, layout, professor } = ctx;
    const filtros = { papel: '', busca: '', letra: 'Todos' };
    let participantes = [];

    const barra = el('div', { class: 'tertiary-navigation' }, el('h2', {}, 'Participantes'));
    if (professor) {
        barra.append(el('button', { type: 'button', class: 'btn btn-primary', onclick: () => inscrever(curso, carregar) }, 'Inscrever usuários'),
            menuExportar(`/cursos/${curso.id}/participantes/exportar`));
    }
    const papelSel = el('select', { class: 'form-select w-auto', id: 'filtro-papel', 'aria-label': 'Papéis' },
        el('option', { value: '' }, 'Todos os papéis'), el('option', { value: 'ALUNO' }, 'Estudante'), el('option', { value: 'PROFESSOR' }, 'Professor'));
    const buscaInput = el('input', { type: 'search', class: 'form-control w-auto', placeholder: 'Palavra-chave', 'aria-label': 'Palavra-chave' });
    const letras = el('div', { class: 'initialbar', role: 'group', 'aria-label': 'Filtrar pelo nome' }, el('span', { class: 'rotulo' }, 'Nome'));
    for (const l of LETRAS) {
        letras.append(el('button', { type: 'button', class: l === 'Todos' ? 'active' : '', onclick: (e) => {
            filtros.letra = l;
            letras.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b === e.currentTarget));
            desenhar();
        } }, l));
    }
    const contagem = el('p', { 'data-region': 'participant-count', class: 'mb-2' });
    const tabelaArea = el('div', { class: 'table-responsive' });
    layout.regiao.append(barra,
        el('div', { class: 'd-flex flex-wrap gap-2 mb-3' }, papelSel, buscaInput, el('button', { type: 'button', class: 'btn btn-link', onclick: () => {
            papelSel.value = ''; buscaInput.value = ''; filtros.papel = ''; filtros.busca = ''; desenhar();
        } }, 'Limpar filtros')),
        letras, contagem, tabelaArea);

    function passa(p) {
        if (filtros.papel && p.papel !== filtros.papel) return false;
        if (filtros.busca && !`${p.nomeCompleto} ${p.email}`.toLowerCase().includes(filtros.busca)) return false;
        if (filtros.letra !== 'Todos' && !p.nomeCompleto.toUpperCase().startsWith(filtros.letra)) return false;
        return true;
    }

    function celulaPapel(p) {
        if (!professor) return PAPEIS[p.papel];
        const sel = el('select', { class: 'form-select form-select-sm w-auto', 'aria-label': `Papel de ${p.nomeCompleto}` },
            ...Object.entries(PAPEIS).map(([v, t]) => el('option', { value: v, selected: v === p.papel }, t)));
        sel.addEventListener('change', async () => {
            try {
                await api.put(`/matriculas/${p.matriculaId}?papel=${sel.value}`);
                Toast.sucesso(`Papel de ${p.nomeCompleto} alterado para ${PAPEIS[sel.value]}.`);
                await carregar();
            } catch (erro) {
                Toast.erro(erro.message);
                sel.value = p.papel;
            }
        });
        return sel;
    }

    async function remover(p) {
        const ok = await Modal.confirmar(`Tem certeza de que deseja cancelar a inscrição de "${p.nomeCompleto}" do curso "${curso.nomeCompleto}"?`,
            { titulo: 'Cancelar inscrição', botao: 'Cancelar inscrição', perigo: true });
        if (!ok) return;
        try {
            await api.delete(`/matriculas/${p.matriculaId}`);
            Toast.sucesso('Inscrição cancelada.');
            await carregar();
        } catch (erro) {
            Toast.erro(erro.message);
        }
    }

    function desenhar() {
        limpar(tabelaArea);
        const visiveis = participantes.filter(passa);
        contagem.textContent = `${visiveis.length} ${visiveis.length === 1 ? 'participante encontrado' : 'participantes encontrados'}`;
        if (!visiveis.length) { Estado.vazio(tabelaArea, 'Nenhum participante encontrado.', 'fa-users'); return; }
        const cab = ['Nome / Sobrenome', ...(professor ? ['Endereço de email'] : []), 'Papéis', 'Grupos', 'Último acesso ao curso', ...(professor ? ['Status'] : [])];
        tabelaArea.append(el('table', { class: 'flexible table table-striped table-hover generaltable', id: 'participants' },
            el('thead', {}, el('tr', {}, ...cab.map((t, i) => el('th', { scope: 'col', class: `header c${i}` }, t)))),
            el('tbody', {}, ...visiveis.map((p) => el('tr', {},
                el('th', { scope: 'row', class: 'cell c0' }, el('span', { class: 'usuario-celula' },
                    el('img', { src: '/img/avatar.svg', alt: '' }), el('a', { href: `/user/profile.html?id=${p.usuarioId}` }, p.nomeCompleto))),
                professor ? el('td', {}, p.email) : null,
                el('td', {}, celulaPapel(p)),
                el('td', {}, 'Nenhum grupo'),
                el('td', {}, ultimoAcesso(p.ultimoAcessoAoCurso)),
                professor ? el('td', {}, el('span', { class: 'badge bg-success me-2' }, 'Ativo'),
                    el('button', { type: 'button', class: 'btn btn-link btn-sm text-danger p-0', title: `Cancelar inscrição de ${p.nomeCompleto}`, onclick: () => remover(p) },
                        icone('fa-solid fa-trash', 'Cancelar inscrição'))) : null)))));
    }

    async function carregar() {
        Estado.carregando(tabelaArea);
        try {
            participantes = await api.get(`/cursos/${curso.id}/participantes`);
            desenhar();
        } catch (erro) {
            Estado.erro(tabelaArea, erro.message, carregar);
        }
    }

    papelSel.addEventListener('change', () => { filtros.papel = papelSel.value; desenhar(); });
    let t;
    buscaInput.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { filtros.busca = buscaInput.value.trim().toLowerCase(); desenhar(); }, 300); });
    await carregar();
}
