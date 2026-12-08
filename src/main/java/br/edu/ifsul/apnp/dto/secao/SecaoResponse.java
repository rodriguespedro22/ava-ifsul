package br.edu.ifsul.apnp.dto.secao;

import br.edu.ifsul.apnp.dto.atividade.AtividadeResponse;
import java.util.List;

public record SecaoResponse(Long id, int ordem, String titulo, String resumoHtml, boolean visivel,
                            List<AtividadeResponse> atividades) {
}
