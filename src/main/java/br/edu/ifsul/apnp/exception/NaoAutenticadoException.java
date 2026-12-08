package br.edu.ifsul.apnp.exception;

/** Sem sessão ou credenciais inválidas: HTTP 401. */
public class NaoAutenticadoException extends RuntimeException {
    public NaoAutenticadoException(String mensagem) {
        super(mensagem);
    }
}
