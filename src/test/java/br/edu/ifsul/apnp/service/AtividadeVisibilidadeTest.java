package br.edu.ifsul.apnp.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import br.edu.ifsul.apnp.dto.atividade.AtividadeRequest;
import br.edu.ifsul.apnp.dto.atividade.AtividadeResponse;
import br.edu.ifsul.apnp.dto.curso.CursoRequest;
import br.edu.ifsul.apnp.dto.curso.CursoResponse;
import br.edu.ifsul.apnp.dto.matricula.MatriculaRequest;
import br.edu.ifsul.apnp.dto.secao.SecaoRequest;
import br.edu.ifsul.apnp.dto.secao.SecaoResponse;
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
import br.edu.ifsul.apnp.entity.ArquivoArmazenado;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
@Import(DadosTeste.class)
class AtividadeVisibilidadeTest {

    @Autowired CursoService cursos;
    @Autowired MatriculaService matriculas;
    @Autowired SecaoService secoes;
    @Autowired AtividadeService atividades;
    @Autowired DadosTeste dados;
    @Autowired ArquivoService arquivos;

    Usuario prof;
    Usuario aluno;
    Long cursoId;
    Long secaoId;

    @BeforeEach
    void preparar() {
        Sessao.como(dados.usuario("admin", PapelGlobal.ADMIN));
        CursoResponse c = cursos.criar(new CursoRequest("Back-end II", "BE-" + UUID.randomUUID().toString().substring(0, 6),
                "Campus", null, null, null, true));
        cursoId = c.id();
        prof = dados.usuario("prof", PapelGlobal.USUARIO);
        aluno = dados.usuario("aluno", PapelGlobal.USUARIO);
        matriculas.matricular(cursoId, new MatriculaRequest(prof.getId(), PapelCurso.PROFESSOR));
        matriculas.matricular(cursoId, new MatriculaRequest(aluno.getId(), PapelCurso.ALUNO));
        Sessao.como(prof);
        secaoId = secoes.criar(cursoId, new SecaoRequest("Semana 1", null, true)).id();
    }

    @AfterEach
    void sair() {
        Sessao.sair();
    }

    static AtividadeRequest link(String titulo, boolean visivel, LocalDateTime de, LocalDateTime ate) {
        return AtividadeRequest.builder().tipo("LINK").titulo(titulo).visivel(visivel)
                .disponivelDe(de).disponivelAte(ate).url("https://exemplo.com/material").build();
    }

    private List<AtividadeResponse> doAluno() {
        Sessao.como(aluno);
        return conteudo().stream().flatMap(s -> s.atividades().stream()).toList();
    }

    private List<SecaoResponse> conteudo() {
        return atividades.conteudo(cursoId);
    }

    @Test
    void aluno_naoVeAtividadeOculta() {
        atividades.criar(secaoId, link("Oculta", false, null, null));
        assertTrue(doAluno().stream().noneMatch(a -> a.titulo().equals("Oculta")));
    }

    @Test
    void aluno_veRestricao_quandoAntesDaJanela() {
        atividades.criar(secaoId, link("Futura", true, LocalDateTime.now().plusMinutes(1), null));
        AtividadeResponse a = doAluno().stream().filter(x -> x.titulo().equals("Futura")).findFirst().orElseThrow();
        assertFalse(a.disponivel());
        assertTrue(a.restricao().texto().startsWith("Não disponível a menos que"), a.restricao().texto());
        assertTrue(a.detalhes().isEmpty());
    }

    @Test
    void aluno_veAtividade_quandoJanelaAberta() {
        atividades.criar(secaoId, link("Aberta", true, LocalDateTime.now().minusMinutes(1), null));
        AtividadeResponse a = doAluno().stream().filter(x -> x.titulo().equals("Aberta")).findFirst().orElseThrow();
        assertTrue(a.disponivel());
        assertEquals("https://exemplo.com/material", a.detalhes().get("url"));
    }

    @Test
    void aluno_naoVeSecaoOculta() {
        Long oculta = secoes.criar(cursoId, new SecaoRequest("Rascunho", null, false)).id();
        atividades.criar(oculta, link("Dentro", true, null, null));
        Sessao.como(aluno);
        assertTrue(conteudo().stream().noneMatch(s -> s.id().equals(oculta)));
    }

    @Test
    void professor_veTudo() {
        atividades.criar(secaoId, link("Oculta", false, null, null));
        atividades.criar(secaoId, link("Futura", true, LocalDateTime.now().plusDays(1), null));
        List<AtividadeResponse> todas = conteudo().stream().flatMap(s -> s.atividades().stream()).toList();
        assertEquals(2, todas.size());
        assertFalse(todas.get(1).detalhes().isEmpty(), "professor vê os detalhes mesmo fora da janela");
    }

    @Test
    void aluno_getAtividadeOcultaPorId_403() {
        Long id = atividades.criar(secaoId, link("Oculta", false, null, null)).id();
        Sessao.como(aluno);
        AcessoNegadoException e = assertThrows(AcessoNegadoException.class, () -> atividades.buscar(id));
        assertEquals("Esta atividade não está disponível", e.getMessage());
    }

    @Test
    void aluno_getAtividadeForaDaJanela_403() {
        Long id = atividades.criar(secaoId, link("Futura", true, LocalDateTime.now().plusMinutes(5), null)).id();
        Sessao.como(aluno);
        assertThrows(AcessoNegadoException.class, () -> atividades.buscar(id));
    }

    @Test
    void naoMatriculado_getAtividade_403() {
        Long id = atividades.criar(secaoId, link("Aberta", true, null, null)).id();
        Sessao.como(dados.usuario("intruso", PapelGlobal.USUARIO));
        assertThrows(AcessoNegadoException.class, () -> atividades.buscar(id));
    }

    @Test
    void aluno_criarAtividade_403() {
        Sessao.como(aluno);
        assertThrows(AcessoNegadoException.class, () -> atividades.criar(secaoId, link("X", true, null, null)));
    }

    @Test
    void link_semUrl_400() {
        AtividadeRequest r = AtividadeRequest.builder().tipo("LINK").titulo("Sem url").visivel(true).build();
        assertThrows(DadosInvalidosException.class, () -> atividades.criar(secaoId, r));
    }

    @Test
    void tarefa_vencimentoAntesDaAbertura_400() {
        LocalDateTime agora = LocalDateTime.now();
        AtividadeRequest r = AtividadeRequest.builder().tipo("TAREFA").titulo("Entrega").visivel(true)
                .abertura(agora).vencimento(agora.minusDays(1)).notaMaxima(BigDecimal.TEN).build();
        assertThrows(DadosInvalidosException.class, () -> atividades.criar(secaoId, r));
    }

    @Test
    void tarefa_detalhesTrazemDatasENota() {
        LocalDateTime venc = LocalDateTime.of(2026, 12, 20, 23, 59);
        AtividadeResponse a = atividades.criar(secaoId, AtividadeRequest.builder().tipo("TAREFA").titulo("Entrega")
                .visivel(true).vencimento(venc).notaMaxima(new BigDecimal("10")).build());
        assertEquals("TAREFA", a.tipo());
        assertEquals("assign", a.icone());
        assertEquals(venc, a.detalhes().get("vencimento"));
    }

    @Test
    void moverSecao_trocaOrdem() {
        Long s2 = secoes.criar(cursoId, new SecaoRequest("Semana 2", null, true)).id();
        secoes.mover(s2, "cima");
        List<SecaoResponse> lista = conteudo();
        assertEquals("Semana 2", lista.get(1).titulo());
        assertEquals("Semana 1", lista.get(2).titulo());
    }

    @Test
    void excluirSecaoGeral_409() {
        Long geral = conteudo().get(0).id();
        assertThrows(RegraDeNegocioException.class, () -> secoes.excluir(geral));
    }

    @Test
    void aluno_naoRecebeDescricao_deAtividadeForaDaJanela() {
        atividades.criar(secaoId, AtividadeRequest.builder().tipo("LINK").titulo("Prova 2").visivel(true)
                .descricaoHtml("<p>Questões da prova</p>").disponivelDe(LocalDateTime.now().plusDays(1))
                .url("https://exemplo.com").build());
        AtividadeResponse a = doAluno().stream().filter(x -> x.titulo().equals("Prova 2")).findFirst().orElseThrow();
        assertEquals(null, a.descricaoHtml());
    }

    @Test
    void aluno_naoBaixaArquivoDeRecursoOculto_403() {
        ArquivoArmazenado f = arquivos.salvarBytes("gabarito.pdf", "application/pdf", new byte[] {1, 2, 3}, prof);
        atividades.criar(secaoId, AtividadeRequest.builder().tipo("ARQUIVO").titulo("Gabarito").visivel(false)
                .arquivoId(f.getId()).build());
        Sessao.como(aluno);
        assertThrows(AcessoNegadoException.class, () -> arquivos.paraDownload(f.getId()));
    }

    @Test
    void aluno_baixaArquivoDeRecursoLiberado() {
        ArquivoArmazenado f = arquivos.salvarBytes("aula.pdf", "application/pdf", new byte[] {1, 2, 3}, prof);
        atividades.criar(secaoId, AtividadeRequest.builder().tipo("ARQUIVO").titulo("Aula").visivel(true)
                .arquivoId(f.getId()).build());
        Sessao.como(aluno);
        assertEquals(f.getId(), arquivos.paraDownload(f.getId()).getId());
    }
}
