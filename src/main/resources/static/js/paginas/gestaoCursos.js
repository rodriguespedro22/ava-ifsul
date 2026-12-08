import { api } from '../api/ApiClient.js';
import { Curso } from '../modelos/Curso.js';
import { Estado } from '../componentes/Estado.js';
import { Modal } from '../componentes/Modal.js';
import { Toast } from '../componentes/Toast.js';
import { el, icone, limpar } from '../util/dom.js';
import { montarAdmin } from './adminBase.js';

const layout = await montarAdmin({ aba: 'cursos', titulo: 'Gerenciar cursos e categorias', trilha: [{ texto: 'Cursos' }, { texto: 'Gerenciar cursos e categorias' }] });
if (layout) {
    let cursos = [];
    let categoria = null;
    const colCategorias = el('div', { class: 'col-md-5 mb-3' });
    const colCursos = el('div', { class: 'col-md-7 mb-3' });
    layout.regiao.append(
        el('div', { class: 'tertiary-navigation' }, el('h2', {}, 'Gerenciar cursos e categorias'),
            el('a', { class: 'btn btn-primary', href: '/course/edit.html' }, 'Criar novo curso')),
        el('div', { class: 'row gestao-cursos' }, colCategorias, colCursos));

    async function excluir(c) {
        const ok = await Modal.confirmar('Você tem certeza que deseja excluir completamente este curso e todos os dados que ele contém?',
            { titulo: `Excluir ${c.nomeBreve}`, botao: 'Excluir', perigo: true });
        if (!ok) return;
        try {
            await api.delete(`/cursos/${c.id}`);
            Toast.sucesso(`${c.nomeBreve} foi completamente excluído.`);
            await carregar();
        } catch (erro) {
            Toast.erro(erro.message);
        }
    }

    function desenhar() {
        limpar(colCategorias);
        limpar(colCursos);
        const porCategoria = new Map();
        for (const c of cursos) porCategoria.set(c.categoria, (porCategoria.get(c.categoria) ?? 0) + 1);
        if (categoria && !porCategoria.has(categoria)) categoria = null;
        const itemCat = (valor, texto, n) => el('button', {
            type: 'button', class: `list-group-item list-group-item-action${valor === categoria ? ' active' : ''}`,
            'aria-current': valor === categoria ? 'true' : null, onclick: () => { categoria = valor; desenhar(); },
        }, icone('fa-regular fa-folder'), el('span', {}, texto), el('span', { class: 'contagem' }, String(n)));
        colCategorias.append(el('div', { class: 'course-category-listing' },
            el('div', { class: 'header' }, 'Categorias de curso'),
            el('div', { class: 'list-group list-group-flush' },
                itemCat(null, 'Todas as categorias', cursos.length),
                ...[...porCategoria].sort(([a], [b]) => a.localeCompare(b)).map(([cat, n]) => itemCat(cat, cat.split('/').pop().trim(), n)))));
        const visiveis = cursos.filter((c) => !categoria || c.categoria === categoria);
        const lista = el('div', { class: 'list-group list-group-flush' });
        colCursos.append(el('div', { class: 'course-category-listing' },
            el('div', { class: 'header' }, categoria ? categoria.split('/').pop().trim() : 'Todos os cursos'), lista));
        if (!visiveis.length) { lista.append(el('div', { class: 'list-group-item text-muted' }, 'Nenhum curso nesta categoria.')); return; }
        for (const c of visiveis) {
            lista.append(el('div', { class: 'list-group-item tabela-admin' },
                el('div', { class: 'nome-curso' }, el('a', { href: c.urlView() }, c.nomeCompleto),
                    el('small', {}, c.nomeBreve, c.visivel ? '' : ' · Oculto para estudantes')),
                el('span', { class: 'acoes' },
                    el('a', { href: c.urlView(), title: `Ver ${c.nomeBreve}` }, icone('fa-regular fa-eye', 'Ver')),
                    el('a', { href: `/user/index.html?id=${c.id}`, title: `Participantes de ${c.nomeBreve}` }, icone('fa-solid fa-user-plus', 'Participantes')),
                    el('a', { href: `/course/edit.html?id=${c.id}`, title: `Editar ${c.nomeBreve}` }, icone('fa-solid fa-gear', 'Editar')),
                    el('button', { type: 'button', class: 'excluir', title: `Excluir ${c.nomeBreve}`, onclick: () => excluir(c) }, icone('fa-solid fa-trash', 'Excluir')))));
        }
    }

    async function carregar() {
        Estado.carregando(colCursos);
        try {
            cursos = (await api.get('/cursos')).map((c) => new Curso(c)).sort((a, b) => a.nomeCompleto.localeCompare(b.nomeCompleto));
            desenhar();
        } catch (erro) {
            Estado.erro(colCursos, erro.message, carregar);
        }
    }
    await carregar();
}
