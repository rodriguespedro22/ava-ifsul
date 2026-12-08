package br.edu.ifsul.apnp.dto.envio;

import br.edu.ifsul.apnp.dto.arquivo.ArquivoResponse;
import br.edu.ifsul.apnp.entity.enums.StatusEnvio;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/** Envio de um aluno. Na lista do professor, alunos sem envio aparecem com id nulo. */
public record EnvioResponse(
        Long id,
        Long alunoId,
        String alunoNome,
        String alunoEmail,
        String texto,
        List<ArquivoResponse> arquivos,
        StatusEnvio status,
        LocalDateTime enviadoEm,
        LocalDateTime atualizadoEm,
        boolean atrasado,
        BigDecimal nota,
        String feedback,
        String avaliadoPorNome,
        LocalDateTime avaliadoEm) {
}
