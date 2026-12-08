package br.edu.ifsul.apnp.dto.questionario;

import jakarta.validation.constraints.NotNull;

public record RespostaRequest(@NotNull(message = "Obrigatório") Long questaoId, Long alternativaId) {
}
