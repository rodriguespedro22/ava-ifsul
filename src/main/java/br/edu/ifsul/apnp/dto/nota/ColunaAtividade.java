package br.edu.ifsul.apnp.dto.nota;

import java.math.BigDecimal;

public record ColunaAtividade(Long id, String titulo, String tipo, BigDecimal notaMaxima) {
}
