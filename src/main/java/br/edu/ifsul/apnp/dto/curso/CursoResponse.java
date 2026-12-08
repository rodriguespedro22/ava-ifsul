package br.edu.ifsul.apnp.dto.curso;

import br.edu.ifsul.apnp.entity.Curso;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;

public record CursoResponse(
        Long id,
        String nomeCompleto,
        String nomeBreve,
        String categoria,
        List<String> trilha,
        String resumo,
        LocalDate dataInicio,
        LocalDate dataFim,
        boolean visivel,
        PapelCurso meuPapel,
        int progresso) {

    public static CursoResponse de(Curso c, PapelCurso meuPapel) {
        List<String> trilha = Arrays.stream(c.getCategoria().split("/")).map(String::trim).filter(s -> !s.isEmpty()).toList();
        return new CursoResponse(c.getId(), c.getNomeCompleto(), c.getNomeBreve(), c.getCategoria(), trilha,
                c.getResumo(), c.getDataInicio(), c.getDataFim(), c.isVisivel(), meuPapel, 0);
    }
}
