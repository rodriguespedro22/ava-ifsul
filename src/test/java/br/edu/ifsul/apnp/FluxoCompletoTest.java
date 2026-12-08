package br.edu.ifsul.apnp;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.PapelGlobal;
import br.edu.ifsul.apnp.support.ClienteHttp;
import br.edu.ifsul.apnp.support.DadosTeste;
import java.net.http.HttpResponse;
import java.time.LocalDateTime;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import tools.jackson.databind.json.JsonMapper;

/** Fluxo completo: admin cria curso e contas, professor publica, aluno envia, professor avalia, exporta. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(DadosTeste.class)
class FluxoCompletoTest {

    @LocalServerPort int porta;
    @Autowired DadosTeste dados;
    @Autowired JsonMapper json;

    private long id(HttpResponse<String> r) {
        assertTrue(r.statusCode() == 200 || r.statusCode() == 201, r.statusCode() + " " + r.body());
        return json.readTree(r.body()).get("id").asLong();
    }

    @Test
    void fluxoCompleto() {
        String sufixo = UUID.randomUUID().toString().substring(0, 6);
        Usuario admin = dados.usuario("admin", PapelGlobal.ADMIN);
        ClienteHttp adm = new ClienteHttp(porta);
        adm.login(admin.getUsername(), DadosTeste.SENHA);

        long cursoId = id(adm.post("/api/cursos", "{\"nomeCompleto\":\"[2026.2] Back-end II\",\"nomeBreve\":\"BE2-" + sufixo
                + "\",\"categoria\":\"Campus Charqueadas / Ensino Superior\",\"visivel\":true}"));
        long profId = id(adm.post("/api/usuarios", "{\"username\":\"prof" + sufixo + "\",\"email\":\"prof" + sufixo
                + "@ex.com\",\"senha\":\"segredo1\",\"nome\":\"Ana\",\"sobrenome\":\"Prof\"}"));
        long alunoId = id(adm.post("/api/usuarios", "{\"username\":\"aluno" + sufixo + "\",\"email\":\"aluno" + sufixo
                + "@ex.com\",\"senha\":\"segredo1\",\"nome\":\"João\",\"sobrenome\":\"Aluno\"}"));
        id(adm.post("/api/cursos/" + cursoId + "/matriculas", "{\"usuarioId\":" + profId + ",\"papel\":\"PROFESSOR\"}"));
        id(adm.post("/api/cursos/" + cursoId + "/matriculas", "{\"usuarioId\":" + alunoId + ",\"papel\":\"ALUNO\"}"));

        ClienteHttp prof = new ClienteHttp(porta);
        assertEquals(200, prof.login("prof" + sufixo, "segredo1").statusCode());
        long secaoId = id(prof.post("/api/cursos/" + cursoId + "/secoes", "{\"titulo\":\"Semana 1\",\"visivel\":true}"));
        String venc = LocalDateTime.now().plusDays(3).withNano(0).toString();
        long tarefaId = id(prof.post("/api/secoes/" + secaoId + "/atividades",
                "{\"tipo\":\"TAREFA\",\"titulo\":\"Entrega Trabalho Final\",\"visivel\":true,\"vencimento\":\"" + venc
                        + "\",\"notaMaxima\":10}"));

        ClienteHttp aluno = new ClienteHttp(porta);
        aluno.login("aluno" + sufixo, "segredo1");
        assertTrue(aluno.get("/api/painel/linha-do-tempo?filtro=7").body().contains("Entrega Trabalho Final"));
        id(aluno.put("/api/tarefas/" + tarefaId + "/meu-envio",
                "{\"texto\":\"Link do repositório\",\"arquivoIds\":[],\"enviarParaAvaliacao\":true}"));

        HttpResponse<String> listaEnvios = prof.get("/api/tarefas/" + tarefaId + "/envios");
        long envioId = json.readTree(listaEnvios.body()).get(0).get("id").asLong();
        assertEquals(200, prof.put("/api/envios/" + envioId + "/avaliacao", "{\"nota\":8.5,\"feedback\":\"Muito bom\"}").statusCode());

        HttpResponse<String> notas = aluno.get("/api/cursos/" + cursoId + "/notas");
        assertTrue(notas.body().contains("8.5"), notas.body());

        HttpResponse<String> xml = prof.get("/api/cursos/" + cursoId + "/notas/exportar?formato=xml");
        assertEquals(200, xml.statusCode());
        assertTrue(xml.headers().firstValue("Content-Disposition").orElse("").contains("notas-BE2-" + sufixo + ".xml"));
        assertTrue(xml.body().contains("<nota>8.50</nota>") || xml.body().contains("<nota>8.5</nota>"), xml.body());

        assertEquals(403, aluno.get("/api/usuarios").statusCode());
    }
}
