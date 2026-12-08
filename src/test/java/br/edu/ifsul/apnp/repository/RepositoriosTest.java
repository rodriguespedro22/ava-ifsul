package br.edu.ifsul.apnp.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import br.edu.ifsul.apnp.entity.Atividade;
import br.edu.ifsul.apnp.entity.Curso;
import br.edu.ifsul.apnp.entity.Link;
import br.edu.ifsul.apnp.entity.Matricula;
import br.edu.ifsul.apnp.entity.Secao;
import br.edu.ifsul.apnp.entity.Tarefa;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import br.edu.ifsul.apnp.entity.enums.PapelGlobal;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class RepositoriosTest {

    @Autowired UsuarioRepository usuarios;
    @Autowired CursoRepository cursos;
    @Autowired MatriculaRepository matriculas;
    @Autowired SecaoRepository secoes;
    @Autowired AtividadeRepository atividades;

    private Usuario usuario(String username) {
        Usuario u = new Usuario();
        u.setUsername(username);
        u.setEmail(username + "@exemplo.com");
        u.setSenhaHash("x");
        u.setNome("Nome");
        u.setSobrenome("Sobrenome");
        u.setPapelGlobal(PapelGlobal.USUARIO);
        u.setAtivo(true);
        return usuarios.save(u);
    }

    private Curso curso(String breve) {
        Curso c = new Curso();
        c.setNomeCompleto("Curso " + breve);
        c.setNomeBreve(breve);
        c.setCategoria("Campus / Ensino Superior");
        c.setVisivel(true);
        return cursos.save(c);
    }

    private Secao secao(Curso c) {
        Secao s = new Secao();
        s.setCurso(c);
        s.setOrdem(0);
        s.setTitulo("Geral");
        s.setVisivel(true);
        return secoes.save(s);
    }

    @Test
    void matriculaDuplicadaViolaUnicidade() {
        Usuario u = usuario("ana");
        Curso c = curso("C1");
        matriculas.saveAndFlush(new Matricula(u, c, PapelCurso.ALUNO));
        assertThrows(DataIntegrityViolationException.class,
                () -> matriculas.saveAndFlush(new Matricula(u, c, PapelCurso.PROFESSOR)));
    }

    @Test
    void atividadesPolimorficasPersistemPorTipo() {
        Secao s = secao(curso("C2"));
        Tarefa t = new Tarefa();
        t.setSecao(s);
        t.setOrdem(0);
        t.setTitulo("Entrega");
        t.setVisivel(true);
        atividades.save(t);
        Link l = new Link();
        l.setSecao(s);
        l.setOrdem(1);
        l.setTitulo("Material");
        l.setUrl("https://exemplo.com");
        l.setVisivel(true);
        atividades.saveAndFlush(l);

        List<Atividade> lista = atividades.findBySecaoIdOrderByOrdem(s.getId());
        assertEquals(2, lista.size());
        assertTrue(lista.get(0) instanceof Tarefa);
        assertEquals("TAREFA", lista.get(0).tipo());
        assertEquals("LINK", lista.get(1).tipo());
    }

    @Test
    void estaNaJanela_respeitaFronteiras() {
        LocalDateTime agora = LocalDateTime.of(2026, 12, 10, 19, 0);
        Link l = new Link();
        assertTrue(l.estaNaJanela(agora));
        l.setDisponivelDe(agora.plusMinutes(1));
        assertFalse(l.estaNaJanela(agora));
        l.setDisponivelDe(agora.minusMinutes(1));
        assertTrue(l.estaNaJanela(agora));
        l.setDisponivelAte(agora.minusSeconds(1));
        assertFalse(l.estaNaJanela(agora));
    }

    @Test
    void tarefaAceitaEnvio_ateDataLimite() {
        LocalDateTime agora = LocalDateTime.of(2026, 12, 10, 19, 0);
        Tarefa t = new Tarefa();
        assertTrue(t.aceitaEnvio(agora));
        t.setAbertura(agora.plusHours(1));
        assertFalse(t.aceitaEnvio(agora));
        t.setAbertura(agora.minusDays(1));
        t.setDataLimite(agora.minusMinutes(1));
        assertFalse(t.aceitaEnvio(agora));
        t.setDataLimite(agora.plusMinutes(1));
        assertTrue(t.aceitaEnvio(agora));
    }

    @Test
    void tarefaAtrasado_aposVencimento() {
        LocalDateTime venc = LocalDateTime.of(2026, 12, 10, 23, 59);
        Tarefa t = new Tarefa();
        assertFalse(t.atrasado(venc.plusDays(3)));
        t.setVencimento(venc);
        assertFalse(t.atrasado(venc));
        assertTrue(t.atrasado(venc.plusMinutes(1)));
    }
}
