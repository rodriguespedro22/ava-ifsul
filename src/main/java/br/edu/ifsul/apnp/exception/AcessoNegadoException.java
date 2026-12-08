package br.edu.ifsul.apnp.exception;

/** Usuário sem permissão: HTTP 403. */
public class AcessoNegadoException extends RuntimeException {
    public AcessoNegadoException(String mensagem) {
        super(mensagem);
    }
}
