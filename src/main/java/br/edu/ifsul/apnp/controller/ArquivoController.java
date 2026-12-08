package br.edu.ifsul.apnp.controller;

import br.edu.ifsul.apnp.dto.arquivo.ArquivoResponse;
import br.edu.ifsul.apnp.entity.ArquivoArmazenado;
import br.edu.ifsul.apnp.service.ArquivoService;
import java.nio.charset.StandardCharsets;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/arquivos")
@RequiredArgsConstructor
public class ArquivoController {

    private final ArquivoService service;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ArquivoResponse enviar(@RequestParam(value = "arquivo", required = false) MultipartFile arquivo) {
        return service.salvar(arquivo);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Resource> baixar(@PathVariable Long id) {
        ArquivoArmazenado a = service.paraDownload(id);
        ContentDisposition disposicao = ContentDisposition.attachment()
                .filename(a.getNomeOriginal(), StandardCharsets.UTF_8).build();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, disposicao.toString())
                .contentType(MediaType.parseMediaType(a.getTipoMime()))
                .contentLength(a.getTamanho())
                .body(service.conteudo(a));
    }
}
