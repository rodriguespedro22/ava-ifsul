package br.edu.ifsul.apnp.dto.atividade;

import java.time.LocalDateTime;
import java.util.Map;

public record AtividadeResponse(
        Long id,
        Long secaoId,
        Long cursoId,
        String tipo,
        String titulo,
        String descricaoHtml,
        boolean visivel,
        LocalDateTime disponivelDe,
        LocalDateTime disponivelAte,
        boolean disponivel,
        RestricaoResponse restricao,
        String icone,
        Map<String, Object> detalhes) {
}
