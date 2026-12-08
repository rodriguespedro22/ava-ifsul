package br.edu.ifsul.apnp.repository;

import br.edu.ifsul.apnp.entity.Tentativa;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TentativaRepository extends JpaRepository<Tentativa, Long> {

    long countByQuestionarioIdAndAlunoId(Long questionarioId, Long alunoId);

    List<Tentativa> findByQuestionarioIdAndAlunoIdOrderByNumero(Long questionarioId, Long alunoId);

    List<Tentativa> findByQuestionarioId(Long questionarioId);
}
