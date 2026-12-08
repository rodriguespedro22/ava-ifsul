package br.edu.ifsul.apnp.dto.painel;

import java.time.LocalDateTime;

/** Evento da faixa "Sua semana": abertura ou prazo de uma atividade, com o status do usuário. */
public record EventoSemana(Long atividadeId, String titulo, String tipo, Long cursoId, String cursoNome,
                           LocalDateTime quando, String marco, String status) {
}
