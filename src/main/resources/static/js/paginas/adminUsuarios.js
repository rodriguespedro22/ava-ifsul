import { api } from '../api/ApiClient.js';
import { Estado } from '../componentes/Estado.js';
import { Modal } from '../componentes/Modal.js';
import { Toast } from '../componentes/Toast.js';
import { el, icone, limpar } from '../util/dom.js';
import { tempoRelativo } from '../util/datas.js';
import { montarAdmin } from './adminBase.js';

const layout = await montarAdmin({ aba: 'usuarios', titulo: 'Usuários', trilha: [{ texto: 'Usuários' }, { texto: 'Procurar lista de usuários' }] });
if (layout) {
    let usuarios = [];
    let busca = '';
    const buscaInput = el('input', { type: 'search', class: 'form-control', style: 'max-width: 24rem', placeholder: 'Pesquisar por nome, usuário ou email', 'aria-label': 'Pesquisar usuários' });
    const contagem = el('p', { class: 'mb-2' });
    const area = el('div', { class: 'table-responsive' });
    layout.regiao.append(
        el('div', { class: 'tertiary-navigation' }, el('h2', {}, 'Procurar lista de usuários'),
            el('a', { class: 'btn btn-primary', href: '/admin/user-edit.html' }, 'Adicionar um novo usuário')),
        el('div', { class: 'mb-3' }, buscaInput), contagem, area);

    const passa = (u) => !busca || `${u.nomeCompleto} ${u.username} ${u.email}`.toLowerCase().includes(busca);

    async function excluir(u) {
        const ok = await Modal.confirmar(`Você tem certeza que deseja excluir completamente o usuário "${u.nomeCompleto}", incluindo suas inscrições, atividades e outros dados?`,
            { titulo: 'Excluir usuário', botao: 'Excluir', perigo: true });
        if (!ok) return;
        try {
            await api.delete(`/usuarios/${u.id}`);
            Toast.sucesso(`Usuário "${u.nomeCompleto}" excluído.`);
            await carregar();
        } catch (erro) {
            Toast.erro(erro.message);
        }
    }

    function desenhar() {
        limpar(area);
        const visiveis = usuarios.filter(passa);
        contagem.textContent = `${visiveis.length} ${visiveis.length === 1 ? 'usuário' : 'usuários'}`;
        if (!visiveis.length) { Estado.vazio(area, 'Nenhum usuário encontrado.', 'fa-users'); return; }
        area.append(el('table', { class: 'generaltable table table-striped table-hover tabela-admin', id: 'users' },
            el('thead', {}, el('tr', {}, ...['Nome', 'Endereço de email', 'Cidade/Município', 'Último acesso', 'Ações'].map((t) => el('th', { scope: 'col' }, t)))),
            el('tbody', {}, ...visiveis.map((u) => el('tr', { class: u.ativo ? '' : 'dimmed_text' },
                el('td', {}, el('span', { class: 'usuario-celula' }, el('img', { src: '/img/avatar.svg', alt: '' }),
                    el('span', {}, el('a', { href: `/user/profile.html?id=${u.id}` }, u.nomeCompleto),
                        u.papelGlobal === 'ADMIN' ? el('span', { class: 'badge bg-primary ms-2' }, 'Administrador') : null,
                        u.ativo ? null : el('span', { class: 'badge bg-danger ms-2' }, 'Suspenso')))),
                el('td', {}, u.email),
                el('td', {}, u.cidade ?? ''),
                el('td', {}, u.ultimoAcesso ? tempoRelativo(Date.now() - new Date(u.ultimoAcesso).getTime()) : 'Nunca'),
                el('td', { class: 'acoes' },
                    el('a', { href: `/admin/user-edit.html?id=${u.id}`, title: `Editar ${u.nomeCompleto}` }, icone('fa-solid fa-gear', 'Editar')),
                    u.id === layout.usuario.id ? null
                        : el('button', { type: 'button', class: 'excluir', title: `Excluir ${u.nomeCompleto}`, onclick: () => excluir(u) }, icone('fa-solid fa-trash', 'Excluir'))))))));
    }

    async function carregar() {
        Estado.carregando(area);
        try {
            usuarios = await api.get('/usuarios');
            desenhar();
        } catch (erro) {
            Estado.erro(area, erro.message, carregar);
        }
    }

    let t;
    buscaInput.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { busca = buscaInput.value.trim().toLowerCase(); desenhar(); }, 300); });
    await carregar();
}
