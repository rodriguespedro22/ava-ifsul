package br.edu.ifsul.apnp.repository;

import br.edu.ifsul.apnp.entity.Secao;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SecaoRepository extends JpaRepository<Secao, Long> {

    List<Secao> findByCursoIdOrderByOrdem(Long cursoId);
}
