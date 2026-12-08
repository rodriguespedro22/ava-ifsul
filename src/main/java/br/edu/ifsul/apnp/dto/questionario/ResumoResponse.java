package br.edu.ifsul.apnp.dto.questionario;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record ResumoResponse(Integer tentativasPermitidas, long tentativasFeitas, BigDecimal melhorNota, BigDecimal notaMaxima,
                             int totalQuestoes, boolean podeTentar, String motivo, Long emAndamentoId, List<TentativaResumo> tentativas) {

    public record TentativaResumo(Long id, int numero, String estado, LocalDateTime iniciadaEm, LocalDateTime finalizadaEm, BigDecimal nota) {
    }
}
