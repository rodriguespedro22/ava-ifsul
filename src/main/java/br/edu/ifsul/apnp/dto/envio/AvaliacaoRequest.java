package br.edu.ifsul.apnp.dto.envio;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record AvaliacaoRequest(@NotNull(message = "Informe a nota") @DecimalMin(value = "0", message = "A nota não pode ser negativa") BigDecimal nota,
                               String feedback) {
}
