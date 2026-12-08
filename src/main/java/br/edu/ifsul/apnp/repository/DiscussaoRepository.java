package br.edu.ifsul.apnp.repository;

import br.edu.ifsul.apnp.entity.Discussao;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DiscussaoRepository extends JpaRepository<Discussao, Long> {

    List<Discussao> findByForumIdOrderByCriadaEmDesc(Long forumId);
}
