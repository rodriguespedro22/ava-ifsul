package br.edu.ifsul.apnp.dto.painel;

import java.time.LocalDateTime;

/** Item da linha do tempo ou do calendário do Painel. */
public record ItemLinhaDoTempo(Long atividadeId, Long cursoId, String cursoNome, String tipo, String titulo,
                               LocalDateTime data, String rotulo, String acao, boolean atrasado) {
}
