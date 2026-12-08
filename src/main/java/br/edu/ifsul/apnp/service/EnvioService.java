package br.edu.ifsul.apnp.service;

import br.edu.ifsul.apnp.dto.arquivo.ArquivoResponse;
import br.edu.ifsul.apnp.dto.envio.AvaliacaoRequest;
import br.edu.ifsul.apnp.dto.envio.EnvioRequest;
import br.edu.ifsul.apnp.dto.envio.EnvioResponse;
import br.edu.ifsul.apnp.dto.envio.StatusEnvioResponse;
import br.edu.ifsul.apnp.entity.ArquivoArmazenado;
import br.edu.ifsul.apnp.entity.Atividade;
import br.edu.ifsul.apnp.entity.Envio;
import br.edu.ifsul.apnp.entity.Matricula;
import br.edu.ifsul.apnp.entity.Tarefa;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import br.edu.ifsul.apnp.entity.enums.StatusEnvio;
import br.edu.ifsul.apnp.exception.AcessoNegadoException;
import br.edu.ifsul.apnp.exception.DadosInvalidosException;
import br.edu.ifsul.apnp.exception.RecursoNaoEncontradoException;
import br.edu.ifsul.apnp.exception.RegraDeNegocioException;
import br.edu.ifsul.apnp.repository.EnvioRepository;
import br.edu.ifsul.apnp.repository.MatriculaRepository;
import br.edu.ifsul.apnp.util.Datas;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class EnvioService {

    private final EnvioRepository envios;
    private final MatriculaRepository matriculas;
    private final AtividadeService atividades;
    private final ArquivoService arquivos;
    private final ControleAcesso acesso;
    private final Clock clock;

    @Transactional(readOnly = true)
    public StatusEnvioResponse meuStatus(Long tarefaId) {
        Tarefa t = tarefaAcessivel(tarefaId);
        Usuario aluno = acesso.atual();
        LocalDateTime agora = LocalDateTime.now(clock);
        Optional<Envio> envio = envios.findByTarefaIdAndAlunoId(t.getId(), aluno.getId());
        boolean enviado = envio.map(e -> e.getStatus() == StatusEnvio.ENVIADO).orElse(false);
        String statusEnvio = envio.map(Envio::getStatus).map(s -> s == StatusEnvio.ENVIADO
                ? "Enviado para avaliação" : "Rascunho (não enviado)").orElse("Nenhum envio foi feito ainda");
        boolean avaliado = envio.map(e -> e.getNota() != null).orElse(false);
        String tempo = tempoRestante(t, envio.filter(e -> enviado).map(Envio::getEnviadoEm).orElse(null), agora);
        boolean aceitando = t.aceitaEnvio(agora);
        return new StatusEnvioResponse(statusEnvio, avaliado ? "Avaliado" : "Não há notas", tempo,
                envio.map(Envio::getAtualizadoEm).orElse(null), envio.map(this::resposta).orElse(null),
                aceitando && !avaliado, aceitando);
    }

    public EnvioResponse salvarMeuEnvio(Long tarefaId, EnvioRequest r) {
        Tarefa t = tarefaAcessivel(tarefaId);
        if (acesso.papelNoCurso(AtividadeService.cursoId(t)) != PapelCurso.ALUNO) {
            throw new AcessoNegadoException("Apenas estudantes enviam tarefas");
        }
        LocalDateTime agora = LocalDateTime.now(clock);
        if (t.getAbertura() != null && agora.isBefore(t.getAbertura())) {
            throw new RegraDeNegocioException("Esta tarefa ainda não está aberta para envios");
        }
        if (!t.aceitaEnvio(agora)) {
            throw new RegraDeNegocioException("O prazo de envio desta tarefa terminou");
        }
        Usuario aluno = acesso.atual();
        Envio e = envios.findByTarefaIdAndAlunoId(t.getId(), aluno.getId()).orElseGet(() -> {
            Envio novo = new Envio();
            novo.setTarefa(t);
            novo.setAluno(aluno);
            return novo;
        });
        if (e.getNota() != null) {
            throw new RegraDeNegocioException("Envio já avaliado não pode ser alterado");
        }
        String texto = Boolean.FALSE.equals(t.getPermiteTexto()) || r.texto() == null || r.texto().isBlank()
                ? null : r.texto();
        List<ArquivoArmazenado> anexos = new ArrayList<>();
        if (r.arquivoIds() != null && !Boolean.FALSE.equals(t.getPermiteArquivo())) {
            for (Long id : r.arquivoIds()) {
                ArquivoArmazenado a = arquivos.entidade(id);
                if (a.getEnviadoPor() == null || !a.getEnviadoPor().getId().equals(aluno.getId())) {
                    throw new AcessoNegadoException("Arquivo de outro usuário");
                }
                anexos.add(a);
            }
        }
        if (r.enviarParaAvaliacao() && texto == null && anexos.isEmpty()) {
            throw new DadosInvalidosException("texto", "O envio está vazio");
        }
        e.setTexto(texto);
        e.getArquivos().clear();
        e.getArquivos().addAll(anexos);
        e.setAtualizadoEm(agora);
        if (r.enviarParaAvaliacao()) {
            e.setStatus(StatusEnvio.ENVIADO);
            e.setEnviadoEm(agora);
        } else if (e.getStatus() == null) {
            e.setStatus(StatusEnvio.RASCUNHO);
        }
        return resposta(envios.save(e));
    }

    /** Para o professor: todos os alunos inscritos, com ou sem envio. */
    @Transactional(readOnly = true)
    public List<EnvioResponse> listarDaTarefa(Long tarefaId) {
        Tarefa t = tarefa(tarefaId);
        acesso.exigirProfessorDoCurso(AtividadeService.cursoId(t));
        List<EnvioResponse> lista = new ArrayList<>();
        for (Matricula m : matriculas.findByCursoId(AtividadeService.cursoId(t))) {
            if (m.getPapel() != PapelCurso.ALUNO) {
                continue;
            }
            Usuario aluno = m.getUsuario();
            lista.add(envios.findByTarefaIdAndAlunoId(t.getId(), aluno.getId()).map(this::resposta)
                    .orElseGet(() -> new EnvioResponse(null, aluno.getId(), aluno.nomeCompleto(), aluno.getEmail(), null,
                            List.of(), null, null, null, false, null, null, null, null)));
        }
        lista.sort(Comparator.comparing(EnvioResponse::alunoNome));
        return lista;
    }

    public EnvioResponse avaliar(Long envioId, AvaliacaoRequest r) {
        Envio e = envios.findById(envioId).orElseThrow(() -> new RecursoNaoEncontradoException("Envio não encontrado"));
        return aplicarNota(e, r);
    }

    public EnvioResponse avaliarAluno(Long tarefaId, Long alunoId, AvaliacaoRequest r) {
        Tarefa t = tarefa(tarefaId);
        acesso.exigirProfessorDoCurso(AtividadeService.cursoId(t));
        Matricula m = matriculas.findByCursoIdAndUsuarioId(AtividadeService.cursoId(t), alunoId)
                .filter(x -> x.getPapel() == PapelCurso.ALUNO)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Aluno não inscrito neste curso"));
        Envio e = envios.findByTarefaIdAndAlunoId(tarefaId, alunoId).orElseGet(() -> {
            Envio novo = new Envio();
            novo.setTarefa(t);
            novo.setAluno(m.getUsuario());
            return envios.save(novo);
        });
        return aplicarNota(e, r);
    }

    private EnvioResponse aplicarNota(Envio e, AvaliacaoRequest r) {
        Tarefa t = e.getTarefa();
        acesso.exigirProfessorDoCurso(AtividadeService.cursoId(t));
        if (r.nota().signum() < 0 || r.nota().compareTo(t.getNotaMaxima()) > 0) {
            throw new DadosInvalidosException("nota", "A nota deve estar entre 0 e " + formatarNota(t.getNotaMaxima()));
        }
        e.setNota(r.nota().setScale(2, RoundingMode.HALF_UP));
        e.setFeedback(r.feedback());
        e.setAvaliadoPor(acesso.atual());
        e.setAvaliadoEm(LocalDateTime.now(clock));
        return resposta(e);
    }

    public static String formatarNota(BigDecimal n) {
        DecimalFormat f = new DecimalFormat("0.00", DecimalFormatSymbols.getInstance(Datas.PT_BR));
        return f.format(n);
    }

    private String tempoRestante(Tarefa t, LocalDateTime enviadoEm, LocalDateTime agora) {
        if (t.getVencimento() == null) {
            return null;
        }
        if (enviadoEm != null) {
            Duration d = Duration.between(t.getVencimento(), enviadoEm);
            return t.atrasado(enviadoEm)
                    ? "A tarefa foi enviada " + Datas.duracao(d) + " atrasada"
                    : "A tarefa foi enviada " + Datas.duracao(d) + " antes do prazo";
        }
        if (agora.isBefore(t.getVencimento())) {
            return Datas.duracao(Duration.between(agora, t.getVencimento())) + " restante";
        }
        return "A tarefa está atrasada por: " + Datas.duracao(Duration.between(t.getVencimento(), agora));
    }

    private Tarefa tarefaAcessivel(Long id) {
        Atividade a = atividades.acessivel(id);
        if (!(a instanceof Tarefa t)) {
            throw new RecursoNaoEncontradoException("Tarefa não encontrada");
        }
        return t;
    }

    private Tarefa tarefa(Long id) {
        if (!(atividades.entidade(id) instanceof Tarefa t)) {
            throw new RecursoNaoEncontradoException("Tarefa não encontrada");
        }
        return t;
    }

    EnvioResponse resposta(Envio e) {
        boolean atrasado = e.getEnviadoEm() != null && e.getTarefa().atrasado(e.getEnviadoEm());
        return new EnvioResponse(e.getId(), e.getAluno().getId(), e.getAluno().nomeCompleto(), e.getAluno().getEmail(),
                e.getTexto(), e.getArquivos().stream().map(ArquivoResponse::de).toList(), e.getStatus(), e.getEnviadoEm(),
                e.getAtualizadoEm(), atrasado, e.getNota(), e.getFeedback(),
                e.getAvaliadoPor() == null ? null : e.getAvaliadoPor().nomeCompleto(), e.getAvaliadoEm());
    }
}
