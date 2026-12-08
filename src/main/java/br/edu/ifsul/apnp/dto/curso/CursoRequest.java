package br.edu.ifsul.apnp.dto.curso;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record CursoRequest(
        @NotBlank(message = "Obrigatório") @Size(max = 254) String nomeCompleto,
        @NotBlank(message = "Obrigatório") @Size(max = 100, message = "Máximo de 100 caracteres") String nomeBreve,
        @NotBlank(message = "Obrigatório") @Size(max = 255) String categoria,
        String resumo,
        LocalDate dataInicio,
        LocalDate dataFim,
        Boolean visivel) {
}
