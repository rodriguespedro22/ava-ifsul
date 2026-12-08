package br.edu.ifsul.apnp.controller;

import br.edu.ifsul.apnp.dto.nota.RelatorioNotasResponse;
import br.edu.ifsul.apnp.service.CursoService;
import br.edu.ifsul.apnp.service.ExportacaoService;
import br.edu.ifsul.apnp.service.NotaService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cursos/{cursoId}")
@RequiredArgsConstructor
public class NotaController {

    private final NotaService notas;
    private final ExportacaoService exportacao;
    private final CursoService cursos;

    @GetMapping("/notas")
    public RelatorioNotasResponse relatorio(@PathVariable Long cursoId) {
        return notas.relatorio(cursoId);
    }

    @GetMapping("/notas/exportar")
    public ResponseEntity<byte[]> exportarNotas(@PathVariable Long cursoId, @RequestParam String formato) {
        byte[] dados = exportacao.notas(cursoId, formato);
        return arquivo("notas-" + cursos.entidade(cursoId).getNomeBreve(), formato, dados);
    }

    @GetMapping("/participantes/exportar")
    public ResponseEntity<byte[]> exportarParticipantes(@PathVariable Long cursoId, @RequestParam String formato) {
        byte[] dados = exportacao.participantes(cursoId, formato);
        return arquivo("participantes-" + cursos.entidade(cursoId).getNomeBreve(), formato, dados);
    }

    private static ResponseEntity<byte[]> arquivo(String nome, String formato, byte[] dados) {
        String seguro = nome.replaceAll("[^A-Za-z0-9._-]", "_");
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(seguro + "." + formato).build().toString())
                .contentType("xml".equals(formato) ? MediaType.APPLICATION_XML : MediaType.APPLICATION_JSON)
                .body(dados);
    }
}
