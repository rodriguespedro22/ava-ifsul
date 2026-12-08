package br.edu.ifsul.apnp.controller;

import br.edu.ifsul.apnp.dto.forum.DiscussaoDetalhe;
import br.edu.ifsul.apnp.dto.forum.DiscussaoRequest;
import br.edu.ifsul.apnp.dto.forum.DiscussaoResumo;
import br.edu.ifsul.apnp.dto.forum.RespostaForumRequest;
import br.edu.ifsul.apnp.service.ForumService;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ForumController {

    private final ForumService service;

    @GetMapping("/foruns/{id}/discussoes")
    public List<DiscussaoResumo> listar(@PathVariable Long id) {
        return service.listar(id);
    }

    @PostMapping("/foruns/{id}/discussoes")
    @ResponseStatus(HttpStatus.CREATED)
    public DiscussaoDetalhe criar(@PathVariable Long id, @RequestBody DiscussaoRequest r) {
        return service.criarDiscussao(id, r);
    }

    @GetMapping("/discussoes/{id}")
    public DiscussaoDetalhe ver(@PathVariable Long id) {
        return service.ver(id);
    }

    @DeleteMapping("/discussoes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        service.excluir(id);
    }

    @PostMapping("/discussoes/{id}/respostas")
    public DiscussaoDetalhe responder(@PathVariable Long id, @RequestBody RespostaForumRequest r) {
        return service.responder(id, r);
    }
}
