package br.edu.ifsul.apnp.dto.matricula;

import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import jakarta.validation.constraints.NotNull;

public record MatriculaRequest(@NotNull(message = "Obrigatório") Long usuarioId,
                               @NotNull(message = "Obrigatório") PapelCurso papel) {
}
