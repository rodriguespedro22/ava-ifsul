import { api } from '../api/ApiClient.js';
import { Estado } from '../componentes/Estado.js';
import { Toast } from '../componentes/Toast.js';
import { FormularioMoodle } from '../componentes/FormularioMoodle.js';
import { el, parametro } from '../util/dom.js';
import { montarAdmin } from './adminBase.js';

const id = parametro('id');
const titulo = id ? 'Editar configurações do curso' : 'Adicionar um novo curso';
const layout = await montarAdmin({ aba: 'cursos', titulo, trilha: [{ texto: 'Cursos', href: '/course/management.html' }, { texto: titulo }] });
if (layout) {
    try {
        const [c, todos] = await Promise.all([id ? api.get(`/cursos/${id}`) : Promise.resolve({}), api.get('/cursos')]);
        const categorias = [...new Set(todos.map((x) => x.categoria))].sort();
        const form = new FormularioMoodle([
            { nome: 'nomeCompleto', rotulo: 'Nome completo do curso', valor: c.nomeCompleto, obrigatorio: true },
            { nome: 'nomeBreve', rotulo: 'Nome breve do curso', valor: c.nomeBreve, obrigatorio: true },
            { nome: 'categoria', rotulo: 'Categoria do curso', valor: c.categoria ?? categorias[0], obrigatorio: true, sugestoes: categorias,
                ajuda: 'Separe os níveis com "/", ex.: Campus Charqueadas/Ensino Superior/Tecnólogo em Sistemas para Internet.' },
            { nome: 'visivel', rotulo: 'Visibilidade do curso', tipo: 'select', valor: String(c.visivel ?? true),
                opcoes: [{ valor: 'true', texto: 'Mostrar' }, { valor: 'false', texto: 'Ocultar' }] },
            { nome: 'dataInicio', rotulo: 'Data de início do curso', tipo: 'date', valor: c.dataInicio },
            { nome: 'dataFim', rotulo: 'Data de término do curso', tipo: 'date', valor: c.dataFim },
            { nome: 'resumo', rotulo: 'Sumário do curso', tipo: 'textarea', valor: c.resumo },
        ], {
            botao: 'Salvar e mostrar',
            cancelarHref: '/course/management.html',
            aoEnviar: async (d) => {
                const corpo = { ...d, visivel: d.visivel === 'true' };
                const salvo = id ? await api.put(`/cursos/${id}`, corpo) : await api.post('/cursos', corpo);
                Toast.sucesso(id ? 'Curso atualizado.' : 'Curso criado.');
                location.href = `/course/view.html?id=${salvo.id}`;
            },
        });
        layout.regiao.append(el('div', { class: 'tertiary-navigation' }, el('h2', {}, titulo)), el('div', { class: 'painel-form-curso' }, form.elemento));
    } catch (erro) {
        Estado.erro(layout.regiao, erro.message);
    }
}
