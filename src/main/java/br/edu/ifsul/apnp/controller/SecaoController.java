package br.edu.ifsul.apnp.controller;

import br.edu.ifsul.apnp.dto.secao.SecaoRequest;
import br.edu.ifsul.apnp.dto.secao.SecaoResponse;
import br.edu.ifsul.apnp.service.AtividadeService;
import br.edu.ifsul.apnp.service.SecaoService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class SecaoController {

    private final SecaoService secoes;
    private final AtividadeService atividades;

    @GetMapping("/cursos/{cursoId}/conteudo")
    public List<SecaoResponse> conteudo(@PathVariable Long cursoId) {
        return atividades.conteudo(cursoId);
    }

    @PostMapping("/cursos/{cursoId}/secoes")
    @ResponseStatus(HttpStatus.CREATED)
    public SecaoResponse criar(@PathVariable Long cursoId, @Valid @RequestBody SecaoRequest r) {
        return secoes.criar(cursoId, r);
    }

    @PutMapping("/secoes/{id}")
    public SecaoResponse atualizar(@PathVariable Long id, @Valid @RequestBody SecaoRequest r) {
        return secoes.atualizar(id, r);
    }

    @PutMapping("/secoes/{id}/mover")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void mover(@PathVariable Long id, @RequestParam String direcao) {
        secoes.mover(id, direcao);
    }

    @DeleteMapping("/secoes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        secoes.excluir(id);
    }
}
