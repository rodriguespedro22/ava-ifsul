package br.edu.ifsul.apnp.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.PapelGlobal;
import br.edu.ifsul.apnp.support.ClienteHttp;
import br.edu.ifsul.apnp.support.DadosTeste;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(DadosTeste.class)
class ArquivoControllerTest {

    @LocalServerPort int porta;
    @Autowired DadosTeste dados;
    ClienteHttp cliente;

    @BeforeEach
    void logar() {
        cliente = new ClienteHttp(porta);
        Usuario u = dados.usuario("aluno", PapelGlobal.USUARIO);
        cliente.login(u.getUsername(), DadosTeste.SENHA);
    }

    @Test
    void upload_vazio_400() {
        HttpResponse<String> r = cliente.upload("/api/arquivos", "vazio.txt", new byte[0]);
        assertEquals(400, r.statusCode());
        assertTrue(r.body().contains("Arquivo vazio"));
    }

    @Test
    void upload_acimaDe20MB_413() {
        HttpResponse<String> r = cliente.upload("/api/arquivos", "grande.bin", new byte[21 * 1024 * 1024]);
        assertEquals(413, r.statusCode());
        assertTrue(r.body().contains("Arquivo excede o limite de 20 MB"), r.body());
    }

    @Test
    void download_preservaNomeComAcento() {
        HttpResponse<String> up = cliente.upload("/api/arquivos", "Relatório final.pdf",
                "conteúdo".getBytes(StandardCharsets.UTF_8));
        assertEquals(201, up.statusCode(), up.body());
        Matcher m = Pattern.compile("\"id\":(\\d+)").matcher(up.body());
        assertTrue(m.find());
        HttpResponse<byte[]> down = cliente.bytes("/api/arquivos/" + m.group(1));
        assertEquals(200, down.statusCode());
        String disp = down.headers().firstValue("Content-Disposition").orElse("");
        assertTrue(disp.contains("filename*=UTF-8''Relat%C3%B3rio%20final.pdf"), disp);
        assertEquals("conteúdo", new String(down.body(), StandardCharsets.UTF_8));
    }

    @Test
    void download_deOutroUsuario_403() {
        HttpResponse<String> up = cliente.upload("/api/arquivos", "meu.txt", "x".getBytes());
        Matcher m = Pattern.compile("\"id\":(\\d+)").matcher(up.body());
        assertTrue(m.find());
        ClienteHttp outro = new ClienteHttp(porta);
        Usuario u = dados.usuario("outro", PapelGlobal.USUARIO);
        outro.login(u.getUsername(), DadosTeste.SENHA);
        assertEquals(403, outro.bytes("/api/arquivos/" + m.group(1)).statusCode());
    }
}
