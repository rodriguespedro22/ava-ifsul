package br.edu.ifsul.apnp.exception;

import java.util.Map;
import lombok.Getter;

/** Dados de entrada inválidos detectados no service: HTTP 400 com os campos. */
@Getter
public class DadosInvalidosException extends RuntimeException {

    private final Map<String, String> campos;

    public DadosInvalidosException(String mensagem, Map<String, String> campos) {
        super(mensagem);
        this.campos = campos;
    }

    public DadosInvalidosException(String campo, String mensagem) {
        this(mensagem, Map.of(campo, mensagem));
    }
}
