package br.edu.ifsul.apnp.dto.envio;

import java.util.List;

public record EnvioRequest(String texto, List<Long> arquivoIds, boolean enviarParaAvaliacao) {
}
