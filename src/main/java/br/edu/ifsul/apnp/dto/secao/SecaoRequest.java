package br.edu.ifsul.apnp.dto.secao;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SecaoRequest(@NotBlank(message = "Obrigatório") @Size(max = 255) String titulo,
                           String resumoHtml,
                           Boolean visivel) {
}
