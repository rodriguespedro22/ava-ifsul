package br.edu.ifsul.apnp.dto.envio;

import java.time.LocalDateTime;

/** Tabela "Status de envio" da página da tarefa, com os textos do Moodle. */
public record StatusEnvioResponse(
        String statusEnvio,
        String statusAvaliacao,
        String tempoRestante,
        LocalDateTime ultimaModificacao,
        EnvioResponse envio,
        boolean podeEditar,
        boolean aceitandoEnvios) {
}
