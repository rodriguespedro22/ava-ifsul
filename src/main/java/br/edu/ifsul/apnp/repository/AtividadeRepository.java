package br.edu.ifsul.apnp.repository;

import br.edu.ifsul.apnp.entity.Atividade;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AtividadeRepository extends JpaRepository<Atividade, Long> {

    List<Atividade> findBySecaoIdOrderByOrdem(Long secaoId);

    List<Atividade> findBySecaoCursoId(Long cursoId);
}
