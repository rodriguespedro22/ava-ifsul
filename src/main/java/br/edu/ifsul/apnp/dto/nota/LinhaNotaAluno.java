package br.edu.ifsul.apnp.dto.nota;

import java.math.BigDecimal;
import java.util.Map;

public record LinhaNotaAluno(Long alunoId, String nome, String email, Map<Long, BigDecimal> notas,
                             Map<Long, String> feedbacks, BigDecimal total) {
}
