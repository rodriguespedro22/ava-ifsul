package br.edu.ifsul.apnp.dto.forum;

import java.time.LocalDateTime;

/** Uma mensagem do tópico (a primeira é a do autor da discussão). */
public record PostResponse(Long id, Long autorId, String autor, String iniciais, LocalDateTime criadaEm, String mensagemHtml) {
}
