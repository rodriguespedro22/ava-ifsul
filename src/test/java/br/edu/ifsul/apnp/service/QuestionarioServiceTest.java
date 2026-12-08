package br.edu.ifsul.apnp.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import br.edu.ifsul.apnp.dto.atividade.AtividadeRequest;
import br.edu.ifsul.apnp.dto.questionario.AlternativaDto;
import br.edu.ifsul.apnp.dto.questionario.QuestaoRequest;
import br.edu.ifsul.apnp.dto.questionario.QuestaoResponse;
import br.edu.ifsul.apnp.dto.questionario.RespostaRequest;
import br.edu.ifsul.apnp.dto.questionario.ResumoResponse;
import br.edu.ifsul.apnp.dto.questionario.RevisaoResponse;
import br.edu.ifsul.apnp.dto.questionario.TentativaResponse;
import br.edu.ifsul.apnp.entity.Tentativa;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.EstadoTentativa;
import br.edu.ifsul.apnp.entity.enums.TipoQuestao;
import br.edu.ifsul.apnp.exception.DadosInvalidosException;
import br.edu.ifsul.apnp.exception.RegraDeNegocioException;
import br.edu.ifsul.apnp.repository.TentativaRepository;
import br.edu.ifsul.apnp.support.CenarioCurso;
import br.edu.ifsul.apnp.support.DadosTeste;
import br.edu.ifsul.apnp.support.Sessao;
import tools.jackson.databind.json.JsonMapper;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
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
class QuestionarioServiceTest {

    @Autowired CenarioCurso cenario;
    @Autowired AtividadeService atividades;
    @Autowired QuestionarioService service;
    @Autowired TentativaRepository tentativas;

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

    private Long questionario(LocalDateTime abertura, LocalDateTime fechamento, Integer tentativasPermitidas, Integer limiteMin) {
        Sessao.como(cenario.prof);
        return atividades.criar(cenario.secaoId, AtividadeRequest.builder().tipo("QUESTIONARIO").titulo("Simulado").visivel(true)
                .abertura(abertura).fechamento(fechamento).tentativasPermitidas(tentativasPermitidas)
                .tempoLimiteMin(limiteMin).notaMaxima(new BigDecimal("10")).build()).id();
    }

    private QuestaoResponse questao(Long qId, String enunciado) {
        Sessao.como(cenario.prof);
        return service.criarQuestao(qId, new QuestaoRequest(enunciado, TipoQuestao.MULTIPLA_ESCOLHA, BigDecimal.ONE,
                List.of(new AlternativaDto(null, "Certa", true), new AlternativaDto(null, "Errada", false))));
    }

    private Long alternativa(QuestaoResponse q, boolean correta) {
        return q.alternativas().stream().filter(a -> a.correta() == correta).findFirst().orElseThrow().id();
    }

    private Long aberto() {
        return questionario(LocalDateTime.now().minusDays(1), LocalDateTime.now().plusDays(1), 2, null);
    }

    @Test
    void iniciar_foraDaJanela_409() {
        Long q = questionario(LocalDateTime.now().plusDays(1), LocalDateTime.now().plusDays(2), 1, null);
        questao(q, "Q1");
        Sessao.como(aluno);
        assertThrows(RegraDeNegocioException.class, () -> service.iniciar(q));
    }

    @Test
    void iniciar_excedeTentativas_409() {
        Long q = questionario(LocalDateTime.now().minusDays(1), LocalDateTime.now().plusDays(1), 1, null);
        questao(q, "Q1");
        Sessao.como(aluno);
        service.finalizar(service.iniciar(q).id());
        RegraDeNegocioException e = assertThrows(RegraDeNegocioException.class, () -> service.iniciar(q));
        assertEquals("Não são permitidas mais tentativas", e.getMessage());
    }

    @Test
    void iniciar_comTentativaEmAndamento_devolveAMesma() {
        Long q = aberto();
        questao(q, "Q1");
        Sessao.como(aluno);
        TentativaResponse t1 = service.iniciar(q);
        TentativaResponse t2 = service.iniciar(q);
        assertEquals(t1.id(), t2.id());
        assertEquals(1, t2.numero());
    }

    @Test
    void finalizar_calculaNota() {
        Long q = aberto();
        List<QuestaoResponse> qs = new ArrayList<>();
        for (int i = 1; i <= 4; i++) qs.add(questao(q, "Q" + i));
        Sessao.como(aluno);
        Long t = service.iniciar(q).id();
        for (int i = 0; i < 4; i++) {
            service.responder(t, new RespostaRequest(qs.get(i).id(), alternativa(qs.get(i), i < 3)));
        }
        RevisaoResponse r = service.finalizar(t);
        assertEquals(0, new BigDecimal("7.50").compareTo(r.nota()), "nota " + r.nota());
        assertEquals(3, r.questoes().stream().filter(RevisaoResponse.QuestaoRevisao::acertou).count());
    }

    @Test
    void respostaAposTempo_finalizaAutomaticamente() {
        Long q = questionario(LocalDateTime.now().minusDays(1), LocalDateTime.now().plusDays(1), 2, 1);
        QuestaoResponse q1 = questao(q, "Q1");
        QuestaoResponse q2 = questao(q, "Q2");
        Sessao.como(aluno);
        Long t = service.iniciar(q).id();
        service.responder(t, new RespostaRequest(q1.id(), alternativa(q1, true)));
        Tentativa ent = tentativas.findById(t).orElseThrow();
        ent.setIniciadaEm(LocalDateTime.now().minusMinutes(5));
        tentativas.saveAndFlush(ent);
        assertThrows(RegraDeNegocioException.class, () -> service.responder(t, new RespostaRequest(q2.id(), alternativa(q2, true))));
        Tentativa depois = tentativas.findById(t).orElseThrow();
        assertEquals(EstadoTentativa.FINALIZADA, depois.getEstado());
        assertEquals(0, new BigDecimal("5.00").compareTo(depois.getNota()), "conta só o que foi salvo antes do prazo");
    }

    @Test
    void resumo_tentativaExpirada_apareceFinalizada() {
        Long q = questionario(LocalDateTime.now().minusDays(1), LocalDateTime.now().plusDays(1), 2, 1);
        QuestaoResponse q1 = questao(q, "Q1");
        questao(q, "Q2");
        Sessao.como(aluno);
        Long t = service.iniciar(q).id();
        service.responder(t, new RespostaRequest(q1.id(), alternativa(q1, true)));
        Tentativa ent = tentativas.findById(t).orElseThrow();
        ent.setIniciadaEm(LocalDateTime.now().minusMinutes(5));
        tentativas.saveAndFlush(ent);

        ResumoResponse resumo = service.resumo(q);

        assertEquals(null, resumo.emAndamentoId(), "não há mais tentativa em andamento");
        assertEquals("FINALIZADA", resumo.tentativas().get(0).estado());
        assertEquals(0, new BigDecimal("5.00").compareTo(resumo.tentativas().get(0).nota()), "nota só do que foi salvo antes do prazo");
        assertEquals(EstadoTentativa.FINALIZADA, tentativas.findById(t).orElseThrow().getEstado(), "finalização foi persistida");
    }

    @Test
    void tentativa_naoExpoeGabarito() throws Exception {
        Long q = aberto();
        questao(q, "Q1");
        Sessao.como(aluno);
        String json = JsonMapper.builder().build().writeValueAsString(service.iniciar(q));
        assertFalse(json.contains("correta"), json);
        assertTrue(json.contains("Certa"));
    }

    @Test
    void duasCorretas_400() {
        Long q = aberto();
        Sessao.como(cenario.prof);
        assertThrows(DadosInvalidosException.class, () -> service.criarQuestao(q, new QuestaoRequest("Q", TipoQuestao.MULTIPLA_ESCOLHA,
                BigDecimal.ONE, List.of(new AlternativaDto(null, "A", true), new AlternativaDto(null, "B", true)))));
    }

    @Test
    void verdadeiroFalso_geraAlternativas() {
        Long q = aberto();
        Sessao.como(cenario.prof);
        QuestaoResponse r = service.criarQuestao(q, new QuestaoRequest("O céu é azul", TipoQuestao.VERDADEIRO_FALSO,
                BigDecimal.ONE, List.of(new AlternativaDto(null, "Verdadeiro", true), new AlternativaDto(null, "Falso", false))));
        assertEquals(List.of("Verdadeiro", "Falso"), r.alternativas().stream().map(AlternativaDto::texto).toList());
        assertNotNull(r.id());
    }

    @Test
    void aluno_resumoDeQuestionarioOculto_403() {
        Sessao.como(cenario.prof);
        Long q = atividades.criar(cenario.secaoId, AtividadeRequest.builder().tipo("QUESTIONARIO").titulo("Oculto").visivel(false)
                .notaMaxima(new BigDecimal("10")).build()).id();
        Sessao.como(aluno);
        assertThrows(br.edu.ifsul.apnp.exception.AcessoNegadoException.class, () -> service.resumo(q));
    }
}
