package br.edu.ifsul.apnp.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import br.edu.ifsul.apnp.dto.atividade.AtividadeRequest;
import br.edu.ifsul.apnp.dto.forum.DiscussaoDetalhe;
import br.edu.ifsul.apnp.dto.forum.DiscussaoRequest;
import br.edu.ifsul.apnp.dto.forum.DiscussaoResumo;
import br.edu.ifsul.apnp.dto.forum.RespostaForumRequest;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.TipoForum;
import br.edu.ifsul.apnp.exception.AcessoNegadoException;
import br.edu.ifsul.apnp.exception.DadosInvalidosException;
import br.edu.ifsul.apnp.support.CenarioCurso;
import br.edu.ifsul.apnp.support.DadosTeste;
import br.edu.ifsul.apnp.support.Sessao;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
@Import({DadosTeste.class, CenarioCurso.class})
class ForumServiceTest {

    @Autowired CenarioCurso cenario;
    @Autowired AtividadeService atividades;
    @Autowired ForumService service;

    Usuario aluno;

    @BeforeEach
    void preparar() {
        cenario.montar();
        aluno = cenario.aluno("aluno");
    }

    @AfterEach
    void sair() {
        Sessao.sair();
    }

    private Long forum(TipoForum tipo) {
        Sessao.como(cenario.prof);
        return atividades.criar(cenario.secaoId, AtividadeRequest.builder().tipo("FORUM").titulo("Avisos").visivel(true)
                .tipoForum(tipo).build()).id();
    }

    @Test
    void aluno_criarAviso_403() {
        Long f = forum(TipoForum.AVISOS);
        Sessao.como(aluno);
        assertThrows(AcessoNegadoException.class, () -> service.criarDiscussao(f, new DiscussaoRequest("Oi", "Mensagem")));
    }

    @Test
    void aluno_criaDiscussao_emForumGeral() {
        Long f = forum(TipoForum.GERAL);
        Sessao.como(aluno);
        DiscussaoDetalhe d = service.criarDiscussao(f, new DiscussaoRequest("Dúvida", "Como entrego?"));
        assertEquals("Dúvida", d.assunto());
    }

    @Test
    void aluno_responder_200() {
        Long f = forum(TipoForum.AVISOS);
        DiscussaoDetalhe d = service.criarDiscussao(f, new DiscussaoRequest("Prova", "A prova é sexta."));
        Sessao.como(aluno);
        DiscussaoDetalhe depois = service.responder(d.id(), new RespostaForumRequest("Obrigado!"));
        assertEquals(2, depois.posts().size());
        List<DiscussaoResumo> lista = service.listar(f);
        assertEquals(1, lista.getFirst().respostas());
    }

    @Test
    void assunto_vazio_400() {
        Long f = forum(TipoForum.AVISOS);
        DadosInvalidosException e = assertThrows(DadosInvalidosException.class,
                () -> service.criarDiscussao(f, new DiscussaoRequest("  ", "Texto")));
        assertTrue(e.getCampos().containsKey("assunto"));
    }

    @Test
    void mensagem_eEscapada_semHtmlAtivo() {
        Long f = forum(TipoForum.GERAL);
        Sessao.como(aluno);
        DiscussaoDetalhe d = service.criarDiscussao(f, new DiscussaoRequest("X", "<script>alert(1)</script>\nlinha"));
        String html = d.posts().getFirst().mensagemHtml();
        assertFalse(html.contains("<script>"));
        assertTrue(html.contains("<br>"));
    }

    @Test
    void aluno_naoExcluiDiscussaoDoProfessor() {
        Long f = forum(TipoForum.AVISOS);
        DiscussaoDetalhe d = service.criarDiscussao(f, new DiscussaoRequest("Prova", "Sexta."));
        Sessao.como(aluno);
        assertThrows(AcessoNegadoException.class, () -> service.excluir(d.id()));
    }

    @Test
    void aluno_naoLeForumAntesDaJanela_403() {
        Sessao.como(cenario.prof);
        Long f = atividades.criar(cenario.secaoId, AtividadeRequest.builder().tipo("FORUM").titulo("Futuro").visivel(true)
                .tipoForum(TipoForum.GERAL).disponivelDe(java.time.LocalDateTime.now().plusDays(1)).build()).id();
        Sessao.como(aluno);
        assertThrows(AcessoNegadoException.class, () -> service.listar(f));
    }
}
