package br.edu.ifsul.apnp.dto.questionario;

import br.edu.ifsul.apnp.entity.enums.TipoQuestao;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

public record QuestaoRequest(
        @NotBlank(message = "Obrigatório") String enunciado,
        @NotNull(message = "Obrigatório") TipoQuestao tipo,
        @NotNull(message = "Obrigatório") @DecimalMin(value = "0.01", message = "O valor deve ser maior que zero") BigDecimal valor,
        @Size(min = 2, message = "Informe pelo menos 2 alternativas") List<@Valid AlternativaDto> alternativas) {
}
