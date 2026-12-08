package br.edu.ifsul.apnp.repository;

import br.edu.ifsul.apnp.entity.Envio;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EnvioRepository extends JpaRepository<Envio, Long> {

    Optional<Envio> findByTarefaIdAndAlunoId(Long tarefaId, Long alunoId);

    List<Envio> findByTarefaId(Long tarefaId);

    List<Envio> findByAlunoId(Long alunoId);

    boolean existsByAlunoIdAndNotaIsNotNull(Long alunoId);
}
