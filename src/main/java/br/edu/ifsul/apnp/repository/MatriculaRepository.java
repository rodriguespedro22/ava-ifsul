package br.edu.ifsul.apnp.repository;

import br.edu.ifsul.apnp.entity.Matricula;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MatriculaRepository extends JpaRepository<Matricula, Long> {

    Optional<Matricula> findByCursoIdAndUsuarioId(Long cursoId, Long usuarioId);

    List<Matricula> findByCursoId(Long cursoId);

    List<Matricula> findByUsuarioId(Long usuarioId);

    long countByCursoIdAndPapel(Long cursoId, PapelCurso papel);

    List<Matricula> findByUsuarioIdAndPapel(Long usuarioId, PapelCurso papel);
}
