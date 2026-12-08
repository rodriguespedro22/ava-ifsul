package br.edu.ifsul.apnp.service;

import br.edu.ifsul.apnp.dto.secao.SecaoRequest;
import br.edu.ifsul.apnp.dto.secao.SecaoResponse;
import br.edu.ifsul.apnp.entity.Curso;
import br.edu.ifsul.apnp.entity.Secao;
import br.edu.ifsul.apnp.exception.DadosInvalidosException;
import br.edu.ifsul.apnp.exception.RecursoNaoEncontradoException;
import br.edu.ifsul.apnp.exception.RegraDeNegocioException;
import br.edu.ifsul.apnp.repository.SecaoRepository;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class SecaoService {

    private final SecaoRepository secoes;
    private final CursoService cursos;
    private final ControleAcesso acesso;

    public SecaoResponse criar(Long cursoId, SecaoRequest r) {
        Curso curso = cursos.entidade(cursoId);
        acesso.exigirProfessorDoCurso(cursoId);
        Secao s = new Secao();
        s.setCurso(curso);
        s.setOrdem(curso.getSecoes().stream().mapToInt(Secao::getOrdem).max().orElse(-1) + 1);
        preencher(s, r);
        curso.getSecoes().add(s);
        return resposta(secoes.save(s));
    }

    public SecaoResponse atualizar(Long id, SecaoRequest r) {
        Secao s = entidade(id);
        acesso.exigirProfessorDoCurso(s.getCurso().getId());
        preencher(s, r);
        return resposta(s);
    }

    public void excluir(Long id) {
        Secao s = entidade(id);
        acesso.exigirProfessorDoCurso(s.getCurso().getId());
        if (s.getOrdem() == 0) {
            throw new RegraDeNegocioException("A seção Geral não pode ser excluída");
        }
        s.getCurso().getSecoes().remove(s);
        secoes.delete(s);
    }

    /** Troca a seção de lugar com a vizinha de cima ou de baixo. A seção Geral (ordem 0) fica fixa. */
    public void mover(Long id, String direcao) {
        Secao s = entidade(id);
        acesso.exigirProfessorDoCurso(s.getCurso().getId());
        if (!"cima".equals(direcao) && !"baixo".equals(direcao)) {
            throw new DadosInvalidosException("direcao", "Direção deve ser cima ou baixo");
        }
        List<Secao> lista = secoes.findByCursoIdOrderByOrdem(s.getCurso().getId());
        int i = lista.indexOf(s);
        int j = "cima".equals(direcao) ? i - 1 : i + 1;
        if (i <= 0 || j <= 0 || j >= lista.size()) {
            return;
        }
        Secao outra = lista.get(j);
        int ordem = s.getOrdem();
        s.setOrdem(outra.getOrdem());
        outra.setOrdem(ordem);
    }

    @Transactional(readOnly = true)
    public Secao entidade(Long id) {
        return secoes.findById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Seção não encontrada"));
    }

    private void preencher(Secao s, SecaoRequest r) {
        s.setTitulo(r.titulo().trim());
        s.setResumoHtml(r.resumoHtml());
        s.setVisivel(r.visivel() == null || r.visivel());
    }

    private SecaoResponse resposta(Secao s) {
        return new SecaoResponse(s.getId(), s.getOrdem(), s.getTitulo(), s.getResumoHtml(), s.isVisivel(), List.of());
    }
}
