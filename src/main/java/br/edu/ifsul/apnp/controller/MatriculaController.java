package br.edu.ifsul.apnp.controller;

import br.edu.ifsul.apnp.dto.matricula.MatriculaRequest;
import br.edu.ifsul.apnp.dto.matricula.MatriculaResponse;
import br.edu.ifsul.apnp.dto.matricula.ParticipanteResponse;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import br.edu.ifsul.apnp.service.MatriculaService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class MatriculaController {

    private final MatriculaService service;

    @GetMapping("/cursos/{cursoId}/participantes")
    public List<ParticipanteResponse> participantes(@PathVariable Long cursoId,
                                                    @RequestParam(required = false) PapelCurso papel,
                                                    @RequestParam(required = false) String busca) {
        return service.participantes(cursoId, papel, busca);
    }

    @PostMapping("/cursos/{cursoId}/matriculas")
    @ResponseStatus(HttpStatus.CREATED)
    public MatriculaResponse matricular(@PathVariable Long cursoId, @Valid @RequestBody MatriculaRequest r) {
        return service.matricular(cursoId, r);
    }

    @PutMapping("/matriculas/{id}")
    public MatriculaResponse alterarPapel(@PathVariable Long id, @RequestParam PapelCurso papel) {
        return service.alterarPapel(id, papel);
    }

    @DeleteMapping("/matriculas/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remover(@PathVariable Long id) {
        service.remover(id);
    }
}
