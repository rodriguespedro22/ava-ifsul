package br.edu.ifsul.apnp.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import br.edu.ifsul.apnp.dto.envio.AvaliacaoRequest;
import br.edu.ifsul.apnp.dto.nota.RelatorioNotasResponse;
import br.edu.ifsul.apnp.entity.Questionario;
import br.edu.ifsul.apnp.entity.Tentativa;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.EstadoTentativa;
import br.edu.ifsul.apnp.repository.AtividadeRepository;
import br.edu.ifsul.apnp.repository.TentativaRepository;
import br.edu.ifsul.apnp.support.CenarioCurso;
import br.edu.ifsul.apnp.support.DadosTeste;
import br.edu.ifsul.apnp.support.Sessao;
import java.math.BigDecimal;
import java.time.LocalDateTime;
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
class NotaServiceTest {

    @Autowired CenarioCurso cenario;
    @Autowired NotaService notas;
    @Autowired EnvioService envios;
    @Autowired AtividadeRepository atividadeRepo;
    @Autowired TentativaRepository tentativaRepo;

    @BeforeEach
    void preparar() {
        cenario.montar();
    }

    @AfterEach
    void sair() {
        Sessao.sair();
    }

    private void tentativa(Long questionarioId, Usuario aluno, int numero, String nota) {
        Tentativa t = new Tentativa();
        t.setQuestionario((Questionario) atividadeRepo.findById(questionarioId).orElseThrow());
        t.setAluno(aluno);
        t.setNumero(numero);
        t.setIniciadaEm(LocalDateTime.now());
        t.setFinalizadaEm(LocalDateTime.now());
        t.setEstado(EstadoTentativa.FINALIZADA);
        t.setNota(new BigDecimal(nota));
        tentativaRepo.save(t);
    }

    @Test
    void professor_veGradeComTotal() {
        Usuario ana = cenario.aluno("ana");
        cenario.aluno("bia");
        Long t = cenario.tarefa("Entrega 1", null);
        envios.avaliarAluno(t, ana.getId(), new AvaliacaoRequest(new BigDecimal("8.5"), null));
        RelatorioNotasResponse r = notas.relatorio(cenario.cursoId);
        assertEquals(1, r.colunas().size());
        assertEquals(2, r.linhas().size());
        var linhaAna = r.linhas().stream().filter(l -> l.alunoId().equals(ana.getId())).findFirst().orElseThrow();
        assertEquals(0, new BigDecimal("8.50").compareTo(linhaAna.notas().get(t)));
        assertEquals(0, new BigDecimal("8.50").compareTo(linhaAna.total()));
    }

    @Test
    void aluno_relatorio_soVeSuaLinha() {
        Usuario ana = cenario.aluno("ana");
        cenario.aluno("bia");
        cenario.tarefa("Entrega 1", null);
        Sessao.como(ana);
        RelatorioNotasResponse r = notas.relatorio(cenario.cursoId);
        assertEquals(1, r.linhas().size());
        assertEquals(ana.getId(), r.linhas().get(0).alunoId());
    }

    @Test
    void questionario_usaMaiorNota() {
        Usuario ana = cenario.aluno("ana");
        Long q = cenario.questionario("Quiz", null);
        tentativa(q, ana, 1, "6.00");
        tentativa(q, ana, 2, "9.00");
        tentativa(q, ana, 3, "7.00");
        Sessao.como(cenario.prof);
        RelatorioNotasResponse r = notas.relatorio(cenario.cursoId);
        assertEquals(0, new BigDecimal("9.00").compareTo(r.linhas().get(0).notas().get(q)));
    }
}
