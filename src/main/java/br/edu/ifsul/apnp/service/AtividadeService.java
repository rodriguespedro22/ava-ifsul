package br.edu.ifsul.apnp.service;

import br.edu.ifsul.apnp.dto.atividade.AtividadeRequest;
import br.edu.ifsul.apnp.dto.atividade.AtividadeResponse;
import br.edu.ifsul.apnp.dto.atividade.RestricaoResponse;
import br.edu.ifsul.apnp.dto.secao.SecaoResponse;
import br.edu.ifsul.apnp.entity.Arquivo;
import br.edu.ifsul.apnp.entity.Atividade;
import br.edu.ifsul.apnp.entity.Curso;
import br.edu.ifsul.apnp.entity.Forum;
import br.edu.ifsul.apnp.entity.Link;
import br.edu.ifsul.apnp.entity.Questionario;
import br.edu.ifsul.apnp.entity.Rotulo;
import br.edu.ifsul.apnp.entity.Secao;
import br.edu.ifsul.apnp.entity.Tarefa;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import br.edu.ifsul.apnp.entity.enums.TipoForum;
import br.edu.ifsul.apnp.exception.AcessoNegadoException;
import br.edu.ifsul.apnp.exception.DadosInvalidosException;
import br.edu.ifsul.apnp.exception.RecursoNaoEncontradoException;
import br.edu.ifsul.apnp.repository.ArquivoArmazenadoRepository;
import br.edu.ifsul.apnp.repository.AtividadeRepository;
import br.edu.ifsul.apnp.util.Datas;
import java.math.BigDecimal;
import java.net.URI;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class AtividadeService {

    private final AtividadeRepository atividades;
    private final ArquivoArmazenadoRepository arquivos;
    private final SecaoService secoes;
    private final CursoService cursos;
    private final ControleAcesso acesso;
    private final Clock clock;

    /** Conteúdo do curso já filtrado pelo perfil de quem pede (spec §5.5). */
    @Transactional(readOnly = true)
    public List<SecaoResponse> conteudo(Long cursoId) {
        Curso curso = cursos.entidade(cursoId);
        PapelCurso papel = acesso.exigirMatriculado(cursoId);
        boolean aluno = papel == PapelCurso.ALUNO;
        if (aluno && !curso.isVisivel()) {
            throw new AcessoNegadoException("Este curso não está disponível para estudantes");
        }
        List<SecaoResponse> resultado = new ArrayList<>();
        curso.getSecoes().stream().sorted(Comparator.comparingInt(Secao::getOrdem)).forEach(s -> {
            if (aluno && !s.isVisivel()) {
                return;
            }
            List<AtividadeResponse> itens = s.getAtividades().stream()
                    .sorted(Comparator.comparingInt(Atividade::getOrdem))
                    .filter(a -> !aluno || a.isVisivel())
                    .map(a -> resposta(a, aluno))
                    .toList();
            resultado.add(new SecaoResponse(s.getId(), s.getOrdem(), s.getTitulo(), s.getResumoHtml(), s.isVisivel(), itens));
        });
        return resultado;
    }

    @Transactional(readOnly = true)
    public AtividadeResponse buscar(Long id) {
        Atividade a = acessivel(id);
        return resposta(a, acesso.papelNoCurso(cursoId(a)) == PapelCurso.ALUNO);
    }

    /**
     * Atividade que o usuário atual pode abrir. Aluno: precisa estar visível, na janela e numa seção visível.
     * Usado também pelos serviços de envio, questionário e fórum.
     */
    @Transactional(readOnly = true)
    public Atividade acessivel(Long id) {
        Atividade a = entidade(id);
        PapelCurso papel = acesso.exigirMatriculado(cursoId(a));
        if (papel == PapelCurso.ALUNO) {
            if (!liberadaParaAluno(a, LocalDateTime.now(clock))) {
                throw new AcessoNegadoException("Esta atividade não está disponível");
            }
        }
        return a;
    }

    /** Regra única de acesso do aluno: atividade, seção e curso visíveis e dentro da janela de disponibilidade. */
    public static boolean liberadaParaAluno(Atividade a, LocalDateTime agora) {
        return a.isVisivel() && a.getSecao().isVisivel() && a.getSecao().getCurso().isVisivel() && a.estaNaJanela(agora);
    }

    public AtividadeResponse criar(Long secaoId, AtividadeRequest r) {
        Secao secao = secoes.entidade(secaoId);
        acesso.exigirProfessorDoCurso(secao.getCurso().getId());
        Atividade a = nova(r.tipo());
        a.setSecao(secao);
        a.setOrdem(r.ordem() != null ? r.ordem()
                : secao.getAtividades().stream().mapToInt(Atividade::getOrdem).max().orElse(-1) + 1);
        preencher(a, r);
        secao.getAtividades().add(a);
        return resposta(atividades.save(a), false);
    }

    public AtividadeResponse atualizar(Long id, AtividadeRequest r) {
        Atividade a = entidade(id);
        acesso.exigirProfessorDoCurso(cursoId(a));
        preencher(a, r);
        return resposta(a, false);
    }

    public void excluir(Long id) {
        Atividade a = entidade(id);
        acesso.exigirProfessorDoCurso(cursoId(a));
        a.getSecao().getAtividades().remove(a);
        atividades.delete(a);
    }

    public AtividadeResponse visibilidade(Long id, boolean visivel) {
        Atividade a = entidade(id);
        acesso.exigirProfessorDoCurso(cursoId(a));
        a.setVisivel(visivel);
        return resposta(a, false);
    }

    /** Move a atividade para a seção e posição indicadas, renumerando as demais. */
    public void mover(Long id, Long secaoId, int ordem) {
        Atividade a = entidade(id);
        acesso.exigirProfessorDoCurso(cursoId(a));
        Secao destino = secoes.entidade(secaoId);
        if (!destino.getCurso().getId().equals(cursoId(a))) {
            throw new DadosInvalidosException("secaoId", "A seção de destino é de outro curso");
        }
        a.getSecao().getAtividades().remove(a);
        List<Atividade> lista = new ArrayList<>(destino.getAtividades().stream()
                .sorted(Comparator.comparingInt(Atividade::getOrdem)).toList());
        lista.add(Math.max(0, Math.min(ordem, lista.size())), a);
        a.setSecao(destino);
        destino.getAtividades().add(a);
        for (int i = 0; i < lista.size(); i++) {
            lista.get(i).setOrdem(i);
        }
    }

    @Transactional(readOnly = true)
    public Atividade entidade(Long id) {
        return atividades.findById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Atividade não encontrada"));
    }

    public static Long cursoId(Atividade a) {
        return a.getSecao().getCurso().getId();
    }

    private Atividade nova(String tipo) {
        return switch (tipo == null ? "" : tipo) {
            case "TAREFA" -> new Tarefa();
            case "QUESTIONARIO" -> new Questionario();
            case "FORUM" -> new Forum();
            case "ARQUIVO" -> new Arquivo();
            case "LINK" -> new Link();
            case "ROTULO" -> new Rotulo();
            default -> throw new DadosInvalidosException("tipo", "Tipo de atividade inválido");
        };
    }

    private void preencher(Atividade a, AtividadeRequest r) {
        a.setTitulo(r.titulo().trim());
        a.setDescricaoHtml(r.descricaoHtml());
        a.setVisivel(r.visivel() == null || r.visivel());
        exigirOrdem("disponivelAte", r.disponivelDe(), r.disponivelAte(), "A data final deve ser posterior à inicial");
        a.setDisponivelDe(r.disponivelDe());
        a.setDisponivelAte(r.disponivelAte());
        switch (a) {
            case Link l -> {
                if (r.url() == null || !urlValida(r.url())) {
                    throw new DadosInvalidosException("url", "Informe um endereço válido (http:// ou https://)");
                }
                l.setUrl(r.url().trim());
            }
            case Arquivo arq -> {
                if (r.arquivoId() == null) {
                    throw new DadosInvalidosException("arquivoId", "Selecione um arquivo");
                }
                arq.setArquivo(arquivos.findById(r.arquivoId())
                        .orElseThrow(() -> new DadosInvalidosException("arquivoId", "Arquivo não encontrado")));
            }
            case Forum f -> f.setTipoForum(r.tipoForum() == null ? TipoForum.GERAL : r.tipoForum());
            case Tarefa t -> {
                exigirOrdem("vencimento", r.abertura(), r.vencimento(), "A data de entrega deve ser posterior à abertura");
                exigirOrdem("dataLimite", r.vencimento(), r.dataLimite(), "A data limite deve ser posterior à data de entrega");
                t.setAbertura(r.abertura());
                t.setVencimento(r.vencimento());
                t.setDataLimite(r.dataLimite());
                t.setNotaMaxima(notaMaxima(r.notaMaxima()));
                t.setPermiteTexto(r.permiteTexto() == null || r.permiteTexto());
                t.setPermiteArquivo(r.permiteArquivo() == null || r.permiteArquivo());
            }
            case Questionario q -> {
                exigirOrdem("fechamento", r.abertura(), r.fechamento(), "O fechamento deve ser posterior à abertura");
                if (r.tempoLimiteMin() != null && r.tempoLimiteMin() <= 0) {
                    throw new DadosInvalidosException("tempoLimiteMin", "O limite de tempo deve ser positivo");
                }
                if (r.tentativasPermitidas() != null && r.tentativasPermitidas() <= 0) {
                    throw new DadosInvalidosException("tentativasPermitidas", "Informe ao menos 1 tentativa");
                }
                q.setAbertura(r.abertura());
                q.setFechamento(r.fechamento());
                q.setTempoLimiteMin(r.tempoLimiteMin());
                q.setTentativasPermitidas(r.tentativasPermitidas() == null ? 1 : r.tentativasPermitidas());
                q.setNotaMaxima(notaMaxima(r.notaMaxima()));
            }
            default -> {
            }
        }
    }

    private static BigDecimal notaMaxima(BigDecimal n) {
        if (n == null) {
            return new BigDecimal("10.00");
        }
        if (n.signum() <= 0) {
            throw new DadosInvalidosException("notaMaxima", "A nota máxima deve ser maior que zero");
        }
        return n;
    }

    private static void exigirOrdem(String campo, LocalDateTime antes, LocalDateTime depois, String mensagem) {
        if (antes != null && depois != null && depois.isBefore(antes)) {
            throw new DadosInvalidosException(campo, mensagem);
        }
    }

    private static boolean urlValida(String url) {
        try {
            URI u = URI.create(url.trim());
            return ("http".equals(u.getScheme()) || "https".equals(u.getScheme())) && u.getHost() != null;
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    /** Monta a resposta. Para aluno fora da janela: sem detalhes e com o texto de restrição do Moodle. */
    AtividadeResponse resposta(Atividade a, boolean ocultarSeIndisponivel) {
        boolean disponivel = a.estaNaJanela(LocalDateTime.now(clock));
        RestricaoResponse restricao = disponivel ? null : new RestricaoResponse(textoRestricao(a));
        Map<String, Object> detalhes = (!disponivel && ocultarSeIndisponivel) ? Map.of() : detalhes(a);
        return new AtividadeResponse(a.getId(), a.getSecao().getId(), cursoId(a), a.tipo(), a.getTitulo(),
                (!disponivel && ocultarSeIndisponivel) ? null : a.getDescricaoHtml(), a.isVisivel(), a.getDisponivelDe(), a.getDisponivelAte(), disponivel, restricao,
                icone(a), detalhes);
    }

    private static String textoRestricao(Atividade a) {
        List<String> partes = new ArrayList<>();
        if (a.getDisponivelDe() != null) {
            partes.add("a partir de " + Datas.curta(a.getDisponivelDe()));
        }
        if (a.getDisponivelAte() != null) {
            partes.add("até " + Datas.curta(a.getDisponivelAte()));
        }
        return "Não disponível a menos que: " + String.join(" e ", partes);
    }

    private static String icone(Atividade a) {
        return switch (a) {
            case Tarefa t -> "assign";
            case Questionario q -> "quiz";
            case Forum f -> "forum";
            case Arquivo arq -> "resource";
            case Link l -> "url";
            default -> "label";
        };
    }

    private static Map<String, Object> detalhes(Atividade a) {
        Map<String, Object> d = new LinkedHashMap<>();
        switch (a) {
            case Tarefa t -> {
                d.put("abertura", t.getAbertura());
                d.put("vencimento", t.getVencimento());
                d.put("dataLimite", t.getDataLimite());
                d.put("notaMaxima", t.getNotaMaxima());
                d.put("permiteTexto", t.getPermiteTexto());
                d.put("permiteArquivo", t.getPermiteArquivo());
            }
            case Questionario q -> {
                d.put("abertura", q.getAbertura());
                d.put("fechamento", q.getFechamento());
                d.put("tempoLimiteMin", q.getTempoLimiteMin());
                d.put("tentativasPermitidas", q.getTentativasPermitidas());
                d.put("notaMaxima", q.getNotaMaxima());
            }
            case Link l -> d.put("url", l.getUrl());
            case Arquivo arq -> {
                if (arq.getArquivo() != null) {
                    d.put("arquivoId", arq.getArquivo().getId());
                    d.put("nomeArquivo", arq.getArquivo().getNomeOriginal());
                    d.put("tamanho", arq.getArquivo().getTamanho());
                    d.put("tipoMime", arq.getArquivo().getTipoMime());
                }
            }
            case Forum f -> d.put("tipoForum", f.getTipoForum());
            default -> {
            }
        }
        d.values().removeIf(v -> v == null);
        return d;
    }
}
