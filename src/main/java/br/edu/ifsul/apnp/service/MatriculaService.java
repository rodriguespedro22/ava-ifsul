package br.edu.ifsul.apnp.service;

import br.edu.ifsul.apnp.dto.matricula.MatriculaRequest;
import br.edu.ifsul.apnp.dto.matricula.MatriculaResponse;
import br.edu.ifsul.apnp.dto.matricula.ParticipanteResponse;
import br.edu.ifsul.apnp.entity.Curso;
import br.edu.ifsul.apnp.entity.Matricula;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import br.edu.ifsul.apnp.exception.RecursoNaoEncontradoException;
import br.edu.ifsul.apnp.exception.RegraDeNegocioException;
import br.edu.ifsul.apnp.repository.MatriculaRepository;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class MatriculaService {

    private final MatriculaRepository matriculas;
    private final CursoService cursos;
    private final UsuarioService usuarios;
    private final ControleAcesso acesso;

    public MatriculaResponse matricular(Long cursoId, MatriculaRequest r) {
        Curso curso = cursos.entidade(cursoId);
        acesso.exigirProfessorDoCurso(cursoId);
        Usuario usuario = usuarios.entidade(r.usuarioId());
        if (matriculas.findByCursoIdAndUsuarioId(cursoId, usuario.getId()).isPresent()) {
            throw new RegraDeNegocioException("Usuário já está inscrito neste curso");
        }
        Matricula m = matriculas.save(new Matricula(usuario, curso, r.papel()));
        curso.getMatriculas().add(m);
        usuario.getMatriculas().add(m);
        return MatriculaResponse.de(m);
    }

    public MatriculaResponse alterarPapel(Long matriculaId, PapelCurso papel) {
        Matricula m = entidade(matriculaId);
        acesso.exigirProfessorDoCurso(m.getCurso().getId());
        if (m.getPapel() == PapelCurso.PROFESSOR && papel != PapelCurso.PROFESSOR) {
            garantirOutroProfessor(m);
        }
        m.setPapel(papel);
        return MatriculaResponse.de(m);
    }

    public void remover(Long matriculaId) {
        Matricula m = entidade(matriculaId);
        acesso.exigirProfessorDoCurso(m.getCurso().getId());
        if (m.getPapel() == PapelCurso.PROFESSOR) {
            garantirOutroProfessor(m);
        }
        m.getUsuario().getMatriculas().remove(m);
        m.getCurso().getMatriculas().remove(m);
        matriculas.delete(m);
    }

    @Transactional(readOnly = true)
    public List<ParticipanteResponse> participantes(Long cursoId, PapelCurso papel, String busca) {
        cursos.entidade(cursoId);
        acesso.exigirMatriculado(cursoId);
        String termo = busca == null ? "" : busca.trim().toLowerCase(Locale.ROOT);
        return matriculas.findByCursoId(cursoId).stream()
                .filter(m -> papel == null || m.getPapel() == papel)
                .filter(m -> termo.isEmpty() || m.getUsuario().nomeCompleto().toLowerCase(Locale.ROOT).contains(termo)
                        || m.getUsuario().getEmail().toLowerCase(Locale.ROOT).contains(termo))
                .map(ParticipanteResponse::de)
                .sorted(Comparator.comparing(ParticipanteResponse::nomeCompleto))
                .toList();
    }

    private void garantirOutroProfessor(Matricula m) {
        if (matriculas.countByCursoIdAndPapel(m.getCurso().getId(), PapelCurso.PROFESSOR) <= 1) {
            throw new RegraDeNegocioException("O curso precisa ter pelo menos um professor");
        }
    }

    private Matricula entidade(Long id) {
        return matriculas.findById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Inscrição não encontrada"));
    }
}
