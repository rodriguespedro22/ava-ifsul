package br.edu.ifsul.apnp.service;

import br.edu.ifsul.apnp.dto.arquivo.ArquivoResponse;
import br.edu.ifsul.apnp.entity.ArquivoArmazenado;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.PapelGlobal;
import br.edu.ifsul.apnp.exception.AcessoNegadoException;
import br.edu.ifsul.apnp.exception.DadosInvalidosException;
import br.edu.ifsul.apnp.exception.RecursoNaoEncontradoException;
import br.edu.ifsul.apnp.repository.ArquivoArmazenadoRepository;
import jakarta.persistence.EntityManager;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import br.edu.ifsul.apnp.entity.Arquivo;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/** Guarda os arquivos em disco (fora do banco) e controla quem pode baixá-los. */
@Service
@Transactional
public class ArquivoService {

    private final ArquivoArmazenadoRepository arquivos;
    private final ControleAcesso acesso;
    private final EntityManager em;
    private final Clock clock;
    private final Path pasta;

    public ArquivoService(ArquivoArmazenadoRepository arquivos, ControleAcesso acesso, EntityManager em, Clock clock,
                          @Value("${app.uploads.dir}") String pasta) {
        this.arquivos = arquivos;
        this.acesso = acesso;
        this.em = em;
        this.clock = clock;
        this.pasta = Path.of(pasta).toAbsolutePath().normalize();
    }

    public ArquivoResponse salvar(MultipartFile arquivo) {
        if (arquivo == null || arquivo.isEmpty()) {
            throw new DadosInvalidosException("arquivo", "Arquivo vazio");
        }
        String nome = arquivo.getOriginalFilename() == null ? "arquivo" : Path.of(arquivo.getOriginalFilename()).getFileName().toString();
        try {
            Files.createDirectories(pasta);
            Path destino = pasta.resolve(UUID.randomUUID().toString());
            arquivo.transferTo(destino);
            return ArquivoResponse.de(registrar(nome, arquivo.getContentType(), arquivo.getSize(), destino));
        } catch (IOException e) {
            throw new UncheckedIOException("Falha ao gravar o arquivo", e);
        }
    }

    /** Registra um arquivo a partir de bytes (usado pelos dados de exemplo). */
    public ArquivoArmazenado salvarBytes(String nome, String tipoMime, byte[] conteudo, Usuario dono) {
        try {
            Files.createDirectories(pasta);
            Path destino = pasta.resolve(UUID.randomUUID().toString());
            Files.write(destino, conteudo);
            ArquivoArmazenado a = novo(nome, tipoMime, conteudo.length, destino);
            a.setEnviadoPor(dono);
            return arquivos.save(a);
        } catch (IOException e) {
            throw new UncheckedIOException("Falha ao gravar o arquivo", e);
        }
    }

    @Transactional(readOnly = true)
    public ArquivoArmazenado paraDownload(Long id) {
        ArquivoArmazenado a = entidade(id);
        if (!podeBaixar(a)) {
            throw new AcessoNegadoException("Você não tem permissão para baixar este arquivo");
        }
        return a;
    }

    public Resource conteudo(ArquivoArmazenado a) {
        return new FileSystemResource(Path.of(a.getCaminhoDisco()));
    }

    @Transactional(readOnly = true)
    public ArquivoArmazenado entidade(Long id) {
        return arquivos.findById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Arquivo não encontrado"));
    }

    /** Admin, quem enviou, inscritos no curso de um recurso "Arquivo" ou professores do curso de um envio. */
    private boolean podeBaixar(ArquivoArmazenado a) {
        Usuario u = acesso.atual();
        if (u.getPapelGlobal() == PapelGlobal.ADMIN
                || (a.getEnviadoPor() != null && a.getEnviadoPor().getId().equals(u.getId()))) {
            return true;
        }
        // Recurso "Arquivo": professor do curso sempre; aluno só se algum recurso que aponta para o arquivo estiver liberado.
        List<Arquivo> recursos = em.createQuery("select r from Arquivo r where r.arquivo.id = :id", Arquivo.class)
                .setParameter("id", a.getId()).getResultList();
        LocalDateTime agora = LocalDateTime.now(clock);
        for (Arquivo r : recursos) {
            PapelCurso papel = acesso.papelNoCurso(r.getSecao().getCurso().getId());
            if (papel == PapelCurso.PROFESSOR || (papel == PapelCurso.ALUNO && AtividadeService.liberadaParaAluno(r, agora))) {
                return true;
            }
        }
        List<Long> cursosEnvio = em.createQuery(
                "select e.tarefa.secao.curso.id from Envio e join e.arquivos f where f.id = :id", Long.class)
                .setParameter("id", a.getId()).getResultList();
        return cursosEnvio.stream().anyMatch(acesso::ehProfessorDoCurso);
    }

    private ArquivoArmazenado registrar(String nome, String tipo, long tamanho, Path destino) {
        ArquivoArmazenado a = novo(nome, tipo, tamanho, destino);
        a.setEnviadoPor(acesso.atual());
        return arquivos.save(a);
    }

    private ArquivoArmazenado novo(String nome, String tipo, long tamanho, Path destino) {
        ArquivoArmazenado a = new ArquivoArmazenado();
        a.setNomeOriginal(nome);
        a.setTipoMime(tipo == null ? "application/octet-stream" : tipo);
        a.setTamanho(tamanho);
        a.setCaminhoDisco(destino.toString());
        a.setEnviadoEm(LocalDateTime.now(clock));
        return a;
    }
}
