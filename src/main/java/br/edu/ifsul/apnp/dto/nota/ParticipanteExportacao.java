package br.edu.ifsul.apnp.dto.nota;

import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import java.time.LocalDateTime;

/** Participante exportado: sem e-mail, para não expor dados de contato. */
public record ParticipanteExportacao(Long usuarioId, String nomeCompleto, PapelCurso papel, LocalDateTime ultimoAcesso) {
}
