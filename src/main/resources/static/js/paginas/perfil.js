import { Layout } from '../componentes/Layout.js';
import { Modal } from '../componentes/Modal.js';
import { Toast } from '../componentes/Toast.js';
import { Estado } from '../componentes/Estado.js';
import { api, ErroApi } from '../api/ApiClient.js';
import { Usuario } from '../modelos/Usuario.js';
import { Curso } from '../modelos/Curso.js';
import { el, icone, limpar, parametro } from '../util/dom.js';
import { formatarDataMoodle } from '../util/datas.js';

// Requisito 5: perfil do usuário (user/profile.html?id=) e edição do próprio perfil.
const avatar = el('img', { src: '/img/avatar.svg', class: 'userpicture defaultuserpic', width: '100', height: '100', alt: '' });
const layout = await Layout.montar({ titulo: 'Perfil', ativo: null, imagem: avatar, classeBody: 'path-user pagelayout-mypublic' });
const idPerfil = parametro('id') ?? String(layout.usuario.id);
const proprio = idPerfil === String(layout.usuario.id);

function categoria(titulo, ...itens) {
    return el('section', { class: 'node_category card d-inline-block w-100 mb-3' },
        el('div', { class: 'card-body' }, el('h3', { class: 'lead' }, titulo), el('ul', {}, ...itens.filter(Boolean))));
}
const item = (rotulo, valor) => el('li', { class: 'contentnode' }, el('dl', {}, el('dt', {}, rotulo), el('dd', {}, valor)));

async function editar(usuario) {
    const dados = await Modal.formulario({
        titulo: 'Editar perfil',
        campos: [
            { nome: 'nome', rotulo: 'Nome', valor: usuario.nome, obrigatorio: true },
            { nome: 'sobrenome', rotulo: 'Sobrenome', valor: usuario.sobrenome, obrigatorio: true },
            { nome: 'email', rotulo: 'Endereço de email', tipo: 'email', valor: usuario.email, obrigatorio: true },
            { nome: 'cidade', rotulo: 'Cidade/Município', valor: usuario.cidade },
            { nome: 'senha', rotulo: 'Nova senha', tipo: 'password', ajuda: 'Deixe em branco para manter a senha atual. Mínimo de 6 caracteres.' },
        ],
        validar: (d) => (d.senha && d.senha.length < 6 ? 'A senha deve ter pelo menos 6 caracteres' : null),
        botao: 'Atualizar perfil',
    });
    if (!dados) return;
    try {
        await api.put(`/usuarios/${usuario.id}`, { ...dados, username: usuario.username, senha: dados.senha || null });
        Toast.sucesso('Perfil atualizado');
        carregar();
    } catch (erro) {
        const campos = erro instanceof ErroApi && erro.campos ? ` (${Object.values(erro.campos).join('; ')})` : '';
        Toast.erro(erro.message + campos);
    }
}

async function carregar() {
    Estado.carregando(layout.regiao);
    try {
        const usuario = new Usuario(await api.get(`/usuarios/${idPerfil}`));
        const cursos = proprio ? (await api.get('/cursos')).map((c) => new Curso(c)) : [];
        layout.definirTitulo(usuario.nomeCompleto(), `${usuario.nomeCompleto()}: Perfil público`);
        limpar(layout.acoesCabecalho);
        if (!proprio) layout.acoesCabecalho.append(el('a', { href: '#', class: 'btn btn-secondary', onclick: (e) => e.preventDefault() }, icone('fa-message'), 'Enviar mensagem'));
        const editarLink = proprio || layout.usuario.ehAdmin()
            ? el('li', { class: 'contentnode' }, el('a', { href: '#', onclick: (e) => { e.preventDefault(); proprio ? editar(usuario) : location.assign(`/admin/user-edit.html?id=${usuario.id}`); } }, 'Editar perfil'))
            : null;
        limpar(layout.regiao).append(el('div', { class: 'userprofile' }, el('div', { class: 'profile_tree' },
            categoria('Detalhes do usuário',
                editarLink,
                item('Endereço de email', el('a', { href: `mailto:${usuario.email}` }, usuario.email)),
                usuario.cidade ? item('Cidade/Município', usuario.cidade) : null),
            categoria('Privacidade e políticas', el('li', { class: 'contentnode' }, el('a', { href: '#' }, 'Resumo de retenção de dados'))),
            cursos.length ? categoria('Detalhes do curso', item('Perfis de curso',
                el('ul', { class: 'list-unstyled' }, ...cursos.map((c) => el('li', {}, el('a', { href: c.urlView() }, c.nomeCompleto)))))) : null,
            categoria('Diversos',
                el('li', { class: 'contentnode' }, el('a', { href: '/my/index.html' }, 'Painel')),
                proprio ? el('li', { class: 'contentnode' }, el('a', { href: '/grade/overview.html' }, 'Visão geral das notas')) : null),
            categoria('Atividade de login',
                item('Último acesso ao site', usuario.ultimoAcesso ? formatarDataMoodle(usuario.ultimoAcesso) : 'Nunca')))));
        if (proprio && parametro('editar') === '1') editar(usuario);
    } catch (erro) {
        Estado.erro(layout.regiao, erro.message, carregar);
    }
}
carregar();
