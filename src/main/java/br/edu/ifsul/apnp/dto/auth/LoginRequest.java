package br.edu.ifsul.apnp.dto.auth;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(@NotBlank(message = "Obrigatório") String username,
                           @NotBlank(message = "Obrigatório") String senha) {
}
