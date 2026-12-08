package br.edu.ifsul.apnp.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import br.edu.ifsul.apnp.dto.envio.AvaliacaoRequest;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.exception.DadosInvalidosException;
import br.edu.ifsul.apnp.repository.UsuarioRepository;
import br.edu.ifsul.apnp.support.CenarioCurso;
import br.edu.ifsul.apnp.support.DadosTeste;
import br.edu.ifsul.apnp.support.Sessao;
import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import javax.xml.parsers.DocumentBuilderFactory;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest
@Transactional
@Import({DadosTeste.class, CenarioCurso.class})
class ExportacaoServiceTest {

    @Autowired CenarioCurso cenario;
    @Autowired ExportacaoService exportacao;
    @Autowired EnvioService envios;
    @Autowired UsuarioRepository usuarios;
    @Autowired JsonMapper json;

    @BeforeEach
    void preparar() {
        cenario.montar();
    }

    @AfterEach
    void sair() {
        Sessao.sair();
    }

    private static Document xml(byte[] b) throws Exception {
        return DocumentBuilderFactory.newInstance().newDocumentBuilder().parse(new ByteArrayInputStream(b));
    }

    @Test
    void exportarNotas_jsonEXml_temMesmosCampos() throws Exception {
        Usuario ana = cenario.aluno("ana");
        Long t = cenario.tarefa("Entrega 1", null);
        envios.avaliarAluno(t, ana.getId(), new AvaliacaoRequest(new BigDecimal("8.5"), "ok"));

        JsonNode lista = json.readTree(exportacao.notas(cenario.cursoId, "json"));
        assertEquals(1, lista.size());
        JsonNode item = lista.get(0);
        Element nota = (Element) xml(exportacao.notas(cenario.cursoId, "xml")).getElementsByTagName("nota").item(0);
        for (String campo : new String[] {"alunoId", "alunoNome", "atividadeId", "atividadeTitulo", "tipo", "nota", "notaMaxima"}) {
            assertTrue(item.has(campo), "json sem " + campo);
            assertEquals(1, nota.getElementsByTagName(campo).getLength(), "xml sem " + campo);
        }
        assertEquals("8.5", nota.getElementsByTagName("nota").item(0).getTextContent().replaceAll("0+$", ""));
    }

    @Test
    void exportar_cursoSemAlunos_jsonVazioEXmlRaizVazia() throws Exception {
        JsonNode vazio = json.readTree(exportacao.notas(cenario.cursoId, "json"));
        assertTrue(vazio.isArray());
        assertEquals(0, vazio.size());
        Document d = xml(exportacao.notas(cenario.cursoId, "xml"));
        assertEquals("notas", d.getDocumentElement().getTagName());
        assertEquals(0, d.getElementsByTagName("nota").getLength());
    }

    @Test
    void exportar_nomeComAcento_xmlUtf8() throws Exception {
        Usuario joao = cenario.aluno("joao");
        joao.setNome("João");
        joao.setSobrenome("Conceição");
        usuarios.save(joao);
        String texto = new String(exportacao.participantes(cenario.cursoId, "xml"), StandardCharsets.UTF_8);
        assertTrue(texto.startsWith("<?xml"), texto);
        assertTrue(texto.contains("João Conceição"), texto);
        assertEquals("participantes", xml(texto.getBytes(StandardCharsets.UTF_8)).getDocumentElement().getTagName());
        assertFalse(texto.contains("@exemplo.com"), "participantes exportados não incluem e-mail");
    }

    @Test
    void formatoInvalido_400() {
        DadosInvalidosException e = assertThrows(DadosInvalidosException.class,
                () -> exportacao.notas(cenario.cursoId, "csv"));
        assertEquals("Formato deve ser json ou xml", e.getMessage());
    }
}
