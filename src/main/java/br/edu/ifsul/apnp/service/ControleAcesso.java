package br.edu.ifsul.apnp.service;

import br.edu.ifsul.apnp.entity.Matricula;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import br.edu.ifsul.apnp.entity.enums.PapelGlobal;
import br.edu.ifsul.apnp.exception.AcessoNegadoException;
import br.edu.ifsul.apnp.exception.NaoAutenticadoException;
import br.edu.ifsul.apnp.repository.MatriculaRepository;
import br.edu.ifsul.apnp.repository.UsuarioRepository;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/**
 * Descobre quem está logado (atributo "usuarioId" da sessão HTTP) e verifica perfis.
 * Admin vale como professor em qualquer curso; professor e aluno vêm da matrícula, como no Moodle.
 */
@Component
@RequiredArgsConstructor
public class ControleAcesso {

    public static final String ATRIBUTO_SESSAO = "usuarioId";

    private final UsuarioRepository usuarios;
    private final MatriculaRepository matriculas;

    public Long idAtual() {
        if (!(RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes atributos)) {
            throw new NaoAutenticadoException("Você precisa entrar no sistema");
        }
        HttpSession sessao = atributos.getRequest().getSession(false);
        Object id = sessao == null ? null : sessao.getAttribute(ATRIBUTO_SESSAO);
        if (id == null) {
            throw new NaoAutenticadoException("Você precisa entrar no sistema");
        }
        return (Long) id;
    }

    public Usuario atual() {
        return usuarios.findById(idAtual())
                .filter(Usuario::isAtivo)
                .orElseThrow(() -> new NaoAutenticadoException("Você precisa entrar no sistema"));
    }

    public boolean ehAdmin() {
        return atual().getPapelGlobal() == PapelGlobal.ADMIN;
    }

    public void exigirAdmin() {
        if (!ehAdmin()) {
            throw new AcessoNegadoException("Acesso negado: apenas administradores");
        }
    }

    /** Papel do usuário atual no curso; null se não estiver inscrito. Admin conta como PROFESSOR. */
    public PapelCurso papelNoCurso(Long cursoId) {
        Usuario u = atual();
        if (u.getPapelGlobal() == PapelGlobal.ADMIN) {
            return PapelCurso.PROFESSOR;
        }
        return matriculas.findByCursoIdAndUsuarioId(cursoId, u.getId()).map(Matricula::getPapel).orElse(null);
    }

    public PapelCurso exigirMatriculado(Long cursoId) {
        PapelCurso papel = papelNoCurso(cursoId);
        if (papel == null) {
            throw new AcessoNegadoException("Você não está inscrito neste curso");
        }
        return papel;
    }

    public void exigirProfessorDoCurso(Long cursoId) {
        if (papelNoCurso(cursoId) != PapelCurso.PROFESSOR) {
            throw new AcessoNegadoException("Acesso negado: apenas professores do curso");
        }
    }

    public boolean ehProfessorDoCurso(Long cursoId) {
        return papelNoCurso(cursoId) == PapelCurso.PROFESSOR;
    }

    /** Admin, ou quem é professor em pelo menos um curso (precisa buscar usuários para inscrever). */
    public void exigirAdminOuProfessor() {
        Usuario u = atual();
        if (u.getPapelGlobal() != PapelGlobal.ADMIN
                && matriculas.findByUsuarioIdAndPapel(u.getId(), PapelCurso.PROFESSOR).isEmpty()) {
            throw new AcessoNegadoException("Acesso negado: apenas administradores e professores");
        }
    }
}
