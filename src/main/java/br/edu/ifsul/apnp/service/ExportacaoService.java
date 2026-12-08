package br.edu.ifsul.apnp.service;

import br.edu.ifsul.apnp.dto.nota.NotasXml;
import br.edu.ifsul.apnp.dto.nota.ParticipanteExportacao;
import br.edu.ifsul.apnp.dto.nota.ParticipantesXml;
import br.edu.ifsul.apnp.exception.DadosInvalidosException;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.cfg.DateTimeFeature;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.dataformat.xml.XmlMapper;
import tools.jackson.dataformat.xml.XmlWriteFeature;

/** Exporta notas e participantes em JSON ou XML (Jackson), como no projeto de referência. */
@Service
@Transactional(readOnly = true)
public class ExportacaoService {

    private final NotaService notas;
    private final MatriculaService matriculas;
    private final JsonMapper jsonMapper;
    private final XmlMapper xmlMapper;

    public ExportacaoService(NotaService notas, MatriculaService matriculas, JsonMapper jsonMapper) {
        this.notas = notas;
        this.matriculas = matriculas;
        this.jsonMapper = jsonMapper;
        this.xmlMapper = XmlMapper.builder()
                .enable(XmlWriteFeature.WRITE_XML_DECLARATION)
                .disable(DateTimeFeature.WRITE_DATES_AS_TIMESTAMPS)
                .build();
    }

    public byte[] notas(Long cursoId, String formato) {
        validar(formato);
        var lista = notas.paraExportacao(cursoId);
        return "xml".equals(formato) ? xmlMapper.writeValueAsBytes(new NotasXml(lista))
                : jsonMapper.writerWithDefaultPrettyPrinter().writeValueAsBytes(lista);
    }

    public byte[] participantes(Long cursoId, String formato) {
        validar(formato);
        List<ParticipanteExportacao> lista = matriculas.participantes(cursoId, null, null).stream()
                .map(p -> new ParticipanteExportacao(p.usuarioId(), p.nomeCompleto(), p.papel(), p.ultimoAcessoAoCurso()))
                .toList();
        return "xml".equals(formato) ? xmlMapper.writeValueAsBytes(new ParticipantesXml(lista))
                : jsonMapper.writerWithDefaultPrettyPrinter().writeValueAsBytes(lista);
    }

    private static void validar(String formato) {
        if (!"json".equals(formato) && !"xml".equals(formato)) {
            throw new DadosInvalidosException("formato", "Formato deve ser json ou xml");
        }
    }
}
