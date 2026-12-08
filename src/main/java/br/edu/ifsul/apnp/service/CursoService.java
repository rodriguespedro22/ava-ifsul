package br.edu.ifsul.apnp.service;

import br.edu.ifsul.apnp.dto.curso.CursoRequest;
import br.edu.ifsul.apnp.dto.curso.CursoResponse;
import br.edu.ifsul.apnp.entity.Curso;
import br.edu.ifsul.apnp.entity.Matricula;
import br.edu.ifsul.apnp.entity.Secao;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import br.edu.ifsul.apnp.entity.enums.PapelGlobal;
import br.edu.ifsul.apnp.exception.AcessoNegadoException;
import br.edu.ifsul.apnp.exception.DadosInvalidosException;
import br.edu.ifsul.apnp.exception.RecursoNaoEncontradoException;
import br.edu.ifsul.apnp.exception.RegraDeNegocioException;
import br.edu.ifsul.apnp.repository.CursoRepository;
import br.edu.ifsul.apnp.repository.MatriculaRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class CursoService {

    private final CursoRepository cursos;
    private final MatriculaRepository matriculas;
    private final ControleAcesso acesso;
    private final Clock clock;

    /** Admin vê todos; demais usuários veem só os cursos em que estão inscritos (alunos: só os visíveis). */
    @Transactional(readOnly = true)
    public List<CursoResponse> listar(String situacao, String busca) {
        Usuario u = acesso.atual();
        List<CursoResponse> base;
        if (u.getPapelGlobal() == PapelGlobal.ADMIN) {
            base = cursos.findAll().stream().map(c -> CursoResponse.de(c, PapelCurso.PROFESSOR)).toList();
        } else {
            base = matriculas.findByUsuarioId(u.getId()).stream()
                    .filter(m -> m.getCurso().isVisivel() || m.getPapel() == PapelCurso.PROFESSOR)
                    .map(m -> CursoResponse.de(m.getCurso(), m.getPapel()))
                    .toList();
        }
        LocalDate hoje = LocalDate.now(clock);
        String termo = busca == null ? "" : busca.trim().toLowerCase(Locale.ROOT);
        return base.stream()
                .filter(c -> situacao == null || situacao.isBlank() || situacao.equals("todos") || situacao(c, hoje).equals(situacao))
                .filter(c -> termo.isEmpty() || c.nomeCompleto().toLowerCase(Locale.ROOT).contains(termo)
                        || c.nomeBreve().toLowerCase(Locale.ROOT).contains(termo))
                .sorted(Comparator.comparing(CursoResponse::nomeCompleto))
                .toList();
    }

    /** "andamento", "futuros" ou "passados", pelas datas de início e fim. */
    static String situacao(CursoResponse c, LocalDate hoje) {
        if (c.dataInicio() != null && hoje.isBefore(c.dataInicio())) {
            return "futuros";
        }
        if (c.dataFim() != null && hoje.isAfter(c.dataFim())) {
            return "passados";
        }
        return "andamento";
    }

    @Transactional(readOnly = true)
    public CursoResponse buscar(Long id) {
        Curso c = entidade(id);
        PapelCurso papel = acesso.exigirMatriculado(id);
        if (!c.isVisivel() && papel == PapelCurso.ALUNO) {
            throw new AcessoNegadoException("Este curso não está disponível para estudantes");
        }
        return CursoResponse.de(c, papel);
    }

    public CursoResponse criar(CursoRequest r) {
        acesso.exigirAdmin();
        validar(r);
        if (cursos.existsByNomeBreve(r.nomeBreve().trim())) {
            throw new RegraDeNegocioException("O nome breve já é usado por outro curso");
        }
        Curso c = new Curso();
        preencher(c, r);
        Secao geral = new Secao();
        geral.setCurso(c);
        geral.setOrdem(0);
        geral.setTitulo("Geral");
        c.getSecoes().add(geral);
        return CursoResponse.de(cursos.save(c), PapelCurso.PROFESSOR);
    }

    public CursoResponse atualizar(Long id, CursoRequest r) {
        acesso.exigirAdmin();
        validar(r);
        Curso c = entidade(id);
        if (cursos.existsByNomeBreveAndIdNot(r.nomeBreve().trim(), id)) {
            throw new RegraDeNegocioException("O nome breve já é usado por outro curso");
        }
        preencher(c, r);
        return CursoResponse.de(c, PapelCurso.PROFESSOR);
    }

    public void excluir(Long id) {
        acesso.exigirAdmin();
        Curso c = entidade(id);
        for (Matricula m : List.copyOf(c.getMatriculas())) {
            m.getUsuario().getMatriculas().remove(m);
        }
        cursos.delete(c);
    }

    @Transactional(readOnly = true)
    public Curso entidade(Long id) {
        return cursos.findById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Curso não encontrado"));
    }

    private void validar(CursoRequest r) {
        if (r.dataInicio() != null && r.dataFim() != null && r.dataFim().isBefore(r.dataInicio())) {
            throw new DadosInvalidosException("dataFim", "A data de término deve ser posterior à data de início");
        }
    }

    private void preencher(Curso c, CursoRequest r) {
        c.setNomeCompleto(r.nomeCompleto().trim());
        c.setNomeBreve(r.nomeBreve().trim());
        c.setCategoria(r.categoria().trim());
        c.setResumo(r.resumo());
        c.setDataInicio(r.dataInicio());
        c.setDataFim(r.dataFim());
        c.setVisivel(r.visivel() == null || r.visivel());
    }
}
