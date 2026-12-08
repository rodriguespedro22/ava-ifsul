package br.edu.ifsul.apnp.service;

import br.edu.ifsul.apnp.dto.painel.EventoSemana;
import br.edu.ifsul.apnp.dto.painel.ItemLinhaDoTempo;
import br.edu.ifsul.apnp.dto.painel.ProgressoDisciplina;
import br.edu.ifsul.apnp.entity.Atividade;
import br.edu.ifsul.apnp.entity.Curso;
import br.edu.ifsul.apnp.entity.Envio;
import br.edu.ifsul.apnp.entity.Matricula;
import br.edu.ifsul.apnp.entity.Questionario;
import br.edu.ifsul.apnp.entity.Tarefa;
import br.edu.ifsul.apnp.entity.Tentativa;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.EstadoTentativa;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import br.edu.ifsul.apnp.entity.enums.PapelGlobal;
import br.edu.ifsul.apnp.entity.enums.StatusEnvio;
import br.edu.ifsul.apnp.repository.CursoRepository;
import br.edu.ifsul.apnp.repository.EnvioRepository;
import br.edu.ifsul.apnp.repository.MatriculaRepository;
import br.edu.ifsul.apnp.repository.TentativaRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Linha do tempo e eventos do calendário, a partir das tarefas e questionários dos cursos do usuário. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PainelService {

    private final MatriculaRepository matriculas;
    private final CursoRepository cursos;
    private final EnvioRepository envios;
    private final TentativaRepository tentativas;
    private final ControleAcesso acesso;
    private final Clock clock;

    public List<ItemLinhaDoTempo> linhaDoTempo(String filtro, String ordem, String busca) {
        Usuario u = acesso.atual();
        LocalDateTime agora = LocalDateTime.now(clock);
        String termo = busca == null ? "" : busca.trim().toLowerCase(Locale.ROOT);
        List<ItemLinhaDoTempo> itens = new ArrayList<>();
        cursosDo(u).forEach((curso, papel) -> {
            boolean aluno = papel == PapelCurso.ALUNO;
            for (Atividade a : atividadesComPrazo(curso, aluno, agora)) {
                LocalDateTime prazo = prazo(a);
                if (prazo == null || (aluno && concluida(a, u.getId()))) {
                    continue;
                }
                boolean atrasado = prazo.isBefore(agora);
                if (!dentroDoFiltro(filtro, prazo, agora, atrasado)) {
                    continue;
                }
                ItemLinhaDoTempo item = new ItemLinhaDoTempo(a.getId(), curso.getId(), curso.getNomeCompleto(), a.tipo(),
                        a.getTitulo(), prazo, rotuloPrazo(a), acao(a, aluno), atrasado);
                if (termo.isEmpty() || corresponde(item, termo)) {
                    itens.add(item);
                }
            }
        });
        Comparator<ItemLinhaDoTempo> porData = Comparator.comparing(ItemLinhaDoTempo::data);
        itens.sort("curso".equals(ordem) ? Comparator.comparing(ItemLinhaDoTempo::cursoNome).thenComparing(porData) : porData);
        return itens;
    }

    public List<ItemLinhaDoTempo> eventos(YearMonth mes) {
        Usuario u = acesso.atual();
        LocalDateTime agora = LocalDateTime.now(clock);
        List<ItemLinhaDoTempo> itens = new ArrayList<>();
        cursosDo(u).forEach((curso, papel) -> {
            boolean aluno = papel == PapelCurso.ALUNO;
            for (Atividade a : atividadesComPrazo(curso, aluno, agora)) {
                LocalDateTime abertura = a instanceof Tarefa t ? t.getAbertura() : ((Questionario) a).getAbertura();
                adicionarSeNoMes(itens, mes, curso, a, abertura, "abre", aluno, agora);
                adicionarSeNoMes(itens, mes, curso, a, prazo(a), rotuloPrazo(a), aluno, agora);
            }
        });
        itens.sort(Comparator.comparing(ItemLinhaDoTempo::data));
        return itens;
    }

    /** Aberturas e prazos dos 7 dias a partir de {@code inicio}, com o status de cada entrega para o usuário. */
    public List<EventoSemana> semana(LocalDate inicio) {
        Usuario u = acesso.atual();
        LocalDateTime agora = LocalDateTime.now(clock);
        LocalDateTime de = inicio.atStartOfDay();
        LocalDateTime ate = inicio.plusDays(7).atStartOfDay();
        List<EventoSemana> itens = new ArrayList<>();
        cursosDo(u).forEach((curso, papel) -> {
            boolean aluno = papel == PapelCurso.ALUNO;
            for (Atividade a : atividadesComPrazo(curso, aluno, agora)) {
                LocalDateTime abertura = a instanceof Tarefa t ? t.getAbertura() : ((Questionario) a).getAbertura();
                if (dentro(abertura, de, ate)) {
                    itens.add(new EventoSemana(a.getId(), a.getTitulo(), a.tipo(), curso.getId(), curso.getNomeCompleto(),
                            abertura, "ABRE", "PENDENTE"));
                }
                LocalDateTime prazo = prazo(a);
                if (dentro(prazo, de, ate)) {
                    itens.add(new EventoSemana(a.getId(), a.getTitulo(), a.tipo(), curso.getId(), curso.getNomeCompleto(),
                            prazo, a instanceof Tarefa ? "PRAZO" : "FECHA", status(a, aluno, u.getId(), prazo, agora)));
                }
            }
        });
        itens.sort(Comparator.comparing(EventoSemana::quando));
        return itens;
    }

    /**
     * Progresso por disciplina. Aluno: atividades concluídas / disponíveis e média das notas obtidas.
     * Professor: envios corrigidos / envios recebidos (fila de correção) e média das notas lançadas.
     */
    public List<ProgressoDisciplina> progresso() {
        Usuario u = acesso.atual();
        LocalDateTime agora = LocalDateTime.now(clock);
        List<ProgressoDisciplina> lista = new ArrayList<>();
        cursosDo(u).forEach((curso, papel) -> {
            boolean aluno = papel == PapelCurso.ALUNO;
            List<Atividade> atividades = atividadesComPrazo(curso, aluno, agora);
            int concluidas = 0;
            int total = 0;
            List<BigDecimal> notas = new ArrayList<>();
            if (aluno) {
                total = atividades.size();
                for (Atividade a : atividades) {
                    if (concluida(a, u.getId())) {
                        concluidas++;
                    }
                    notaDoAluno(a, u.getId()).ifPresent(notas::add);
                }
            } else {
                for (Atividade a : atividades) {
                    if (!(a instanceof Tarefa)) {
                        continue;
                    }
                    for (Envio e : envios.findByTarefaId(a.getId())) {
                        if (e.getStatus() != StatusEnvio.ENVIADO) {
                            continue;
                        }
                        total++;
                        if (e.getNota() != null) {
                            concluidas++;
                            notas.add(e.getNota());
                        }
                    }
                }
            }
            lista.add(new ProgressoDisciplina(curso.getId(), curso.getNomeCompleto(), professorDe(curso), concluidas, total,
                    media(notas)));
        });
        return lista;
    }

    private Optional<BigDecimal> notaDoAluno(Atividade a, Long alunoId) {
        if (a instanceof Tarefa) {
            return envios.findByTarefaIdAndAlunoId(a.getId(), alunoId)
                    .filter(e -> e.getStatus() == StatusEnvio.ENVIADO)
                    .map(Envio::getNota).filter(Objects::nonNull);
        }
        return tentativas.findByQuestionarioIdAndAlunoIdOrderByNumero(a.getId(), alunoId).stream()
                .filter(t -> t.getEstado() == EstadoTentativa.FINALIZADA && t.getNota() != null)
                .map(Tentativa::getNota)
                .max(Comparator.naturalOrder());
    }

    private static BigDecimal media(List<BigDecimal> notas) {
        if (notas.isEmpty()) {
            return null;
        }
        BigDecimal soma = notas.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        return soma.divide(BigDecimal.valueOf(notas.size()), 1, RoundingMode.HALF_UP);
    }

    private String professorDe(Curso curso) {
        return matriculas.findByCursoId(curso.getId()).stream()
                .filter(m -> m.getPapel() == PapelCurso.PROFESSOR)
                .map(m -> m.getUsuario().nomeCompleto())
                .findFirst().orElse(null);
    }

    private static boolean dentro(LocalDateTime data, LocalDateTime de, LocalDateTime ate) {
        return data != null && !data.isBefore(de) && data.isBefore(ate);
    }

    private String status(Atividade a, boolean aluno, Long usuarioId, LocalDateTime prazo, LocalDateTime agora) {
        if (aluno && concluida(a, usuarioId)) {
            return "ENVIADA";
        }
        if (prazo.isBefore(agora)) {
            return "ATRASADA";
        }
        return prazo.toLocalDate().equals(agora.toLocalDate()) ? "VENCENDO" : "PENDENTE";
    }

    private void adicionarSeNoMes(List<ItemLinhaDoTempo> itens, YearMonth mes, Curso curso, Atividade a, LocalDateTime data,
                                  String rotulo, boolean aluno, LocalDateTime agora) {
        if (data != null && YearMonth.from(data).equals(mes)) {
            itens.add(new ItemLinhaDoTempo(a.getId(), curso.getId(), curso.getNomeCompleto(), a.tipo(), a.getTitulo(), data,
                    rotulo, acao(a, aluno), data.isBefore(agora)));
        }
    }

    /** Cursos do usuário com o papel dele (admin: todos, como professor). */
    private Map<Curso, PapelCurso> cursosDo(Usuario u) {
        Map<Curso, PapelCurso> mapa = new LinkedHashMap<>();
        if (u.getPapelGlobal() == PapelGlobal.ADMIN) {
            cursos.findAll().forEach(c -> mapa.put(c, PapelCurso.PROFESSOR));
        } else {
            for (Matricula m : matriculas.findByUsuarioId(u.getId())) {
                if (m.getCurso().isVisivel() || m.getPapel() == PapelCurso.PROFESSOR) {
                    mapa.put(m.getCurso(), m.getPapel());
                }
            }
        }
        return mapa;
    }

    private static List<Atividade> atividadesComPrazo(Curso curso, boolean aluno, LocalDateTime agora) {
        return curso.getSecoes().stream()
                .filter(s -> !aluno || s.isVisivel())
                .flatMap(s -> s.getAtividades().stream())
                .filter(a -> a instanceof Tarefa || a instanceof Questionario)
                .filter(a -> !aluno || (a.isVisivel() && a.estaNaJanela(agora)))
                .toList();
    }

    private static LocalDateTime prazo(Atividade a) {
        return a instanceof Tarefa t ? t.getVencimento() : ((Questionario) a).getFechamento();
    }

    private static String rotuloPrazo(Atividade a) {
        return a instanceof Tarefa ? "vence" : "fecha";
    }

    private static String acao(Atividade a, boolean aluno) {
        if (!aluno) {
            return "Ver";
        }
        return a instanceof Tarefa ? "Adicionar envio" : "Tentar questionário agora";
    }

    private boolean concluida(Atividade a, Long alunoId) {
        if (a instanceof Tarefa) {
            return envios.findByTarefaIdAndAlunoId(a.getId(), alunoId)
                    .map(e -> e.getStatus() == StatusEnvio.ENVIADO).orElse(false);
        }
        return tentativas.findByQuestionarioIdAndAlunoIdOrderByNumero(a.getId(), alunoId).stream()
                .anyMatch(t -> t.getEstado() == EstadoTentativa.FINALIZADA);
    }

    private static boolean dentroDoFiltro(String filtro, LocalDateTime prazo, LocalDateTime agora, boolean atrasado) {
        if (filtro == null || "todos".equals(filtro)) {
            return true;
        }
        if ("atrasados".equals(filtro)) {
            return atrasado;
        }
        int dias;
        try {
            dias = Integer.parseInt(filtro);
        } catch (NumberFormatException e) {
            dias = 7;
        }
        return !atrasado && !prazo.isAfter(agora.plusDays(dias));
    }

    private static boolean corresponde(ItemLinhaDoTempo i, String termo) {
        String tipo = "TAREFA".equals(i.tipo()) ? "tarefa" : "questionário";
        return i.titulo().toLowerCase(Locale.ROOT).contains(termo) || tipo.contains(termo)
                || i.cursoNome().toLowerCase(Locale.ROOT).contains(termo);
    }
}
