package br.edu.ifsul.apnp.dto.usuario;

import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.PapelGlobal;
import java.time.LocalDateTime;

public record UsuarioResponse(
        Long id,
        String username,
        String email,
        String nome,
        String sobrenome,
        String nomeCompleto,
        String cidade,
        PapelGlobal papelGlobal,
        boolean ativo,
        LocalDateTime ultimoAcesso) {

    public static UsuarioResponse de(Usuario u) {
        return new UsuarioResponse(u.getId(), u.getUsername(), u.getEmail(), u.getNome(), u.getSobrenome(),
                u.nomeCompleto(), u.getCidade(), u.getPapelGlobal(), u.isAtivo(), u.getUltimoAcesso());
    }
}
