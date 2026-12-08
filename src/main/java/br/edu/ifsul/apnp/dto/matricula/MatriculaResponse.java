package br.edu.ifsul.apnp.dto.matricula;

import br.edu.ifsul.apnp.entity.Matricula;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import java.time.LocalDateTime;

public record MatriculaResponse(Long id, Long usuarioId, Long cursoId, PapelCurso papel, LocalDateTime dataMatricula) {

    public static MatriculaResponse de(Matricula m) {
        return new MatriculaResponse(m.getId(), m.getUsuario().getId(), m.getCurso().getId(), m.getPapel(),
                m.getDataMatricula());
    }
}
