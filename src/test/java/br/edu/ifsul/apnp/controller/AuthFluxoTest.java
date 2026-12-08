package br.edu.ifsul.apnp.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import br.edu.ifsul.apnp.entity.Curso;
import br.edu.ifsul.apnp.entity.Matricula;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import br.edu.ifsul.apnp.entity.enums.PapelGlobal;
import br.edu.ifsul.apnp.repository.CursoRepository;
import br.edu.ifsul.apnp.repository.MatriculaRepository;
import br.edu.ifsul.apnp.support.ClienteHttp;
import br.edu.ifsul.apnp.support.DadosTeste;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(DadosTeste.class)
class AuthFluxoTest {

    @LocalServerPort int porta;
    @Autowired DadosTeste dados;
    @Autowired CursoRepository cursos;
    @Autowired MatriculaRepository matriculas;
    ClienteHttp cliente;

    @BeforeEach
    void novoCliente() {
        cliente = new ClienteHttp(porta);
    }

    @Test
    void semSessao_api_401() {
        HttpResponse<String> r = cliente.get("/api/usuarios");
        assertEquals(401, r.statusCode());
        assertTrue(r.body().contains("\"status\":401"));
    }

    @Test
    void loginErrado_401_mensagemMoodle() {
        Usuario u = dados.usuario("ana", PapelGlobal.USUARIO);
        HttpResponse<String> r = cliente.login(u.getUsername(), "errada");
        assertEquals(401, r.statusCode());
        assertTrue(r.body().contains("Nome de usuário ou senha errados. Por favor tente outra vez."), r.body());
    }

    @Test
    void loginCerto_meDevolveUsuario() {
        Usuario u = dados.usuario("bia", PapelGlobal.USUARIO);
        assertEquals(200, cliente.login(u.getUsername(), DadosTeste.SENHA).statusCode());
        HttpResponse<String> me = cliente.get("/api/auth/me");
        assertEquals(200, me.statusCode());
        assertTrue(me.body().contains(u.getUsername()));
        assertTrue(!me.body().contains("senha"), "não pode expor a senha");
    }

    @Test
    void logout_invalidaSessao() {
        Usuario u = dados.usuario("caio", PapelGlobal.USUARIO);
        cliente.login(u.getUsername(), DadosTeste.SENHA);
        assertEquals(204, cliente.post("/api/auth/logout", null).statusCode());
        assertEquals(401, cliente.get("/api/auth/me").statusCode());
    }

    @Test
    void usuarioInativo_naoLoga() {
        Usuario u = dados.usuario("inativo", PapelGlobal.USUARIO);
        dados.desativar(u);
        assertEquals(401, cliente.login(u.getUsername(), DadosTeste.SENHA).statusCode());
    }

    @Test
    void aluno_listarUsuarios_403() {
        Usuario u = dados.usuario("aluno", PapelGlobal.USUARIO);
        cliente.login(u.getUsername(), DadosTeste.SENHA);
        assertEquals(403, cliente.get("/api/usuarios").statusCode());
    }

    @Test
    void usuario_veEEditaProprioPerfil_masNaoViraAdmin() {
        Usuario u = dados.usuario("eu", PapelGlobal.USUARIO);
        cliente.login(u.getUsername(), DadosTeste.SENHA);
        assertEquals(200, cliente.get("/api/usuarios/" + u.getId()).statusCode());
        String corpo = "{\"username\":\"" + u.getUsername() + "\",\"email\":\"" + u.getEmail()
                + "\",\"nome\":\"Novo\",\"sobrenome\":\"Nome\",\"papelGlobal\":\"ADMIN\"}";
        HttpResponse<String> r = cliente.put("/api/usuarios/" + u.getId(), corpo);
        assertEquals(200, r.statusCode(), r.body());
        assertTrue(r.body().contains("\"papelGlobal\":\"USUARIO\""), r.body());
    }

    @Test
    void admin_listarUsuarios_200() {
        Usuario a = dados.usuario("admin", PapelGlobal.ADMIN);
        cliente.login(a.getUsername(), DadosTeste.SENHA);
        assertEquals(200, cliente.get("/api/usuarios").statusCode());
    }

    @Test
    void professorDeAlgumCurso_buscaUsuariosParaInscrever_200() {
        Usuario p = dados.usuario("profbusca", PapelGlobal.USUARIO);
        Curso c = new Curso();
        c.setNomeCompleto("Curso busca");
        c.setNomeBreve("BUSCA_" + p.getId());
        c.setCategoria("Campus");
        c = cursos.save(c);
        Matricula m = new Matricula();
        m.setCurso(c);
        m.setUsuario(p);
        m.setPapel(PapelCurso.PROFESSOR);
        matriculas.save(m);
        cliente.login(p.getUsername(), DadosTeste.SENHA);
        assertEquals(200, cliente.get("/api/usuarios?busca=" + p.getUsername()).statusCode());
    }
}
