package br.edu.ifsul.apnp.support;

import br.edu.ifsul.apnp.dto.atividade.AtividadeRequest;
import br.edu.ifsul.apnp.dto.curso.CursoRequest;
import br.edu.ifsul.apnp.dto.matricula.MatriculaRequest;
import br.edu.ifsul.apnp.dto.secao.SecaoRequest;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import br.edu.ifsul.apnp.entity.enums.PapelGlobal;
import br.edu.ifsul.apnp.service.AtividadeService;
import br.edu.ifsul.apnp.service.CursoService;
import br.edu.ifsul.apnp.service.MatriculaService;
import br.edu.ifsul.apnp.service.SecaoService;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;
import org.springframework.stereotype.Component;

/** Monta um curso com professor e seção para os testes de service. Deixa a sessão como o professor. */
@Component
public class CenarioCurso {

    private final DadosTeste dados;
    private final CursoService cursos;
    private final MatriculaService matriculas;
    private final SecaoService secoes;
    private final AtividadeService atividades;

    public Usuario prof;
    public Long cursoId;
    public String nomeBreve;
    public Long secaoId;

    public CenarioCurso(DadosTeste dados, CursoService cursos, MatriculaService matriculas, SecaoService secoes,
                        AtividadeService atividades) {
        this.dados = dados;
        this.cursos = cursos;
        this.matriculas = matriculas;
        this.secoes = secoes;
        this.atividades = atividades;
    }

    public CenarioCurso montar() {
        Sessao.como(dados.usuario("admin", PapelGlobal.ADMIN));
        nomeBreve = "C-" + UUID.randomUUID().toString().substring(0, 6);
        cursoId = cursos.criar(new CursoRequest("Curso de Teste", nomeBreve, "Campus", null, null, null, true)).id();
        prof = dados.usuario("prof", PapelGlobal.USUARIO);
        matriculas.matricular(cursoId, new MatriculaRequest(prof.getId(), PapelCurso.PROFESSOR));
        Sessao.como(prof);
        secaoId = secoes.criar(cursoId, new SecaoRequest("Semana 1", null, true)).id();
        return this;
    }

    public Usuario aluno(String nome) {
        Usuario a = dados.usuario(nome, PapelGlobal.USUARIO);
        Sessao.como(prof);
        matriculas.matricular(cursoId, new MatriculaRequest(a.getId(), PapelCurso.ALUNO));
        return a;
    }

    public Long tarefa(String titulo, LocalDateTime vencimento) {
        Sessao.como(prof);
        return atividades.criar(secaoId, AtividadeRequest.builder().tipo("TAREFA").titulo(titulo).visivel(true)
                .vencimento(vencimento).notaMaxima(new BigDecimal("10")).build()).id();
    }

    public Long questionario(String titulo, LocalDateTime fechamento) {
        Sessao.como(prof);
        return atividades.criar(secaoId, AtividadeRequest.builder().tipo("QUESTIONARIO").titulo(titulo).visivel(true)
                .fechamento(fechamento).tentativasPermitidas(3).notaMaxima(new BigDecimal("10")).build()).id();
    }
}
