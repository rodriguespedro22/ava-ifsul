package br.edu.ifsul.apnp.controller;

import br.edu.ifsul.apnp.dto.envio.AvaliacaoRequest;
import br.edu.ifsul.apnp.dto.envio.EnvioRequest;
import br.edu.ifsul.apnp.dto.envio.EnvioResponse;
import br.edu.ifsul.apnp.dto.envio.StatusEnvioResponse;
import br.edu.ifsul.apnp.service.EnvioService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class EnvioController {

    private final EnvioService service;

    @GetMapping("/tarefas/{id}/meu-status")
    public StatusEnvioResponse meuStatus(@PathVariable Long id) {
        return service.meuStatus(id);
    }

    @PutMapping("/tarefas/{id}/meu-envio")
    public EnvioResponse salvar(@PathVariable Long id, @RequestBody EnvioRequest r) {
        return service.salvarMeuEnvio(id, r);
    }

    @GetMapping("/tarefas/{id}/envios")
    public List<EnvioResponse> listar(@PathVariable Long id) {
        return service.listarDaTarefa(id);
    }

    @PutMapping("/envios/{id}/avaliacao")
    public EnvioResponse avaliar(@PathVariable Long id, @Valid @RequestBody AvaliacaoRequest r) {
        return service.avaliar(id, r);
    }

    @PutMapping("/tarefas/{tarefaId}/alunos/{alunoId}/avaliacao")
    public EnvioResponse avaliarAluno(@PathVariable Long tarefaId, @PathVariable Long alunoId,
                                      @Valid @RequestBody AvaliacaoRequest r) {
        return service.avaliarAluno(tarefaId, alunoId, r);
    }
}
