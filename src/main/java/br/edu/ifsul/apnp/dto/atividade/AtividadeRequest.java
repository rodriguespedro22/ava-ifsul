package br.edu.ifsul.apnp.dto.atividade;

import br.edu.ifsul.apnp.entity.enums.TipoForum;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import lombok.Builder;

/**
 * DTO único para todos os tipos de atividade. "tipo" escolhe a subclasse; os campos que
 * não se aplicam ao tipo são ignorados. Obrigatórios por tipo são verificados no service.
 */
@Builder
public record AtividadeRequest(
        @NotBlank(message = "Obrigatório") String tipo,
        @NotBlank(message = "Obrigatório") @Size(max = 255) String titulo,
        String descricaoHtml,
        Boolean visivel,
        LocalDateTime disponivelDe,
        LocalDateTime disponivelAte,
        Integer ordem,
        String url,
        Long arquivoId,
        TipoForum tipoForum,
        LocalDateTime abertura,
        LocalDateTime vencimento,
        LocalDateTime dataLimite,
        BigDecimal notaMaxima,
        Boolean permiteTexto,
        Boolean permiteArquivo,
        LocalDateTime fechamento,
        Integer tempoLimiteMin,
        Integer tentativasPermitidas) {
}
