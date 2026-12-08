package br.edu.ifsul.apnp.exception;

/** Recurso inexistente: HTTP 404. */
public class RecursoNaoEncontradoException extends RuntimeException {
    public RecursoNaoEncontradoException(String mensagem) {
        super(mensagem);
    }
}
