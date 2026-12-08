package br.edu.ifsul.apnp.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import br.edu.ifsul.apnp.dto.usuario.UsuarioRequest;
import br.edu.ifsul.apnp.dto.usuario.UsuarioResponse;
import br.edu.ifsul.apnp.entity.Curso;
import br.edu.ifsul.apnp.entity.Envio;
import br.edu.ifsul.apnp.entity.Matricula;
import br.edu.ifsul.apnp.entity.Secao;
import br.edu.ifsul.apnp.entity.Tarefa;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import br.edu.ifsul.apnp.entity.enums.PapelGlobal;
import br.edu.ifsul.apnp.entity.enums.StatusEnvio;
import br.edu.ifsul.apnp.exception.RegraDeNegocioException;
import br.edu.ifsul.apnp.repository.AtividadeRepository;
import br.edu.ifsul.apnp.repository.CursoRepository;
import br.edu.ifsul.apnp.repository.EnvioRepository;
import br.edu.ifsul.apnp.repository.MatriculaRepository;
import br.edu.ifsul.apnp.repository.SecaoRepository;
import br.edu.ifsul.apnp.repository.UsuarioRepository;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class UsuarioServiceTest {

    @Autowired UsuarioService service;
    @Autowired UsuarioRepository usuarios;
    @Autowired CursoRepository cursos;
    @Autowired MatriculaRepository matriculas;
    @Autowired SecaoRepository secoes;
    @Autowired AtividadeRepository atividades;
    @Autowired EnvioRepository envios;

    static UsuarioRequest req(String username, String senha) {
        return new UsuarioRequest(username, username + "@exemplo.com", senha, "Ana", "Souza", "Charqueadas",
                PapelGlobal.USUARIO, true);
    }

    private Curso curso(String breve) {
        Curso c = new Curso();
        c.setNomeCompleto("Curso " + breve);
        c.setNomeBreve(breve);
        c.setCategoria("Campus");
        return cursos.save(c);
    }

    @Test
    void criar_gravaSenhaComBCrypt() {
        UsuarioResponse r = service.criar(req("ana", "segredo1"));
        Usuario u = usuarios.findById(r.id()).orElseThrow();
        assertNotEquals("segredo1", u.getSenhaHash());
        assertTrue(new BCryptPasswordEncoder().matches("segredo1", u.getSenhaHash()));
        assertEquals("Ana Souza", r.nomeCompleto());
    }

    @Test
    void criar_usernameDuplicado_lanca409() {
        service.criar(req("ana", "segredo1"));
        UsuarioRequest outro = new UsuarioRequest("ana", "outro@exemplo.com", "segredo1", "A", "B", null,
                PapelGlobal.USUARIO, true);
        RegraDeNegocioException e = assertThrows(RegraDeNegocioException.class, () -> service.criar(outro));
        assertEquals("Este nome de usuário já existe, escolha outro", e.getMessage());
    }

    @Test
    void criar_emailDuplicado_lanca409() {
        service.criar(req("ana", "segredo1"));
        UsuarioRequest outro = new UsuarioRequest("bia", "ana@exemplo.com", "segredo1", "A", "B", null,
                PapelGlobal.USUARIO, true);
        RegraDeNegocioException e = assertThrows(RegraDeNegocioException.class, () -> service.criar(outro));
        assertEquals("Este endereço de email já está registrado", e.getMessage());
    }

    @Test
    void excluir_comEnvioAvaliado_lanca409() {
        Long alunoId = service.criar(req("aluno", "segredo1")).id();
        Curso c = curso("C1");
        Secao s = new Secao();
        s.setCurso(c);
        s.setTitulo("Geral");
        secoes.save(s);
        Tarefa t = new Tarefa();
        t.setSecao(s);
        t.setTitulo("Tarefa");
        atividades.save(t);
        Envio e = new Envio();
        e.setTarefa(t);
        e.setAluno(usuarios.findById(alunoId).orElseThrow());
        e.setStatus(StatusEnvio.ENVIADO);
        e.setNota(new BigDecimal("8.00"));
        envios.saveAndFlush(e);

        RegraDeNegocioException ex = assertThrows(RegraDeNegocioException.class, () -> service.excluir(alunoId));
        assertEquals("Usuário possui envios avaliados e não pode ser excluído", ex.getMessage());
    }

    @Test
    void excluir_unicoProfessorDeCurso_lanca409() {
        Long profId = service.criar(req("prof", "segredo1")).id();
        Curso c = curso("TSI");
        matriculas.saveAndFlush(new Matricula(usuarios.findById(profId).orElseThrow(), c, PapelCurso.PROFESSOR));

        RegraDeNegocioException ex = assertThrows(RegraDeNegocioException.class, () -> service.excluir(profId));
        assertEquals("Usuário é o único professor do curso Curso TSI", ex.getMessage());
    }

    @Test
    void excluir_semVinculos_remove() {
        Long id = service.criar(req("livre", "segredo1")).id();
        service.excluir(id);
        assertTrue(usuarios.findById(id).isEmpty());
    }

    @Test
    void atualizar_senhaEmBranco_mantemHash() {
        Long id = service.criar(req("ana", "segredo1")).id();
        String hashAntes = usuarios.findById(id).orElseThrow().getSenhaHash();
        UsuarioRequest semSenha = new UsuarioRequest("ana", "ana@exemplo.com", "", "Ana Maria", "Souza", null,
                PapelGlobal.USUARIO, true);
        UsuarioResponse r = service.atualizar(id, semSenha);
        assertEquals(hashAntes, usuarios.findById(id).orElseThrow().getSenhaHash());
        assertEquals("Ana Maria Souza", r.nomeCompleto());
    }
}
