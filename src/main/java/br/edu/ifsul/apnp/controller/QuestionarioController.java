package br.edu.ifsul.apnp.controller;

import br.edu.ifsul.apnp.dto.questionario.QuestaoRequest;
import br.edu.ifsul.apnp.dto.questionario.QuestaoResponse;
import br.edu.ifsul.apnp.dto.questionario.RespostaRequest;
import br.edu.ifsul.apnp.dto.questionario.ResumoResponse;
import br.edu.ifsul.apnp.dto.questionario.RevisaoResponse;
import br.edu.ifsul.apnp.dto.questionario.TentativaResponse;
import br.edu.ifsul.apnp.service.QuestionarioService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class QuestionarioController {

    private final QuestionarioService service;

    @GetMapping("/questionarios/{id}/questoes")
    public List<QuestaoResponse> questoes(@PathVariable Long id) {
        return service.listarQuestoes(id);
    }

    @PostMapping("/questionarios/{id}/questoes")
    @ResponseStatus(HttpStatus.CREATED)
    public QuestaoResponse criarQuestao(@PathVariable Long id, @Valid @RequestBody QuestaoRequest r) {
        return service.criarQuestao(id, r);
    }

    @PutMapping("/questoes/{id}")
    public QuestaoResponse atualizarQuestao(@PathVariable Long id, @Valid @RequestBody QuestaoRequest r) {
        return service.atualizarQuestao(id, r);
    }

    @DeleteMapping("/questoes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluirQuestao(@PathVariable Long id) {
        service.excluirQuestao(id);
    }

    @GetMapping("/questionarios/{id}/resumo")
    public ResumoResponse resumo(@PathVariable Long id) {
        return service.resumo(id);
    }

    @PostMapping("/questionarios/{id}/tentativas")
    public TentativaResponse iniciar(@PathVariable Long id) {
        return service.iniciar(id);
    }

    @PutMapping("/tentativas/{id}/respostas")
    public TentativaResponse responder(@PathVariable Long id, @Valid @RequestBody RespostaRequest r) {
        return service.responder(id, r);
    }

    @PostMapping("/tentativas/{id}/finalizar")
    public RevisaoResponse finalizar(@PathVariable Long id) {
        return service.finalizar(id);
    }

    @GetMapping("/tentativas/{id}/revisao")
    public RevisaoResponse revisao(@PathVariable Long id) {
        return service.revisao(id);
    }
}
