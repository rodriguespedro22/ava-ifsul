package br.edu.ifsul.apnp.dto.forum;

/** Novo tópico: assunto e mensagem em texto puro (o servidor escapa o HTML). */
public record DiscussaoRequest(String assunto, String mensagem) {
}
