package br.edu.ifsul.apnp.dto.painel;

import java.math.BigDecimal;

/**
 * Progresso do usuário em uma disciplina. Para aluno: atividades concluídas, total e média das notas obtidas
 * (null se não há nenhuma). Para professor: envios corrigidos, envios recebidos e média das notas lançadas.
 */
public record ProgressoDisciplina(Long cursoId, String nome, String professor, int concluidas, int total, BigDecimal media) {
}
