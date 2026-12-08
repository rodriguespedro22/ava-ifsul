package br.edu.ifsul.apnp.dto.matricula;

import br.edu.ifsul.apnp.entity.Matricula;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import java.time.LocalDateTime;

public record ParticipanteResponse(
        Long matriculaId,
        Long usuarioId,
        String nomeCompleto,
        String email,
        PapelCurso papel,
        LocalDateTime ultimoAcessoAoCurso) {

    public static ParticipanteResponse de(Matricula m) {
        return new ParticipanteResponse(m.getId(), m.getUsuario().getId(), m.getUsuario().nomeCompleto(),
                m.getUsuario().getEmail(), m.getPapel(), m.getUsuario().getUltimoAcesso());
    }
}
