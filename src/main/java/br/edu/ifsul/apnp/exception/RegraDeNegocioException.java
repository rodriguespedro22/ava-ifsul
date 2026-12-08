package br.edu.ifsul.apnp.exception;

/** Regra de negócio violada: HTTP 409. */
public class RegraDeNegocioException extends RuntimeException {
    public RegraDeNegocioException(String mensagem) {
        super(mensagem);
    }
}
