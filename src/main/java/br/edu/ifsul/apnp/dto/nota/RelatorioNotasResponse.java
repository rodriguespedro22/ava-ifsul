package br.edu.ifsul.apnp.dto.nota;

import java.math.BigDecimal;
import java.util.List;

public record RelatorioNotasResponse(List<ColunaAtividade> colunas, List<LinhaNotaAluno> linhas, BigDecimal totalMaximo) {
}
