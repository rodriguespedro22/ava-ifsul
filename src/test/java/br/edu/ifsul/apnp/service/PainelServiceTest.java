package br.edu.ifsul.apnp.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import br.edu.ifsul.apnp.dto.envio.EnvioRequest;
import br.edu.ifsul.apnp.dto.painel.ItemLinhaDoTempo;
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
}
