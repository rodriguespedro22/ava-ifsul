package br.edu.ifsul.apnp.dto.questionario;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record RevisaoResponse(Long tentativaId, Long questionarioId, int numero, LocalDateTime iniciadaEm, LocalDateTime finalizadaEm,
                              BigDecimal nota, BigDecimal notaMaxima, BigDecimal pontos, BigDecimal pontosMaximos,
                              List<QuestaoRevisao> questoes) {

    public record QuestaoRevisao(Long questaoId, String enunciado, BigDecimal valor, Long alternativaMarcadaId,
                                 boolean acertou, List<AlternativaDto> alternativas) {
    }
}
