package br.edu.ifsul.apnp.service;

import br.edu.ifsul.apnp.dto.nota.ColunaAtividade;
import br.edu.ifsul.apnp.dto.nota.LinhaNotaAluno;
import br.edu.ifsul.apnp.dto.nota.NotaExportacao;
import br.edu.ifsul.apnp.dto.nota.RelatorioNotasResponse;
import br.edu.ifsul.apnp.entity.Atividade;
import br.edu.ifsul.apnp.entity.Curso;
import br.edu.ifsul.apnp.entity.Envio;
import br.edu.ifsul.apnp.entity.Matricula;
import br.edu.ifsul.apnp.entity.Questionario;
import br.edu.ifsul.apnp.entity.Secao;
import br.edu.ifsul.apnp.entity.Tarefa;
import br.edu.ifsul.apnp.entity.Tentativa;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.EstadoTentativa;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import br.edu.ifsul.apnp.repository.EnvioRepository;
import br.edu.ifsul.apnp.repository.MatriculaRepository;
import br.edu.ifsul.apnp.repository.TentativaRepository;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Relatório de notas: tarefas (nota do envio) e questionários (maior nota entre as tentativas). */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NotaService {

    private final CursoService cursos;
    private final MatriculaRepository matriculas;
    private final EnvioRepository envios;
    private final TentativaRepository tentativas;
    private final ControleAcesso acesso;

    public RelatorioNotasResponse relatorio(Long cursoId) {
        Curso curso = cursos.entidade(cursoId);
        PapelCurso papel = acesso.exigirMatriculado(cursoId);
        List<Atividade> avaliaveis = avaliaveis(curso, papel == PapelCurso.ALUNO);
        List<ColunaAtividade> colunas = avaliaveis.stream()
                .map(a -> new ColunaAtividade(a.getId(), a.getTitulo(), a.tipo(), notaMaxima(a))).toList();
        List<Usuario> alunos = alunosVisiveis(cursoId, papel);
        List<LinhaNotaAluno> linhas = new ArrayList<>();
        for (Usuario aluno : alunos) {
            Map<Long, BigDecimal> notas = new LinkedHashMap<>();
            Map<Long, String> feedbacks = new LinkedHashMap<>();
            for (Atividade a : avaliaveis) {
                nota(a, aluno.getId()).ifPresent(n -> notas.put(a.getId(), n.nota()));
                nota(a, aluno.getId()).map(NotaObtida::feedback).filter(Objects::nonNull)
                        .ifPresent(f -> feedbacks.put(a.getId(), f));
            }
            BigDecimal total = notas.values().stream().reduce(BigDecimal.ZERO, BigDecimal::add);
            linhas.add(new LinhaNotaAluno(aluno.getId(), aluno.nomeCompleto(), aluno.getEmail(), notas, feedbacks, total));
        }
        BigDecimal totalMaximo = colunas.stream().map(ColunaAtividade::notaMaxima).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new RelatorioNotasResponse(colunas, linhas, totalMaximo);
    }

    /** Lista plana para exportação: só as notas lançadas. */
    public List<NotaExportacao> paraExportacao(Long cursoId) {
        Curso curso = cursos.entidade(cursoId);
        PapelCurso papel = acesso.exigirMatriculado(cursoId);
        List<NotaExportacao> lista = new ArrayList<>();
        for (Usuario aluno : alunosVisiveis(cursoId, papel)) {
            for (Atividade a : avaliaveis(curso, papel == PapelCurso.ALUNO)) {
                nota(a, aluno.getId()).ifPresent(n -> lista.add(new NotaExportacao(aluno.getId(), aluno.nomeCompleto(),
                        a.getId(), a.getTitulo(), a.tipo(), n.nota(), notaMaxima(a), n.quando())));
            }
        }
        return lista;
    }

    private List<Usuario> alunosVisiveis(Long cursoId, PapelCurso papel) {
        if (papel == PapelCurso.ALUNO) {
            return List.of(acesso.atual());
        }
        return matriculas.findByCursoId(cursoId).stream()
                .filter(m -> m.getPapel() == PapelCurso.ALUNO)
                .map(Matricula::getUsuario)
                .sorted(Comparator.comparing(Usuario::nomeCompleto))
                .toList();
    }

    private static List<Atividade> avaliaveis(Curso curso, boolean soVisiveis) {
        return curso.getSecoes().stream()
                .sorted(Comparator.comparingInt(Secao::getOrdem))
                .filter(s -> !soVisiveis || s.isVisivel())
                .flatMap(s -> s.getAtividades().stream().sorted(Comparator.comparingInt(Atividade::getOrdem)))
                .filter(a -> a instanceof Tarefa || a instanceof Questionario)
                .filter(a -> !soVisiveis || a.isVisivel())
                .toList();
    }

    private static BigDecimal notaMaxima(Atividade a) {
        return a instanceof Tarefa t ? t.getNotaMaxima() : ((Questionario) a).getNotaMaxima();
    }

    private record NotaObtida(BigDecimal nota, String feedback, LocalDateTime quando) {
    }

    private Optional<NotaObtida> nota(Atividade a, Long alunoId) {
        if (a instanceof Tarefa) {
            return envios.findByTarefaIdAndAlunoId(a.getId(), alunoId)
                    .filter(e -> e.getNota() != null)
                    .map(e -> new NotaObtida(e.getNota(), e.getFeedback(), avaliadoEm(e)));
        }
        return tentativas.findByQuestionarioIdAndAlunoIdOrderByNumero(a.getId(), alunoId).stream()
                .filter(t -> t.getEstado() == EstadoTentativa.FINALIZADA && t.getNota() != null)
                .max(Comparator.comparing(Tentativa::getNota))
                .map(t -> new NotaObtida(t.getNota(), null, t.getFinalizadaEm()));
    }

    private static LocalDateTime avaliadoEm(Envio e) {
        return e.getAvaliadoEm();
    }
}
