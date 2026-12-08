package br.edu.ifsul.apnp.dto.forum;

import java.util.List;

/** Tópico com todas as mensagens em ordem cronológica e o que o usuário atual pode fazer. */
public record DiscussaoDetalhe(Long id, Long forumId, String forum, Long cursoId, String assunto, List<PostResponse> posts,
                               boolean podeExcluir) {
}
