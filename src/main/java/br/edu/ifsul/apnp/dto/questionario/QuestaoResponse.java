package br.edu.ifsul.apnp.dto.questionario;

import br.edu.ifsul.apnp.entity.enums.TipoQuestao;
import java.math.BigDecimal;
import java.util.List;

public record QuestaoResponse(Long id, int ordem, String enunciado, TipoQuestao tipo, BigDecimal valor, List<AlternativaDto> alternativas) {
}
