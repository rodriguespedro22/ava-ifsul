package br.edu.ifsul.apnp.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import br.edu.ifsul.apnp.dto.curso.CursoRequest;
import br.edu.ifsul.apnp.dto.curso.CursoResponse;
import br.edu.ifsul.apnp.dto.matricula.MatriculaRequest;
import br.edu.ifsul.apnp.dto.matricula.MatriculaResponse;
import br.edu.ifsul.apnp.entity.Secao;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import br.edu.ifsul.apnp.entity.enums.PapelGlobal;
import br.edu.ifsul.apnp.exception.AcessoNegadoException;
import br.edu.ifsul.apnp.exception.DadosInvalidosException;
import br.edu.ifsul.apnp.exception.RegraDeNegocioException;
import br.edu.ifsul.apnp.repository.CursoRepository;
import br.edu.ifsul.apnp.repository.MatriculaRepository;
import br.edu.ifsul.apnp.repository.SecaoRepository;
import br.edu.ifsul.apnp.support.DadosTeste;
import br.edu.ifsul.apnp.support.Sessao;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
@Import(DadosTeste.class)
class CursoMatriculaServiceTest {

    @Autowired CursoService cursos;
    @Autowired MatriculaService matriculas;
    @Autowired DadosTeste dados;
    @Autowired CursoRepository cursoRepo;
    @Autowired SecaoRepository secaoRepo;
    @Autowired MatriculaRepository matriculaRepo;

    Usuario admin;

    @BeforeEach
    void entrarComoAdmin() {
        admin = dados.usuario("admin", PapelGlobal.ADMIN);
        Sessao.como(admin);
    }

    @AfterEach
    void sair() {
        Sessao.sair();
    }

    static CursoRequest req(String breve, LocalDate inicio, LocalDate fim) {
        return new CursoRequest("Curso " + breve, breve,
                "Campus Charqueadas / Ensino Superior / Tecnólogo em Sistemas para Internet", "Resumo", inicio, fim, true);
    }

    private CursoResponse novo(LocalDate inicio, LocalDate fim) {
        return cursos.criar(req("C-" + UUID.randomUUID().toString().substring(0, 6), inicio, fim));
    }

    @Test
    void criar_quebraCategoriaEmTrilha() {
        CursoResponse c = novo(null, null);
        assertEquals(List.of("Campus Charqueadas", "Ensino Superior", "Tecnólogo em Sistemas para Internet"), c.trilha());
    }

    @Test
    void criar_dataFimAntesDoInicio_400() {
        assertThrows(DadosInvalidosException.class,
                () -> cursos.criar(req("X1", LocalDate.of(2026, 12, 10), LocalDate.of(2026, 12, 1))));
    }

    @Test
    void criar_nomeBreveDuplicado_409() {
        cursos.criar(req("DUP", null, null));
        assertThrows(RegraDeNegocioException.class, () -> cursos.criar(req("DUP", null, null)));
    }

    @Test
    void matricular_duplicado_409() {
        CursoResponse c = novo(null, null);
        Usuario aluno = dados.usuario("aluno", PapelGlobal.USUARIO);
        matriculas.matricular(c.id(), new MatriculaRequest(aluno.getId(), PapelCurso.ALUNO));
        RegraDeNegocioException e = assertThrows(RegraDeNegocioException.class,
                () -> matriculas.matricular(c.id(), new MatriculaRequest(aluno.getId(), PapelCurso.ALUNO)));
        assertEquals("Usuário já está inscrito neste curso", e.getMessage());
    }

    @Test
    void listarCursos_alunoVeSoOsSeus() {
        CursoResponse meu = novo(null, null);
        novo(null, null);
        Usuario aluno = dados.usuario("aluno", PapelGlobal.USUARIO);
        matriculas.matricular(meu.id(), new MatriculaRequest(aluno.getId(), PapelCurso.ALUNO));

        Sessao.como(aluno);
        List<CursoResponse> lista = cursos.listar(null, null);
        assertEquals(1, lista.size());
        assertEquals(meu.id(), lista.get(0).id());
        assertEquals(PapelCurso.ALUNO, lista.get(0).meuPapel());
    }

    @Test
    void situacao_filtraPorDatas() {
        LocalDate hoje = LocalDate.now();
        CursoResponse andamento = novo(hoje.minusDays(10), hoje.plusDays(10));
        CursoResponse futuro = novo(hoje.plusDays(5), hoje.plusDays(50));
        CursoResponse passado = novo(hoje.minusDays(50), hoje.minusDays(5));
        assertTrue(cursos.listar("andamento", null).stream().anyMatch(c -> c.id().equals(andamento.id())));
        assertTrue(cursos.listar("andamento", null).stream().noneMatch(c -> c.id().equals(futuro.id())));
        assertTrue(cursos.listar("futuros", null).stream().anyMatch(c -> c.id().equals(futuro.id())));
        assertTrue(cursos.listar("passados", null).stream().anyMatch(c -> c.id().equals(passado.id())));
    }

    @Test
    void aluno_cursoOculto_403() {
        CursoResponse c = cursos.criar(new CursoRequest("Oculto", "OCU", "Campus", null, null, null, false));
        Usuario aluno = dados.usuario("aluno", PapelGlobal.USUARIO);
        matriculas.matricular(c.id(), new MatriculaRequest(aluno.getId(), PapelCurso.ALUNO));
        Sessao.como(aluno);
        assertThrows(AcessoNegadoException.class, () -> cursos.buscar(c.id()));
    }

    @Test
    void naoMatriculado_buscar_403() {
        CursoResponse c = novo(null, null);
        Sessao.como(dados.usuario("intruso", PapelGlobal.USUARIO));
        assertThrows(AcessoNegadoException.class, () -> cursos.buscar(c.id()));
    }

    @Test
    void excluirCurso_removeSecoesEMatriculas() {
        CursoResponse c = novo(null, null);
        Secao s = new Secao();
        var curso = cursoRepo.findById(c.id()).orElseThrow();
        s.setCurso(curso);
        s.setTitulo("Semana 1");
        curso.getSecoes().add(s);
        secaoRepo.save(s);
        Usuario aluno = dados.usuario("aluno", PapelGlobal.USUARIO);
        matriculas.matricular(c.id(), new MatriculaRequest(aluno.getId(), PapelCurso.ALUNO));

        cursos.excluir(c.id());
        assertTrue(cursoRepo.findById(c.id()).isEmpty());
        assertTrue(secaoRepo.findByCursoIdOrderByOrdem(c.id()).isEmpty());
        assertTrue(matriculaRepo.findByCursoId(c.id()).isEmpty());
    }

    @Test
    void removerUltimoProfessor_409() {
        CursoResponse c = novo(null, null);
        Usuario prof = dados.usuario("prof", PapelGlobal.USUARIO);
        MatriculaResponse m = matriculas.matricular(c.id(), new MatriculaRequest(prof.getId(), PapelCurso.PROFESSOR));
        assertThrows(RegraDeNegocioException.class, () -> matriculas.remover(m.id()));
    }

    @Test
    void aluno_naoMatricula_403() {
        CursoResponse c = novo(null, null);
        Usuario aluno = dados.usuario("aluno", PapelGlobal.USUARIO);
        matriculas.matricular(c.id(), new MatriculaRequest(aluno.getId(), PapelCurso.ALUNO));
        Usuario outro = dados.usuario("outro", PapelGlobal.USUARIO);
        Sessao.como(aluno);
        assertThrows(AcessoNegadoException.class,
                () -> matriculas.matricular(c.id(), new MatriculaRequest(outro.getId(), PapelCurso.ALUNO)));
    }

    @Test
    void participantes_filtraPorPapelEBusca() {
        CursoResponse c = novo(null, null);
        Usuario prof = dados.usuario("prof", PapelGlobal.USUARIO);
        Usuario aluno = dados.usuario("zeca", PapelGlobal.USUARIO);
        matriculas.matricular(c.id(), new MatriculaRequest(prof.getId(), PapelCurso.PROFESSOR));
        matriculas.matricular(c.id(), new MatriculaRequest(aluno.getId(), PapelCurso.ALUNO));
        assertEquals(2, matriculas.participantes(c.id(), null, null).size());
        assertEquals(1, matriculas.participantes(c.id(), PapelCurso.ALUNO, null).size());
        assertEquals(1, matriculas.participantes(c.id(), null, "zeca").size());
    }
}
