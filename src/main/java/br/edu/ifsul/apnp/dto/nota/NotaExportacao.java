package br.edu.ifsul.apnp.dto.nota;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record NotaExportacao(Long alunoId, String alunoNome, Long atividadeId, String atividadeTitulo, String tipo,
                             BigDecimal nota, BigDecimal notaMaxima, LocalDateTime avaliadoEm) {
}
