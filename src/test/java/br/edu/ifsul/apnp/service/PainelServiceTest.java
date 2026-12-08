package br.edu.ifsul.apnp.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import br.edu.ifsul.apnp.dto.envio.AvaliacaoRequest;
import br.edu.ifsul.apnp.dto.envio.EnvioRequest;
import br.edu.ifsul.apnp.dto.painel.EventoSemana;
import br.edu.ifsul.apnp.dto.painel.ItemLinhaDoTempo;
import br.edu.ifsul.apnp.dto.painel.ProgressoDisciplina;
import br.edu.ifsul.apnp.dto.atividade.AtividadeRequest;
import java.math.BigDecimal;
import java.time.LocalDate;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.support.CenarioCurso;
import br.edu.ifsul.apnp.support.DadosTeste;
import br.edu.ifsul.apnp.support.Sessao;
import java.time.LocalDateTime;
import java.time.YearMonth;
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
class PainelServiceTest {

    @Autowired CenarioCurso cenario;
    @Autowired PainelService painel;
    @Autowired EnvioService envios;
    @Autowired AtividadeService atividades;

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

    private List<String> titulos(List<ItemLinhaDoTempo> itens) {
        return itens.stream().map(ItemLinhaDoTempo::titulo).toList();
    }

    @Test
    void linhaDoTempo_7dias_excluiJaEnviadas() {
        LocalDateTime agora = LocalDateTime.now();
        Long enviada = cenario.tarefa("Já enviada", agora.plusDays(2));
        cenario.tarefa("Pendente", agora.plusDays(3));
        cenario.tarefa("Longe", agora.plusDays(20));
        cenario.questionario("Quiz", agora.plusDays(1));
        Sessao.como(aluno);
        envios.salvarMeuEnvio(enviada, new EnvioRequest("feito", List.of(), true));

        List<ItemLinhaDoTempo> itens = painel.linhaDoTempo("7", "data", null);
        assertEquals(List.of("Quiz", "Pendente"), titulos(itens));
        assertEquals("Tentar questionário agora", itens.get(0).acao());
        assertEquals("Adicionar envio", itens.get(1).acao());
    }

    @Test
    void filtroAtrasados_soVencidas() {
        LocalDateTime agora = LocalDateTime.now();
        cenario.tarefa("Vencida", agora.minusDays(1));
        cenario.tarefa("Futura", agora.plusDays(1));
        Sessao.como(aluno);
        List<ItemLinhaDoTempo> itens = painel.linhaDoTempo("atrasados", "data", null);
        assertEquals(List.of("Vencida"), titulos(itens));
        assertTrue(itens.get(0).atrasado());
    }

    @Test
    void busca_porTituloOuTipo() {
        LocalDateTime agora = LocalDateTime.now();
        cenario.tarefa("Relatório final", agora.plusDays(1));
        cenario.questionario("Prova online", agora.plusDays(2));
        Sessao.como(aluno);
        assertEquals(List.of("Relatório final"), titulos(painel.linhaDoTempo("30", "data", "relat")));
        assertEquals(List.of("Prova online"), titulos(painel.linhaDoTempo("30", "data", "questionário")));
    }

    @Test
    void eventos_doMes() {
        cenario.tarefa("Dezembro", LocalDateTime.of(2026, 12, 15, 23, 59));
        cenario.tarefa("Janeiro", LocalDateTime.of(2027, 1, 10, 23, 59));
        Sessao.como(aluno);
        List<ItemLinhaDoTempo> itens = painel.eventos(YearMonth.of(2026, 12));
        assertEquals(List.of("Dezembro"), titulos(itens));
    }

    private List<String> titulosSemana(List<EventoSemana> itens) {
        return itens.stream().map(EventoSemana::titulo).toList();
    }

    @Test
    void semana_trazEventosDosSeteDias() {
        LocalDate seg = LocalDate.now().plusDays(30);
        cenario.tarefa("Dentro", seg.plusDays(6).atTime(23, 59));
        cenario.tarefa("Fora", seg.plusDays(7).atTime(0, 1));
        cenario.tarefa("Antes", seg.minusDays(1).atTime(23, 59));
        Sessao.como(aluno);
        assertEquals(List.of("Dentro"), titulosSemana(painel.semana(seg)));
    }

    @Test
    void semana_atravessaViradaDeAno() {
        cenario.tarefa("Dezembro", LocalDateTime.of(2027, 12, 30, 10, 0));
        cenario.tarefa("Janeiro", LocalDateTime.of(2028, 1, 3, 10, 0));
        Sessao.como(aluno);
        assertEquals(List.of("Dezembro", "Janeiro"), titulosSemana(painel.semana(LocalDate.of(2027, 12, 29))));
    }

    @Test
    void semana_ignoraAtividadeNaoLiberada() {
        LocalDate hoje = LocalDate.now();
        Sessao.como(cenario.prof);
        atividades.criar(cenario.secaoId, AtividadeRequest.builder().tipo("TAREFA").titulo("Oculta").visivel(false)
                .vencimento(hoje.plusDays(1).atTime(23, 59)).notaMaxima(new BigDecimal("10")).build());
        Sessao.como(aluno);
        assertEquals(List.of(), titulosSemana(painel.semana(hoje)));
    }

    @Test
    void semana_marcaVencendoQuandoPrazoHojeSemEnvio() {
        LocalDateTime fim = LocalDate.now().atTime(23, 59, 59);
        cenario.tarefa("Hoje", fim);
        Sessao.como(aluno);
        EventoSemana e = painel.semana(LocalDate.now()).get(0);
        assertEquals("VENCENDO", e.status());
        assertEquals("PRAZO", e.marco());
    }

    @Test
    void semana_marcaEnviada() {
        Long id = cenario.tarefa("Feita", LocalDate.now().plusDays(2).atTime(23, 59));
        Sessao.como(aluno);
        envios.salvarMeuEnvio(id, new EnvioRequest("ok", List.of(), true));
        assertEquals("ENVIADA", painel.semana(LocalDate.now()).get(0).status());
    }

    @Test
    void progresso_contaConcluidasPorDisciplina() {
        LocalDateTime agora = LocalDateTime.now();
        Long t1 = cenario.tarefa("T1", agora.plusDays(5));
        Long t2 = cenario.tarefa("T2", agora.plusDays(6));
        cenario.tarefa("T3", agora.plusDays(7));
        cenario.questionario("Quiz", agora.plusDays(8));
        Sessao.como(aluno);
        envios.salvarMeuEnvio(t1, new EnvioRequest("a", List.of(), true));
        envios.salvarMeuEnvio(t2, new EnvioRequest("b", List.of(), true));
        Sessao.como(cenario.prof);
        envios.avaliarAluno(t1, aluno.getId(), new AvaliacaoRequest(new BigDecimal("8"), null));
        envios.avaliarAluno(t2, aluno.getId(), new AvaliacaoRequest(new BigDecimal("5"), null));
        Sessao.como(aluno);

        List<ProgressoDisciplina> lista = painel.progresso();
        assertEquals(1, lista.size());
        ProgressoDisciplina p = lista.get(0);
        assertEquals(cenario.cursoId, p.cursoId());
        assertEquals("Curso de Teste", p.nome());
        assertEquals(cenario.prof.nomeCompleto(), p.professor());
        assertEquals(2, p.concluidas());
        assertEquals(4, p.total());
        assertEquals(0, new BigDecimal("6.5").compareTo(p.media()));
    }

    @Test
    void progresso_disciplinaSemAtividades_zeroSemMedia() {
        Sessao.como(aluno);
        ProgressoDisciplina p = painel.progresso().get(0);
        assertEquals(0, p.concluidas());
        assertEquals(0, p.total());
        assertNull(p.media());
    }

    @Test
    void progresso_professorVeFilaDeCorrecao() {
        LocalDateTime agora = LocalDateTime.now();
        Long t1 = cenario.tarefa("T1", agora.plusDays(5));
        Usuario outro = cenario.aluno("outro");
        Sessao.como(aluno);
        envios.salvarMeuEnvio(t1, new EnvioRequest("a", List.of(), true));
        Sessao.como(outro);
        envios.salvarMeuEnvio(t1, new EnvioRequest("b", List.of(), true));
        Sessao.como(cenario.prof);
        envios.avaliarAluno(t1, aluno.getId(), new AvaliacaoRequest(new BigDecimal("7"), null));

        ProgressoDisciplina p = painel.progresso().get(0);
        assertEquals(1, p.concluidas());
        assertEquals(2, p.total());
    }

    @Test
    void progresso_alunoNaoContaAtividadeOculta() {
        cenario.tarefa("Visível", LocalDateTime.now().plusDays(5));
        Sessao.como(cenario.prof);
        atividades.criar(cenario.secaoId, AtividadeRequest.builder().tipo("TAREFA").titulo("Oculta").visivel(false)
                .vencimento(LocalDateTime.now().plusDays(5)).notaMaxima(new BigDecimal("10")).build());
        Sessao.como(aluno);
        assertEquals(1, painel.progresso().get(0).total());
    }
}
