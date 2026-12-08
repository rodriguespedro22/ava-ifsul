package br.edu.ifsul.apnp.repository;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

/** Garante que os índices declarados nas entidades chegam ao banco. */
@SpringBootTest
class IndicesBancoTest {

    @Autowired JdbcTemplate jdbc;

    private List<String> indices() {
        return jdbc.queryForList("select lower(index_name) from information_schema.indexes", String.class);
    }

    @Test
    void indicesDeConsultaExistem() {
        List<String> existentes = indices();
        for (String esperado : List.of("idx_atividades_secao_ordem", "idx_atividades_vencimento", "idx_atividades_fechamento",
                "idx_tentativas_questionario_aluno_estado")) {
            assertTrue(existentes.contains(esperado), "falta o índice " + esperado + " em " + existentes);
        }
    }
}
