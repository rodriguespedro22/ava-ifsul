package br.edu.ifsul.apnp;

import static org.assertj.core.api.Assertions.assertThat;

import br.edu.ifsul.apnp.repository.CursoRepository;
import br.edu.ifsul.apnp.repository.DiscussaoRepository;
import br.edu.ifsul.apnp.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
        "app.seed=true",
        "spring.datasource.url=jdbc:h2:mem:seedtest;DB_CLOSE_DELAY=-1"})
class SeedDadosTest {

    @Autowired CursoRepository cursos;
    @Autowired UsuarioRepository usuarios;
    @Autowired DiscussaoRepository discussoes;

    @Test
    void seedCriaCursosContasEAvisosSemErro() {
        assertThat(cursos.count()).isEqualTo(2);
        assertThat(usuarios.findByUsername("aluno1")).isPresent();
        assertThat(usuarios.findByUsername("admin")).isPresent();
        assertThat(discussoes.count()).isGreaterThanOrEqualTo(2);
    }
}
