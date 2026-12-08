package br.edu.ifsul.apnp.dto.usuario;

import br.edu.ifsul.apnp.entity.enums.PapelGlobal;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Dados de cadastro/edição. A senha é obrigatória só na criação (verificado no service). */
public record UsuarioRequest(
        @NotBlank(message = "Obrigatório")
        @Size(max = 100, message = "Máximo de 100 caracteres")
        @Pattern(regexp = "[a-z0-9._@-]+", message = "Use apenas letras minúsculas, números, ponto, hífen ou @")
        String username,
        @NotBlank(message = "Obrigatório") @Email(message = "Endereço de email inválido") String email,
        String senha,
        @NotBlank(message = "Obrigatório") @Size(max = 100) String nome,
        @NotBlank(message = "Obrigatório") @Size(max = 100) String sobrenome,
        @Size(max = 120) String cidade,
        PapelGlobal papelGlobal,
        Boolean ativo) {
}
