package br.edu.ifsul.apnp.dto.questionario;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/** Tentativa em andamento: questões sem gabarito + respostas já salvas (questaoId → alternativaId). */
public record TentativaResponse(Long id, int numero, LocalDateTime iniciadaEm, LocalDateTime prazoFinal,
                                List<QuestaoResponse> questoes, Map<Long, Long> respostas) {
}
