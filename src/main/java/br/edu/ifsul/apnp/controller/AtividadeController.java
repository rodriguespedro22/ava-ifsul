package br.edu.ifsul.apnp.controller;

import br.edu.ifsul.apnp.dto.atividade.AtividadeRequest;
import br.edu.ifsul.apnp.dto.atividade.AtividadeResponse;
import br.edu.ifsul.apnp.service.AtividadeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AtividadeController {

    private final AtividadeService service;

    @PostMapping("/secoes/{secaoId}/atividades")
    @ResponseStatus(HttpStatus.CREATED)
    public AtividadeResponse criar(@PathVariable Long secaoId, @Valid @RequestBody AtividadeRequest r) {
        return service.criar(secaoId, r);
    }

    @GetMapping("/atividades/{id}")
    public AtividadeResponse buscar(@PathVariable Long id) {
        return service.buscar(id);
    }

    @PutMapping("/atividades/{id}")
    public AtividadeResponse atualizar(@PathVariable Long id, @Valid @RequestBody AtividadeRequest r) {
        return service.atualizar(id, r);
    }

    @PutMapping("/atividades/{id}/visibilidade")
    public AtividadeResponse visibilidade(@PathVariable Long id, @RequestParam boolean visivel) {
        return service.visibilidade(id, visivel);
    }

    @PutMapping("/atividades/{id}/mover")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void mover(@PathVariable Long id, @RequestParam Long secaoId, @RequestParam int ordem) {
        service.mover(id, secaoId, ordem);
    }

    @DeleteMapping("/atividades/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        service.excluir(id);
    }
}
