import { Layout } from '../componentes/Layout.js';
import { Estado } from '../componentes/Estado.js';
import { api } from '../api/ApiClient.js';
import { Curso } from '../modelos/Curso.js';
import { parametro } from '../util/dom.js';
import { abasCurso, trilhaCurso } from './abasCurso.js';

/** Páginas internas do curso (Participantes, Notas): carrega o curso de ?id= e monta layout + abas. */
export async function montarPaginaCurso(aba, rotulo) {
    let curso;
    try {
        curso = new Curso(await api.get(`/cursos/${parametro('id')}`));
    } catch (erro) {
        const layout = await Layout.montar({ titulo: rotulo });
        Estado.erro(layout.regiao, erro.message);
        return null;
    }
    const layout = await Layout.montar({
        titulo: curso.nomeCompleto,
        tituloAba: `${curso.nomeBreve}: ${rotulo}`,
        trilha: trilhaCurso(curso, { texto: rotulo }),
        abas: abasCurso(curso.id, aba),
        podeEditar: (u) => u.ehAdmin() || curso.ehProfessor(),
        classeBody: `path-${aba} pagelayout-incourse course-${curso.id}`,
    });
    return { curso, layout, professor: curso.ehProfessor() };
}
