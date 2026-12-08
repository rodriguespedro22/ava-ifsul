package br.edu.ifsul.apnp.dto.questionario;

import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.constraints.NotBlank;

/** "correta" fica null (e some do JSON) quando o aluno está fazendo a tentativa. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record AlternativaDto(Long id, @NotBlank(message = "Obrigatório") String texto, Boolean correta) {
}
