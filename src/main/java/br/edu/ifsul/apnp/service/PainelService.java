package br.edu.ifsul.apnp.service;

import br.edu.ifsul.apnp.dto.painel.EventoSemana;
import br.edu.ifsul.apnp.dto.painel.ItemLinhaDoTempo;
import br.edu.ifsul.apnp.entity.Atividade;
import br.edu.ifsul.apnp.entity.Curso;
import br.edu.ifsul.apnp.entity.Matricula;
import br.edu.ifsul.apnp.entity.Questionario;
import br.edu.ifsul.apnp.entity.Tarefa;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.EstadoTentativa;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import br.edu.ifsul.apnp.entity.enums.PapelGlobal;
import br.edu.ifsul.apnp.entity.enums.StatusEnvio;
import br.edu.ifsul.apnp.repository.CursoRepository;
import br.edu.ifsul.apnp.repository.EnvioRepository;
import br.edu.ifsul.apnp.repository.MatriculaRepository;
import br.edu.ifsul.apnp.repository.TentativaRepository;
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
