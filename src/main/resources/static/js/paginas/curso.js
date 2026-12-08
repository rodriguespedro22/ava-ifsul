import { Layout } from '../componentes/Layout.js';
import { ConteudoCurso } from '../componentes/ConteudoCurso.js';
import { IndiceCurso } from '../componentes/IndiceCurso.js';
import { EditorSecao } from '../componentes/EditorSecao.js';
import { Estado } from '../componentes/Estado.js';
import { api } from '../api/ApiClient.js';
import { Curso } from '../modelos/Curso.js';
import { parametro } from '../util/dom.js';
import { abasCurso, trilhaCurso } from './abasCurso.js';

// Requisito 5: página do curso (course/view.html?id=).
const id = parametro('id');
const curso = new Curso(await api.get(`/cursos/${id}`).catch((e) => ({ erro: e })));

if (curso.erro) {
    const layout = await Layout.montar({ titulo: 'Curso', ativo: 'mycourses' });
    Estado.erro(layout.regiao, curso.erro.message);
} else {
    const layout = await Layout.montar({
        titulo: curso.nomeCompleto,
        tituloAba: `Curso: ${curso.nomeCompleto}`,
        trilha: trilhaCurso(curso),
        abas: abasCurso(curso.id, 'curso'),
        ativo: null,
        gavetaIndice: 'Abrir índice do curso',
        podeEditar: (u) => u.ehAdmin() || curso.ehProfessor(),
        classeBody: `format-topics path-course path-course-view pagelayout-course course-${curso.id}`,
    });
    const conteudo = new ConteudoCurso(layout.regiao, { curso });
    const indice = new IndiceCurso(layout.indice, { aoNavegar: () => { if (window.innerWidth < 992) layout.gavetaIndice.fechar(); } });

    async function carregar() {
        Estado.carregando(layout.regiao);
        try {
            const secoes = await api.get(`/cursos/${curso.id}/conteudo`);
            conteudo.render(secoes);
            indice.render(secoes);
            if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
        } catch (erro) {
            Estado.erro(layout.regiao, erro.message, carregar);
        }
    }
    // Modo de edição (Task 16): só para quem pode editar; os controles aparecem com o toggle do cabeçalho.
    if (layout.usuario.ehAdmin() || curso.ehProfessor()) new EditorSecao({ curso, conteudo, recarregar: carregar });
    await carregar();
    // Exposto para o modo de edição (Task 16) recarregar o conteúdo.
    window.apnpCurso = { curso, layout, conteudo, indice, carregar };
}
