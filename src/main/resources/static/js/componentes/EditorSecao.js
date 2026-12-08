import { api } from '../api/ApiClient.js';
import { ESTADO } from '../estado.js';
import { Dropdown } from './Dropdown.js';
import { Modal } from './Modal.js';
import { Toast } from './Toast.js';
import { EditorAtividade } from './EditorAtividade.js';
import { Atividade } from '../modelos/Atividade.js';
import { el, icone } from '../util/dom.js';

/** Menu "⋮" do Moodle 5: itens [{ texto, icone, acao, perigo }] (null = omitido). */
function menuKebab(rotulo, itens) {
    const botao = el('button', { type: 'button', class: 'btn btn-icon icon-no-margin text-reset menu-edicao', 'aria-label': rotulo, title: rotulo },
        icone('fa-solid fa-ellipsis-vertical'));
    const menu = el('ul', { class: 'dropdown-menu dropdown-menu-end', role: 'menu' });
    const dd = new Dropdown(botao, menu);
    for (const i of itens.filter(Boolean)) {
        menu.append(el('li', {}, el('a', {
            href: '#', role: 'menuitem', class: `dropdown-item${i.perigo ? ' text-danger' : ''}`,
            onclick: async (e) => { e.preventDefault(); dd.fechar(); try { await i.acao(); } catch (x) { Toast.erro(x.message); } },
        }, icone(`fa-solid ${i.icone} me-2`), i.texto)));
    }
    return el('div', { class: 'dropdown ms-auto acoes-edicao' }, botao, menu);
}

/**
 * Liga o modo de edição na página do curso, pelos "ganchos" do ConteudoCurso.
 * recarregar(): busca o conteúdo de novo e redesenha.
 */
export class EditorSecao {
    constructor({ curso, conteudo, recarregar }) {
        this.curso = curso;
        this.conteudo = conteudo;
        this.recarregar = recarregar;
        conteudo.ganchos = {
            acoesSecao: (s, n) => (ESTADO.modoEdicao ? this.#menuSecao(s, n) : null),
            rodapeSecao: (s) => (ESTADO.modoEdicao ? this.#adicionarAtividade(s) : null),
            acoesAtividade: (dto) => (ESTADO.modoEdicao ? this.#menuAtividade(dto) : null),
            depoisDeRenderizar: (raiz) => { if (ESTADO.modoEdicao) raiz.append(this.#adicionarSecao()); },
        };
        document.addEventListener('apnp:modo-edicao', () => { if (conteudo.secoes) conteudo.render(conteudo.secoes); });
    }

    #menuSecao(s, n) {
        const total = this.conteudo.secoes.length;
        return menuKebab(`Editar seção ${s.titulo}`, [
            { texto: 'Editar', icone: 'fa-pen', acao: () => this.#editarSecao(s) },
            n > 0 ? { texto: s.visivel ? 'Ocultar' : 'Mostrar', icone: s.visivel ? 'fa-eye-slash' : 'fa-eye',
                acao: () => this.#salvarSecao(s, { visivel: !s.visivel }) } : null,
            n > 1 ? { texto: 'Mover para cima', icone: 'fa-arrow-up', acao: () => this.#moverSecao(s, 'cima') } : null,
            n > 0 && n < total - 1 ? { texto: 'Mover para baixo', icone: 'fa-arrow-down', acao: () => this.#moverSecao(s, 'baixo') } : null,
            n > 0 ? { texto: 'Excluir', icone: 'fa-trash', perigo: true, acao: () => this.#excluirSecao(s) } : null,
        ]);
    }

    async #salvarSecao(s, mudancas) {
        await api.put(`/secoes/${s.id}`, { titulo: s.titulo, resumoHtml: s.resumoHtml, visivel: s.visivel, ...mudancas });
        await this.recarregar();
    }

    async #editarSecao(s) {
        const d = await Modal.formulario({
            titulo: `Editar ${s.titulo}`, tamanho: 'modal-lg',
            campos: [
                { nome: 'titulo', rotulo: 'Nome da seção', valor: s.titulo, obrigatorio: true },
                { nome: 'resumoHtml', rotulo: 'Descrição', tipo: 'textarea', valor: s.resumoHtml ?? '', linhas: 5 },
            ],
            aoEnviar: (dados) => api.put(`/secoes/${s.id}`, { ...dados, visivel: s.visivel }),
        });
        if (d) { Toast.sucesso('Seção atualizada.'); await this.recarregar(); }
    }

    async #moverSecao(s, direcao) {
        await api.put(`/secoes/${s.id}/mover?direcao=${direcao}`);
        await this.recarregar();
    }

    async #excluirSecao(s) {
        const ok = await Modal.confirmar(`Excluir a seção "${s.titulo}" e todas as atividades dela?`, { titulo: 'Excluir', botao: 'Excluir', perigo: true });
        if (!ok) return;
        await api.delete(`/secoes/${s.id}`);
        Toast.sucesso('Seção excluída.');
        await this.recarregar();
    }

    #adicionarAtividade(s) {
        return el('div', { class: 'divider-adicionar' },
            el('button', { type: 'button', class: 'btn btn-link add-content', onclick: async () => {
                const tipo = await EditorAtividade.escolherTipo(el, icone);
                if (tipo && await EditorAtividade.abrir(tipo, s.id)) await this.recarregar();
            } }, icone('fa-solid fa-plus me-1'), 'Adicionar uma atividade ou recurso'));
    }

    #adicionarSecao() {
        return el('div', { class: 'adicionar-secao text-center' },
            el('button', { type: 'button', class: 'btn btn-link add-section', onclick: async () => {
                await api.post(`/cursos/${this.curso.id}/secoes`, { titulo: `Tópico ${this.conteudo.secoes.length}`, visivel: true })
                    .then(() => this.recarregar()).catch((x) => Toast.erro(x.message));
            } }, icone('fa-solid fa-plus me-1'), 'Adicionar seção'));
    }

    #menuAtividade(dto) {
        const a = Atividade.de(dto);
        const secao = this.conteudo.secoes.find((s) => s.id === a.secaoId);
        const pos = secao.atividades.findIndex((x) => x.id === a.id);
        return menuKebab(`Editar ${a.titulo}`, [
            { texto: 'Editar configurações', icone: 'fa-gear', acao: async () => {
                const completa = await api.get(`/atividades/${a.id}`);
                if (await EditorAtividade.abrir(a.tipo, a.secaoId, completa)) await this.recarregar();
            } },
            pos > 0 ? { texto: 'Mover para cima', icone: 'fa-arrow-up', acao: () => this.#moverAtividade(a, a.secaoId, pos - 1) } : null,
            pos < secao.atividades.length - 1 ? { texto: 'Mover para baixo', icone: 'fa-arrow-down', acao: () => this.#moverAtividade(a, a.secaoId, pos + 1) } : null,
            { texto: 'Mover para…', icone: 'fa-arrows-up-down-left-right', acao: () => this.#moverPara(a) },
            { texto: a.visivel ? 'Ocultar' : 'Mostrar', icone: a.visivel ? 'fa-eye-slash' : 'fa-eye', acao: async () => {
                await api.put(`/atividades/${a.id}/visibilidade?visivel=${!a.visivel}`);
                await this.recarregar();
            } },
            { texto: 'Excluir', icone: 'fa-trash', perigo: true, acao: async () => {
                const ok = await Modal.confirmar(`Excluir "${a.titulo}"?`, { titulo: 'Excluir atividade', botao: 'Excluir', perigo: true });
                if (!ok) return;
                await api.delete(`/atividades/${a.id}`);
                Toast.sucesso('Atividade excluída.');
                await this.recarregar();
            } },
        ]);
    }

    async #moverAtividade(a, secaoId, ordem) {
        await api.put(`/atividades/${a.id}/mover?secaoId=${secaoId}&ordem=${ordem}`);
        await this.recarregar();
    }

    async #moverPara(a) {
        const d = await Modal.formulario({
            titulo: `Mover "${a.titulo}"`, botao: 'Mover',
            campos: [{ nome: 'secaoId', rotulo: 'Para a seção', tipo: 'select', valor: a.secaoId,
                opcoes: this.conteudo.secoes.map((s) => ({ valor: s.id, texto: s.titulo })) }],
        });
        if (d) await this.#moverAtividade(a, d.secaoId, 9999);
    }
}
