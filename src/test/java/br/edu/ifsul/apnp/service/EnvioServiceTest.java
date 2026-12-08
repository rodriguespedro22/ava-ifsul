package br.edu.ifsul.apnp.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import br.edu.ifsul.apnp.dto.atividade.AtividadeRequest;
import br.edu.ifsul.apnp.dto.curso.CursoRequest;
import br.edu.ifsul.apnp.dto.envio.AvaliacaoRequest;
import br.edu.ifsul.apnp.dto.envio.EnvioRequest;
import br.edu.ifsul.apnp.dto.envio.EnvioResponse;
import br.edu.ifsul.apnp.dto.envio.StatusEnvioResponse;
import br.edu.ifsul.apnp.dto.matricula.MatriculaRequest;
import br.edu.ifsul.apnp.dto.secao.SecaoRequest;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import br.edu.ifsul.apnp.entity.enums.PapelGlobal;
import br.edu.ifsul.apnp.exception.AcessoNegadoException;
import br.edu.ifsul.apnp.exception.DadosInvalidosException;
import br.edu.ifsul.apnp.exception.RegraDeNegocioException;
import br.edu.ifsul.apnp.support.DadosTeste;
import br.edu.ifsul.apnp.support.Sessao;
import java.math.BigDecimal;
import java.time.LocalDateTime;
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
class EnvioServiceTest {

    @Autowired CursoService cursos;
    @Autowired MatriculaService matriculas;
    @Autowired SecaoService secoes;
    @Autowired AtividadeService atividades;
    @Autowired EnvioService envios;
    @Autowired DadosTeste dados;

    Usuario prof;
    Usuario aluno;
    Usuario aluno2;
    Long secaoId;

    @BeforeEach
    void preparar() {
        Sessao.como(dados.usuario("admin", PapelGlobal.ADMIN));
        Long cursoId = cursos.criar(new CursoRequest("Curso", "C-" + UUID.randomUUID().toString().substring(0, 6),
                "Campus", null, null, null, true)).id();
        prof = dados.usuario("prof", PapelGlobal.USUARIO);
        aluno = dados.usuario("aluno", PapelGlobal.USUARIO);
        aluno2 = dados.usuario("aluna", PapelGlobal.USUARIO);
        matriculas.matricular(cursoId, new MatriculaRequest(prof.getId(), PapelCurso.PROFESSOR));
        matriculas.matricular(cursoId, new MatriculaRequest(aluno.getId(), PapelCurso.ALUNO));
        matriculas.matricular(cursoId, new MatriculaRequest(aluno2.getId(), PapelCurso.ALUNO));
        Sessao.como(prof);
        secaoId = secoes.criar(cursoId, new SecaoRequest("Semana 1", null, true)).id();
    }

    @AfterEach
    void sair() {
        Sessao.sair();
    }

    private Long tarefa(LocalDateTime vencimento, LocalDateTime dataLimite) {
        Sessao.como(prof);
        return atividades.criar(secaoId, AtividadeRequest.builder().tipo("TAREFA").titulo("Entrega").visivel(true)
                .abertura(LocalDateTime.now().minusDays(10)).vencimento(vencimento).dataLimite(dataLimite)
                .notaMaxima(new BigDecimal("10")).build()).id();
    }

    private EnvioResponse enviarTexto(Long tarefaId, String texto) {
        Sessao.como(aluno);
        return envios.salvarMeuEnvio(tarefaId, new EnvioRequest(texto, List.of(), true));
    }

    @Test
    void status_semEnvio_textosDoMoodle() {
        Long t = tarefa(LocalDateTime.now().plusDays(5).plusHours(3).plusMinutes(1), null);
        Sessao.como(aluno);
        StatusEnvioResponse s = envios.meuStatus(t);
        assertEquals("Nenhum envio foi feito ainda", s.statusEnvio());
        assertEquals("Não há notas", s.statusAvaliacao());
        assertEquals("5 dias 3 horas restante", s.tempoRestante());
        assertTrue(s.podeEditar());
        assertNull(s.envio());
    }

    @Test
    void enviar_aposDataLimite_409() {
        Long t = tarefa(LocalDateTime.now().minusDays(2), LocalDateTime.now().minusMinutes(1));
        RegraDeNegocioException e = assertThrows(RegraDeNegocioException.class, () -> enviarTexto(t, "oi"));
        assertEquals("O prazo de envio desta tarefa terminou", e.getMessage());
    }

    @Test
    void enviar_aposVencimento_marcaAtrasado() {
        Long t = tarefa(LocalDateTime.now().minusHours(2).minusMinutes(10), LocalDateTime.now().plusDays(1));
        EnvioResponse r = enviarTexto(t, "atrasado");
        assertTrue(r.atrasado());
        assertTrue(envios.meuStatus(t).tempoRestante().startsWith("A tarefa foi enviada 2 horas"),
                envios.meuStatus(t).tempoRestante());
    }

    @Test
    void enviar_vazio_400() {
        Long t = tarefa(LocalDateTime.now().plusDays(1), null);
        assertThrows(DadosInvalidosException.class, () -> enviarTexto(t, "  "));
    }

    @Test
    void enviar_statusEnviadoParaAvaliacao() {
        Long t = tarefa(LocalDateTime.now().plusDays(1), null);
        enviarTexto(t, "minha resposta");
        StatusEnvioResponse s = envios.meuStatus(t);
        assertEquals("Enviado para avaliação", s.statusEnvio());
        assertEquals("minha resposta", s.envio().texto());
    }

    @Test
    void editar_envioJaAvaliado_409() {
        Long t = tarefa(LocalDateTime.now().plusDays(1), null);
        EnvioResponse e = enviarTexto(t, "v1");
        Sessao.como(prof);
        envios.avaliar(e.id(), new AvaliacaoRequest(new BigDecimal("7"), "Bom"));
        RegraDeNegocioException ex = assertThrows(RegraDeNegocioException.class, () -> enviarTexto(t, "v2"));
        assertEquals("Envio já avaliado não pode ser alterado", ex.getMessage());
        Sessao.como(aluno);
        StatusEnvioResponse s = envios.meuStatus(t);
        assertEquals("Avaliado", s.statusAvaliacao());
        assertEquals("Bom", s.envio().feedback());
    }

    @Test
    void nota_acimaDaMaxima_400() {
        Long t = tarefa(LocalDateTime.now().plusDays(1), null);
        EnvioResponse e = enviarTexto(t, "v1");
        Sessao.como(prof);
        DadosInvalidosException ex = assertThrows(DadosInvalidosException.class,
                () -> envios.avaliar(e.id(), new AvaliacaoRequest(new BigDecimal("10.5"), null)));
        assertEquals("A nota deve estar entre 0 e 10,00", ex.getMessage());
    }

    @Test
    void aluno_avaliar_403() {
        Long t = tarefa(LocalDateTime.now().plusDays(1), null);
        EnvioResponse e = enviarTexto(t, "v1");
        assertThrows(AcessoNegadoException.class,
                () -> envios.avaliar(e.id(), new AvaliacaoRequest(BigDecimal.TEN, null)));
    }

    @Test
    void listaEnvios_incluiAlunosSemEnvio() {
        Long t = tarefa(LocalDateTime.now().plusDays(1), null);
        enviarTexto(t, "v1");
        Sessao.como(prof);
        List<EnvioResponse> lista = envios.listarDaTarefa(t);
        assertEquals(2, lista.size());
        assertTrue(lista.stream().anyMatch(x -> x.alunoId().equals(aluno2.getId()) && x.id() == null));
    }

    @Test
    void avaliarAlunoSemEnvio_criaRegistro() {
        Long t = tarefa(LocalDateTime.now().plusDays(1), null);
        Sessao.como(prof);
        EnvioResponse r = envios.avaliarAluno(t, aluno2.getId(), new AvaliacaoRequest(new BigDecimal("5"), "Não entregou tudo"));
        assertEquals(0, new BigDecimal("5").compareTo(r.nota()));
    }
}
