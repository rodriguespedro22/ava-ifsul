package br.edu.ifsul.apnp.service;

import br.edu.ifsul.apnp.dto.forum.DiscussaoDetalhe;
import br.edu.ifsul.apnp.dto.forum.DiscussaoRequest;
import br.edu.ifsul.apnp.dto.forum.DiscussaoResumo;
import br.edu.ifsul.apnp.dto.forum.PostResponse;
import br.edu.ifsul.apnp.dto.forum.RespostaForumRequest;
import br.edu.ifsul.apnp.entity.Atividade;
import br.edu.ifsul.apnp.entity.Discussao;
import br.edu.ifsul.apnp.entity.Forum;
import br.edu.ifsul.apnp.entity.RespostaForum;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import br.edu.ifsul.apnp.entity.enums.TipoForum;
import br.edu.ifsul.apnp.exception.AcessoNegadoException;
import br.edu.ifsul.apnp.exception.DadosInvalidosException;
import br.edu.ifsul.apnp.exception.RecursoNaoEncontradoException;
import br.edu.ifsul.apnp.repository.AtividadeRepository;
import br.edu.ifsul.apnp.repository.DiscussaoRepository;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.HtmlUtils;

/**
 * Fórum: tópicos e respostas. Em fórum de AVISOS só professor/admin abre tópico; em GERAL qualquer matriculado.
 * Qualquer matriculado responde. As mensagens chegam em texto puro e são guardadas como HTML escapado.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class ForumService {

    private static final int MAX_ASSUNTO = 255;
    private static final int MAX_MENSAGEM = 20_000;

    private final AtividadeRepository atividades;
    private final DiscussaoRepository discussoes;
    private final ControleAcesso acesso;
    private final Clock clock;

    @Transactional(readOnly = true)
    public List<DiscussaoResumo> listar(Long forumId) {
        Forum f = forumVisivel(forumId);
        return discussoes.findByForumIdOrderByCriadaEmDesc(f.getId()).stream().map(ForumService::resumo).toList();
    }

    public DiscussaoDetalhe criarDiscussao(Long forumId, DiscussaoRequest r) {
        Forum f = forumVisivel(forumId);
        if (f.getTipoForum() == TipoForum.AVISOS && !podeModerar(f)) {
            throw new AcessoNegadoException("Apenas professores podem publicar avisos");
        }
        Map<String, String> erros = new LinkedHashMap<>();
        String assunto = r.assunto() == null ? "" : r.assunto().strip();
        if (assunto.isEmpty()) {
            erros.put("assunto", "Obrigatório");
        } else if (assunto.length() > MAX_ASSUNTO) {
            erros.put("assunto", "Máximo de " + MAX_ASSUNTO + " caracteres");
        }
        validarMensagem(r.mensagem(), erros);
        if (!erros.isEmpty()) {
            throw new DadosInvalidosException("Verifique os campos destacados", erros);
        }
        Discussao d = new Discussao();
        d.setForum(f);
        d.setAutor(acesso.atual());
        d.setAssunto(assunto);
        d.setMensagemHtml(paraHtml(r.mensagem()));
        d.setCriadaEm(LocalDateTime.now(clock));
        return detalhe(discussoes.save(d));
    }

    @Transactional(readOnly = true)
    public DiscussaoDetalhe ver(Long id) {
        Discussao d = discussao(id);
        forumVisivel(d.getForum().getId());
        return detalhe(d);
    }

    public DiscussaoDetalhe responder(Long id, RespostaForumRequest r) {
        Discussao d = discussao(id);
        forumVisivel(d.getForum().getId());
        Map<String, String> erros = new LinkedHashMap<>();
        validarMensagem(r.mensagem(), erros);
        if (!erros.isEmpty()) {
            throw new DadosInvalidosException("Verifique os campos destacados", erros);
        }
        RespostaForum resposta = new RespostaForum();
        resposta.setDiscussao(d);
        resposta.setAutor(acesso.atual());
        resposta.setMensagemHtml(paraHtml(r.mensagem()));
        resposta.setCriadaEm(LocalDateTime.now(clock));
        d.getRespostas().add(resposta);
        return detalhe(discussoes.saveAndFlush(d));
    }

    public void excluir(Long id) {
        Discussao d = discussao(id);
        forumVisivel(d.getForum().getId());
        if (!podeExcluir(d)) {
            throw new AcessoNegadoException("Você não pode excluir este tópico");
        }
        discussoes.delete(d);
    }

    // ---------- auxiliares ----------

    /** Exige matrícula no curso; aluno só acessa fórum liberado (mesma regra de AtividadeService). */
    private Forum forumVisivel(Long id) {
        Atividade a = atividades.findById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Fórum não encontrado"));
        if (!(a instanceof Forum f)) {
            throw new RecursoNaoEncontradoException("Fórum não encontrado");
        }
        PapelCurso papel = acesso.exigirMatriculado(cursoId(f));
        if (papel == PapelCurso.ALUNO && !AtividadeService.liberadaParaAluno(f, LocalDateTime.now(clock))) {
            throw new AcessoNegadoException("Esta atividade não está disponível");
        }
        return f;
    }

    private Discussao discussao(Long id) {
        return discussoes.findById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Tópico não encontrado"));
    }

    private boolean podeModerar(Forum f) {
        return acesso.ehAdmin() || acesso.ehProfessorDoCurso(cursoId(f));
    }

    private boolean podeExcluir(Discussao d) {
        return podeModerar(d.getForum()) || d.getAutor().getId().equals(acesso.idAtual());
    }

    private static void validarMensagem(String mensagem, Map<String, String> erros) {
        if (mensagem == null || mensagem.isBlank()) {
            erros.put("mensagem", "Obrigatório");
        } else if (mensagem.length() > MAX_MENSAGEM) {
            erros.put("mensagem", "Máximo de " + MAX_MENSAGEM + " caracteres");
        }
    }

    /** Texto puro → HTML seguro: escapa tudo e transforma quebras de linha em &lt;br&gt;. */
    static String paraHtml(String texto) {
        return HtmlUtils.htmlEscape(texto.strip()).replace("\r\n", "\n").replace("\n", "<br>");
    }

    private static Long cursoId(Atividade a) {
        return a.getSecao().getCurso().getId();
    }

    private static String iniciais(Usuario u) {
        return (u.getNome().substring(0, 1) + u.getSobrenome().substring(0, 1)).toUpperCase();
    }

    private static DiscussaoResumo resumo(Discussao d) {
        List<RespostaForum> rs = d.getRespostas();
        RespostaForum ultima = rs.isEmpty() ? null : rs.getLast();
        Usuario ultimoAutor = ultima == null ? d.getAutor() : ultima.getAutor();
        return new DiscussaoResumo(d.getId(), d.getAssunto(), d.getAutor().nomeCompleto(), iniciais(d.getAutor()), d.getCriadaEm(),
                rs.size(), ultimoAutor.nomeCompleto(), ultima == null ? d.getCriadaEm() : ultima.getCriadaEm());
    }

    private DiscussaoDetalhe detalhe(Discussao d) {
        List<PostResponse> posts = new ArrayList<>();
        posts.add(new PostResponse(d.getId(), d.getAutor().getId(), d.getAutor().nomeCompleto(), iniciais(d.getAutor()),
                d.getCriadaEm(), d.getMensagemHtml()));
        for (RespostaForum r : d.getRespostas()) {
            posts.add(new PostResponse(r.getId(), r.getAutor().getId(), r.getAutor().nomeCompleto(), iniciais(r.getAutor()),
                    r.getCriadaEm(), r.getMensagemHtml()));
        }
        Forum f = d.getForum();
        return new DiscussaoDetalhe(d.getId(), f.getId(), f.getTitulo(), cursoId(f), d.getAssunto(), posts, podeExcluir(d));
    }
}
