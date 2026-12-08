package br.edu.ifsul.apnp.repository;

import br.edu.ifsul.apnp.entity.Questao;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QuestaoRepository extends JpaRepository<Questao, Long> {

    List<Questao> findByQuestionarioIdOrderByOrdem(Long questionarioId);
}
