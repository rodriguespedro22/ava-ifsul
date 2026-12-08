package br.edu.ifsul.apnp.dto.forum;

import java.time.LocalDateTime;

/** Linha da tabela de tópicos do fórum. */
public record DiscussaoResumo(Long id, String assunto, String autor, String iniciais, LocalDateTime criadaEm,
                              int respostas, String ultimoAutor, LocalDateTime ultimaMensagem) {
}
