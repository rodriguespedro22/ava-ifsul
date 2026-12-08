package br.edu.ifsul.apnp.repository;

import br.edu.ifsul.apnp.entity.Curso;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CursoRepository extends JpaRepository<Curso, Long> {

    boolean existsByNomeBreve(String nomeBreve);

    boolean existsByNomeBreveAndIdNot(String nomeBreve, Long id);
}
