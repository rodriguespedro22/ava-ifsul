package br.edu.ifsul.apnp.service;

import br.edu.ifsul.apnp.dto.questionario.AlternativaDto;
import br.edu.ifsul.apnp.dto.questionario.QuestaoRequest;
import br.edu.ifsul.apnp.dto.questionario.QuestaoResponse;
import br.edu.ifsul.apnp.dto.questionario.RespostaRequest;
import br.edu.ifsul.apnp.dto.questionario.ResumoResponse;
import br.edu.ifsul.apnp.dto.questionario.RevisaoResponse;
import br.edu.ifsul.apnp.dto.questionario.TentativaResponse;
import br.edu.ifsul.apnp.entity.Alternativa;
import br.edu.ifsul.apnp.entity.Atividade;
import br.edu.ifsul.apnp.entity.Questao;
import br.edu.ifsul.apnp.entity.Questionario;
import br.edu.ifsul.apnp.entity.RespostaQuestao;
import br.edu.ifsul.apnp.entity.Tentativa;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.EstadoTentativa;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import br.edu.ifsul.apnp.entity.enums.TipoQuestao;
import br.edu.ifsul.apnp.exception.AcessoNegadoException;
import br.edu.ifsul.apnp.exception.DadosInvalidosException;
import br.edu.ifsul.apnp.exception.RecursoNaoEncontradoException;
import br.edu.ifsul.apnp.exception.RegraDeNegocioException;
import br.edu.ifsul.apnp.repository.AtividadeRepository;
import br.edu.ifsul.apnp.repository.QuestaoRepository;
import br.edu.ifsul.apnp.repository.TentativaRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Questões (professor) e tentativas com nota automática (aluno). */
@Service
@RequiredArgsConstructor
@Transactional
public class QuestionarioService {

    private final AtividadeRepository atividades;
    private final QuestaoRepository questoes;
    private final TentativaRepository tentativas;
    private final ControleAcesso acesso;
    private final Clock clock;

    // ---------- Questões (professor) ----------

    @Transactional(readOnly = true)
    public List<QuestaoResponse> listarQuestoes(Long questionarioId) {
        Questionario q = questionario(questionarioId);
        acesso.exigirProfessorDoCurso(cursoId(q));
        return q.getQuestoes().stream().map(x -> resposta(x, true)).toList();
    }

    public QuestaoResponse criarQuestao(Long questionarioId, QuestaoRequest r) {
        Questionario q = questionario(questionarioId);
        acesso.exigirProfessorDoCurso(cursoId(q));
        Questao questao = new Questao();
        questao.setQuestionario(q);
        questao.setOrdem(q.getQuestoes().stream().mapToInt(Questao::getOrdem).max().orElse(-1) + 1);
        preencher(questao, r);
        q.getQuestoes().add(questao);
        return resposta(questoes.save(questao), true);
    }

    public QuestaoResponse atualizarQuestao(Long id, QuestaoRequest r) {
        Questao questao = questao(id);
        acesso.exigirProfessorDoCurso(cursoId(questao.getQuestionario()));
        if (!questao.getRespostas().isEmpty()) {
            throw new RegraDeNegocioException("Esta questão já foi respondida em tentativas e não pode mais ser alterada");
        }
        preencher(questao, r);
        return resposta(questoes.saveAndFlush(questao), true);
    }

    public void excluirQuestao(Long id) {
        Questao questao = questao(id);
        acesso.exigirProfessorDoCurso(cursoId(questao.getQuestionario()));
        questao.getQuestionario().getQuestoes().remove(questao);
        questoes.delete(questao);
    }

    private void preencher(Questao questao, QuestaoRequest r) {
        List<AlternativaDto> alts = r.tipo() == TipoQuestao.VERDADEIRO_FALSO ? verdadeiroFalso(r.alternativas()) : r.alternativas();
        if (alts == null || alts.size() < 2) {
            throw new DadosInvalidosException("alternativas", "Informe pelo menos 2 alternativas");
        }
        if (alts.stream().filter(a -> Boolean.TRUE.equals(a.correta())).count() != 1) {
            throw new DadosInvalidosException("alternativas", "Marque exatamente uma alternativa correta");
        }
        questao.setEnunciado(r.enunciado().trim());
        questao.setTipo(r.tipo());
        questao.setValor(r.valor());
        questao.getAlternativas().clear();
        for (AlternativaDto dto : alts) {
            Alternativa a = new Alternativa();
            a.setQuestao(questao);
            a.setTexto(dto.texto().trim());
            a.setCorreta(Boolean.TRUE.equals(dto.correta()));
            questao.getAlternativas().add(a);
        }
    }

    /** V/F sempre gera "Verdadeiro" e "Falso", nessa ordem; a correta vem da alternativa marcada. */
    private static List<AlternativaDto> verdadeiroFalso(List<AlternativaDto> enviadas) {
        boolean verdadeiro = enviadas == null || enviadas.stream()
                .filter(a -> Boolean.TRUE.equals(a.correta())).findFirst()
                .map(a -> !"falso".equalsIgnoreCase(a.texto().trim())).orElse(true);
        return List.of(new AlternativaDto(null, "Verdadeiro", verdadeiro), new AlternativaDto(null, "Falso", !verdadeiro));
    }

    // ---------- Tentativas (aluno) ----------

    /** Não é somente leitura: uma tentativa cujo prazo já passou é finalizada ao ser lida. */
    public ResumoResponse resumo(Long questionarioId) {
        Questionario q = questionario(questionarioId);
        Usuario u = acesso.atual();
        List<Tentativa> minhas0 = tentativas.findByQuestionarioIdAndAlunoIdOrderByNumero(q.getId(), u.getId());
        if (acesso.exigirMatriculado(cursoId(q)) == PapelCurso.ALUNO && minhas0.isEmpty()
                && !AtividadeService.liberadaParaAluno(q, agora())) {
            throw new AcessoNegadoException("Esta atividade não está disponível");
        }
        List<Tentativa> minhas = minhas0;
        minhas.stream().filter(t -> t.getEstado() == EstadoTentativa.EM_ANDAMENTO && expirou(t)).forEach(this::fechar);
        BigDecimal melhor = minhas.stream().map(Tentativa::getNota).filter(Objects::nonNull).max(Comparator.naturalOrder()).orElse(null);
        Long emAndamento = minhas.stream().filter(t -> t.getEstado() == EstadoTentativa.EM_ANDAMENTO).map(Tentativa::getId).findFirst().orElse(null);
        String motivo = motivoBloqueio(q, minhas.size(), emAndamento != null);
        return new ResumoResponse(q.getTentativasPermitidas(), minhas.size(), melhor, q.getNotaMaxima(), q.getQuestoes().size(),
                motivo == null, motivo, emAndamento, minhas.stream().map(t -> new ResumoResponse.TentativaResumo(t.getId(), t.getNumero(),
                        t.getEstado().name(), t.getIniciadaEm(), t.getFinalizadaEm(), t.getNota())).toList());
    }

    private String motivoBloqueio(Questionario q, int feitas, boolean emAndamento) {
        if (emAndamento) {
            return null;
        }
        if (!AtividadeService.liberadaParaAluno(q, agora()) || !q.abertoEm(agora())) {
            return "Este questionário não está disponível no momento";
        }
        if (q.getQuestoes().isEmpty()) {
            return "Este questionário ainda não tem questões";
        }
        Integer max = q.getTentativasPermitidas();
        if (max != null && max > 0 && feitas >= max) {
            return "Não são permitidas mais tentativas";
        }
        return null;
    }

    public TentativaResponse iniciar(Long questionarioId) {
        Questionario q = questionario(questionarioId);
        Usuario aluno = acesso.atual();
        if (acesso.exigirMatriculado(cursoId(q)) != PapelCurso.ALUNO) {
            throw new AcessoNegadoException("Apenas estudantes fazem tentativas");
        }
        List<Tentativa> minhas = tentativas.findByQuestionarioIdAndAlunoIdOrderByNumero(q.getId(), aluno.getId());
        Optional<Tentativa> aberta = minhas.stream().filter(t -> t.getEstado() == EstadoTentativa.EM_ANDAMENTO).findFirst();
        if (aberta.isPresent()) {
            Tentativa t = aberta.get();
            if (!expirou(t)) {
                return emAndamento(t);
            }
            fechar(t);
        }
        String motivo = motivoBloqueio(q, minhas.size(), false);
        if (motivo != null) {
            throw new RegraDeNegocioException(motivo);
        }
        Tentativa t = new Tentativa();
        t.setQuestionario(q);
        t.setAluno(aluno);
        t.setNumero(minhas.size() + 1);
        t.setIniciadaEm(agora());
        return emAndamento(tentativas.save(t));
    }

    /** Salva uma resposta. Depois do prazo, finaliza com o que já havia e recusa a resposta. */
    @Transactional(noRollbackFor = RegraDeNegocioException.class)
    public TentativaResponse responder(Long tentativaId, RespostaRequest r) {
        Tentativa t = minhaTentativa(tentativaId);
        if (t.getEstado() == EstadoTentativa.FINALIZADA) {
            throw new RegraDeNegocioException("Esta tentativa já foi finalizada");
        }
        if (expirou(t)) {
            fechar(t);
            throw new RegraDeNegocioException("O tempo para esta tentativa acabou; ela foi enviada automaticamente");
        }
        Questao questao = t.getQuestionario().getQuestoes().stream().filter(x -> x.getId().equals(r.questaoId())).findFirst()
                .orElseThrow(() -> new DadosInvalidosException("questaoId", "Questão não pertence a este questionário"));
        Alternativa alt = r.alternativaId() == null ? null : questao.getAlternativas().stream()
                .filter(a -> a.getId().equals(r.alternativaId())).findFirst()
                .orElseThrow(() -> new DadosInvalidosException("alternativaId", "Alternativa não pertence a esta questão"));
        RespostaQuestao resp = t.getRespostas().stream().filter(x -> x.getQuestao().getId().equals(questao.getId())).findFirst()
                .orElseGet(() -> {
                    RespostaQuestao nova = new RespostaQuestao();
                    nova.setTentativa(t);
                    nova.setQuestao(questao);
                    t.getRespostas().add(nova);
                    return nova;
                });
        resp.setAlternativa(alt);
        return emAndamento(t);
    }

    public RevisaoResponse finalizar(Long tentativaId) {
        Tentativa t = minhaTentativa(tentativaId);
        if (t.getEstado() == EstadoTentativa.EM_ANDAMENTO) {
            fechar(t);
        }
        return revisao(t);
    }

    @Transactional(readOnly = true)
    public RevisaoResponse revisao(Long tentativaId) {
        Tentativa t = tentativas.findById(tentativaId).orElseThrow(() -> new RecursoNaoEncontradoException("Tentativa não encontrada"));
        Usuario u = acesso.atual();
        if (!t.getAluno().getId().equals(u.getId()) && !acesso.ehProfessorDoCurso(cursoId(t.getQuestionario()))) {
            throw new AcessoNegadoException("Você não pode ver esta tentativa");
        }
        if (t.getEstado() != EstadoTentativa.FINALIZADA) {
            throw new RegraDeNegocioException("A tentativa ainda está em andamento");
        }
        return revisao(t);
    }

    // ---------- Regras ----------

    private void fechar(Tentativa t) {
        LocalDateTime fim = prazo(t).filter(p -> p.isBefore(agora())).orElse(agora());
        t.setFinalizadaEm(fim);
        t.setEstado(EstadoTentativa.FINALIZADA);
        t.setNota(nota(t));
    }

    /** soma(valor das corretas) / soma(valor de todas) * notaMaxima, 2 casas, HALF_UP. */
    static BigDecimal calcularNota(BigDecimal pontos, BigDecimal total, BigDecimal notaMaxima) {
        if (total.signum() == 0) {
            return BigDecimal.ZERO.setScale(2);
        }
        return pontos.multiply(notaMaxima).divide(total, 2, RoundingMode.HALF_UP);
    }

    private BigDecimal nota(Tentativa t) {
        Questionario q = t.getQuestionario();
        BigDecimal total = q.getQuestoes().stream().map(Questao::getValor).reduce(BigDecimal.ZERO, BigDecimal::add);
        return calcularNota(pontos(t), total, q.getNotaMaxima());
    }

    private BigDecimal pontos(Tentativa t) {
        return t.getRespostas().stream().filter(r -> r.getAlternativa() != null && r.getAlternativa().isCorreta())
                .map(r -> r.getQuestao().getValor()).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private Optional<LocalDateTime> prazo(Tentativa t) {
        Questionario q = t.getQuestionario();
        LocalDateTime prazo = q.getTempoLimiteMin() != null && q.getTempoLimiteMin() > 0
                ? t.getIniciadaEm().plusMinutes(q.getTempoLimiteMin()) : null;
        if (q.getFechamento() != null && (prazo == null || q.getFechamento().isBefore(prazo))) {
            prazo = q.getFechamento();
        }
        return Optional.ofNullable(prazo);
    }

    private boolean expirou(Tentativa t) {
        return prazo(t).map(p -> agora().isAfter(p)).orElse(false);
    }

    private Tentativa minhaTentativa(Long id) {
        Tentativa t = tentativas.findById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Tentativa não encontrada"));
        if (!t.getAluno().getId().equals(acesso.idAtual())) {
            throw new AcessoNegadoException("Esta tentativa é de outro usuário");
        }
        return t;
    }

    private TentativaResponse emAndamento(Tentativa t) {
        Map<Long, Long> respostas = new LinkedHashMap<>();
        for (RespostaQuestao r : t.getRespostas()) {
            if (r.getAlternativa() != null) {
                respostas.put(r.getQuestao().getId(), r.getAlternativa().getId());
            }
        }
        return new TentativaResponse(t.getId(), t.getNumero(), t.getIniciadaEm(), prazo(t).orElse(null),
                t.getQuestionario().getQuestoes().stream().map(x -> resposta(x, false)).toList(), respostas);
    }

    private RevisaoResponse revisao(Tentativa t) {
        Questionario q = t.getQuestionario();
        Map<Long, Long> marcadas = new LinkedHashMap<>();
        t.getRespostas().forEach(r -> marcadas.put(r.getQuestao().getId(), r.getAlternativa() == null ? null : r.getAlternativa().getId()));
        List<RevisaoResponse.QuestaoRevisao> lista = q.getQuestoes().stream().map(x -> {
            Long marcada = marcadas.get(x.getId());
            boolean acertou = marcada != null && x.getAlternativas().stream().anyMatch(a -> a.isCorreta() && a.getId().equals(marcada));
            return new RevisaoResponse.QuestaoRevisao(x.getId(), x.getEnunciado(), x.getValor(), marcada, acertou,
                    x.getAlternativas().stream().map(a -> new AlternativaDto(a.getId(), a.getTexto(), a.isCorreta())).toList());
        }).toList();
        BigDecimal total = q.getQuestoes().stream().map(Questao::getValor).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new RevisaoResponse(t.getId(), q.getId(), t.getNumero(), t.getIniciadaEm(), t.getFinalizadaEm(), t.getNota(),
                q.getNotaMaxima(), pontos(t), total, lista);
    }

    private static QuestaoResponse resposta(Questao q, boolean comGabarito) {
        return new QuestaoResponse(q.getId(), q.getOrdem(), q.getEnunciado(), q.getTipo(), q.getValor(),
                q.getAlternativas().stream().map(a -> new AlternativaDto(a.getId(), a.getTexto(), comGabarito ? a.isCorreta() : null)).toList());
    }

    private Questionario questionario(Long id) {
        Atividade a = atividades.findById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Questionário não encontrado"));
        if (!(a instanceof Questionario q)) {
            throw new RecursoNaoEncontradoException("Questionário não encontrado");
        }
        return q;
    }

    private Questao questao(Long id) {
        return questoes.findById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Questão não encontrada"));
    }

    private static Long cursoId(Atividade a) {
        return a.getSecao().getCurso().getId();
    }

    private LocalDateTime agora() {
        return LocalDateTime.now(clock);
    }
}
