package br.edu.ifsul.apnp.config;

import br.edu.ifsul.apnp.entity.Alternativa;
import br.edu.ifsul.apnp.entity.Arquivo;
import br.edu.ifsul.apnp.entity.ArquivoArmazenado;
import br.edu.ifsul.apnp.entity.Atividade;
import br.edu.ifsul.apnp.entity.Curso;
import br.edu.ifsul.apnp.entity.Discussao;
import br.edu.ifsul.apnp.entity.Envio;
import br.edu.ifsul.apnp.entity.Forum;
import br.edu.ifsul.apnp.entity.Link;
import br.edu.ifsul.apnp.entity.Matricula;
import br.edu.ifsul.apnp.entity.Questao;
import br.edu.ifsul.apnp.entity.Questionario;
import br.edu.ifsul.apnp.entity.Rotulo;
import br.edu.ifsul.apnp.entity.Secao;
import br.edu.ifsul.apnp.entity.Tarefa;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.PapelCurso;
import br.edu.ifsul.apnp.entity.enums.PapelGlobal;
import br.edu.ifsul.apnp.entity.enums.StatusEnvio;
import br.edu.ifsul.apnp.entity.enums.TipoForum;
import br.edu.ifsul.apnp.entity.enums.TipoQuestao;
import br.edu.ifsul.apnp.repository.CursoRepository;
import br.edu.ifsul.apnp.repository.DiscussaoRepository;
import br.edu.ifsul.apnp.repository.EnvioRepository;
import br.edu.ifsul.apnp.repository.MatriculaRepository;
import br.edu.ifsul.apnp.repository.UsuarioRepository;
import br.edu.ifsul.apnp.service.ArquivoService;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Dados de demonstração (nomes fictícios), carregados só com o banco vazio.
 * Todas as contas usam a senha {@value #SENHA}. Datas relativas a "hoje" para a demo nunca envelhecer.
 */
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.seed", havingValue = "true", matchIfMissing = true)
public class SeedDados implements CommandLineRunner {

    public static final String SENHA = "Apnp@2026";
    private static final Logger LOG = LoggerFactory.getLogger(SeedDados.class);
    private static final String CATEGORIA = "Campus Charqueadas / Ensino Superior / Tecnólogo em Sistemas para Internet";

    private final UsuarioRepository usuarios;
    private final CursoRepository cursos;
    private final MatriculaRepository matriculas;
    private final EnvioRepository envios;
    private final DiscussaoRepository discussoes;
    private final ArquivoService arquivos;
    private final PasswordEncoder encoder;
    private final Clock clock;

    private LocalDateTime agora;

    @Override
    @Transactional
    public void run(String... args) {
        if (usuarios.count() > 0) {
            return;
        }
        agora = LocalDateTime.now(clock).withSecond(0).withNano(0);
        String hash = encoder.encode(SENHA);
        usuario("admin", "Administrador", "do Sistema", PapelGlobal.ADMIN, hash);
        Usuario ana = usuario("prof.ana", "Ana Beatriz", "Moreira", PapelGlobal.USUARIO, hash);
        Usuario carlos = usuario("prof.carlos", "Carlos Eduardo", "Lima", PapelGlobal.USUARIO, hash);
        List<Usuario> alunos = List.of(
                usuario("aluno1", "Lucas", "Ferreira", PapelGlobal.USUARIO, hash),
                usuario("aluno2", "Mariana", "Costa", PapelGlobal.USUARIO, hash),
                usuario("aluno3", "Rafael", "Souza", PapelGlobal.USUARIO, hash),
                usuario("aluno4", "Juliana", "Alves", PapelGlobal.USUARIO, hash),
                usuario("aluno5", "Gabriel", "Rocha", PapelGlobal.USUARIO, hash),
                usuario("aluno6", "Camila", "Martins", PapelGlobal.USUARIO, hash));

        backend(ana, alunos);
        frontend(carlos, alunos);
        LOG.info("Dados de exemplo criados. Contas: admin, prof.ana, prof.carlos, aluno1..aluno6 (senha {})", SENHA);
    }

    private void backend(Usuario prof, List<Usuario> alunos) {
        Curso c = curso("[2026.2] TSI-4AN - Desenvolvimento de Back-end II", "CH_TSI_4AN_DBE2_2026.2", prof, alunos);
        Secao geral = c.getSecoes().get(0);
        Forum avisos = forum(geral, "Avisos");
        rotulo(geral, "<p>Em casos de dúvida, entrar em contato pelo fórum de avisos ou pelas mensagens do Moodle.</p>");

        Secao s1 = secao(c, "Orientação à objetos no back-end - 11/08", null);
        arquivo(s1, "1.1 Revisão de Programação Orientada a Objetos", "revisao-poo.pdf", prof);
        Tarefa lista = tarefa(s1, "Entrega lista", agora.minusDays(118), agora.minusDays(118).plusHours(5), null);
        Secao s2 = secao(c, "Acessando Banco de Dados / introdução Spring - 08/09 e 15/09", null);
        link(s2, "Spring Initializr API REST", "https://start.spring.io");
        tarefa(s2, "Desafio - vale 1 ponto garantido na prova", agora.minusDays(91), agora.minusDays(84), null);
        Secao s3 = secao(c, "Manipulação de Arquivos e Mídias - REMOTO 22/09",
                "<p>Segue pasta zipada do exemplo completo de manipulação de documentos no Spring Boot. "
                        + "Vocês devem ter o Java 17 para conseguir compilar.</p>");
        arquivo(s3, "backend2-arquivos-midias", "arquivos-midias.pdf", prof);
        Secao s4 = secao(c, "Simulado 06/10", null);
        questionario(s4, "Simulado POO Java", agora.minusDays(1), agora.plusDays(6));
        Secao s5 = secao(c, "Aula 03/11 - Trabalho Final, escopo e JSON vs XML", null);
        arquivo(s5, "Trabalho Final", "trabalho-final-backend.pdf", prof);
        tarefa(s5, "Escopo Trabalho Final", agora.minusDays(35), agora.plusDays(5).withHour(23).withMinute(59), null);
        Secao s6 = secao(c, "Entrega Trabalho Final",
                "<p>Utilize este espaço para realizar a entrega do Trabalho Final, anexando um arquivo ZIP contendo o "
                        + "projeto completo ou informando o link do repositório no GitHub.</p>");
        tarefa(s6, "Entrega Trabalho Final", agora.minusDays(7), agora.plusDays(20).withHour(23).withMinute(59),
                agora.plusDays(25).withHour(23).withMinute(59));
        Link proxima = link(s6, "Material da próxima aula", "https://docs.spring.io/spring-boot/");
        proxima.setDisponivelDe(agora.plusDays(2).withHour(19).withMinute(0));
        Tarefa recuperacao = tarefa(s6, "Recuperação final", agora, agora.plusDays(7), null);
        recuperacao.setVisivel(false);
        cursos.flush();

        aviso(avisos, prof, "Bem-vindos à disciplina",
                "<p>Olá, pessoal! Neste espaço serão publicados os avisos da disciplina de Back-end II.</p>");
        envio(lista, alunos.get(0), "Lista resolvida no repositório: github.com/aluno/lista-poo", new BigDecimal("9.00"),
                "Ótimo trabalho!", prof);
        envio(lista, alunos.get(1), "Segue a minha lista.", new BigDecimal("7.50"), "Revise o exercício 3.", prof);
        envio(lista, alunos.get(2), "Entrega da lista.", null, null, null);
    }

    private void frontend(Usuario prof, List<Usuario> alunos) {
        Curso c = curso("[2026.2] TSI-4AN - Desenvolvimento Front-end III", "CH_TSI_4AN_DFE3_2026.2", prof, alunos);
        Secao geral = c.getSecoes().get(0);
        Forum avisos = forum(geral, "Avisos");
        Secao s1 = secao(c, "Introdução disciplina", null);
        arquivo(s1, "revisao POO", "revisao-poo-js.pdf", prof);
        Secao s2 = secao(c, "Aula - atividade Objetos 28/08", null);
        arquivo(s2, "02 - Exercicios", "exercicios-objetos.pdf", prof);
        tarefa(s2, "Atividade de aula assincrona", agora.minusDays(102), agora.minusDays(100), null);
        Secao s3 = secao(c, "Problemas com this e uso de arrow functions - remoto 25/09",
                "<p>Para essa semana, gostaria que vocês se atentassem para o problema do uso do <strong>this</strong> "
                        + "com funções clássicas e como as arrow functions resolvem isso.</p>");
        link(s3, "Como objetos nativos se relacionam com a cadeia prototípica",
                "https://developer.mozilla.org/pt-BR/docs/Web/JavaScript/Inheritance_and_the_prototype_chain");
        Secao s4 = secao(c, "Simulado prova", null);
        questionario(s4, "Simulado JavaScript", agora.minusDays(2), agora.plusDays(3));
        Secao s5 = secao(c, "Etapa 1 - Trabalho Final", null);
        tarefa(s5, "Tarefa 01 — Proposta Inicial do Trabalho Final", agora.minusDays(39),
                agora.plusDays(2).withHour(23).withMinute(59), null);
        Secao s6 = secao(c, "Entrega Trabalho Final", null);
        tarefa(s6, "Entrega Trabalho Final", agora.minusDays(7), agora.plusDays(10).withHour(23).withMinute(59), null);
        cursos.flush();
        aviso(avisos, prof, "Trabalho final pode ser o mesmo de Back-end II",
                "<p>É possível utilizar o mesmo projeto nas disciplinas de Back-end II e Front-end III, desde que todos "
                        + "os requisitos exigidos em ambas sejam atendidos.</p>");
    }

    private Usuario usuario(String username, String nome, String sobrenome, PapelGlobal papel, String hash) {
        Usuario u = new Usuario();
        u.setUsername(username);
        u.setEmail(username.replace(".", "") + "@apnp.local");
        u.setNome(nome);
        u.setSobrenome(sobrenome);
        u.setCidade("Charqueadas");
        u.setPapelGlobal(papel);
        u.setSenhaHash(hash);
        return usuarios.save(u);
    }

    private Curso curso(String nome, String breve, Usuario prof, List<Usuario> alunos) {
        Curso c = new Curso();
        c.setNomeCompleto(nome);
        c.setNomeBreve(breve);
        c.setCategoria(CATEGORIA);
        c.setDataInicio(LocalDate.of(2026, 8, 1));
        c.setDataFim(agora.toLocalDate().plusDays(30));
        Secao geral = new Secao();
        geral.setCurso(c);
        geral.setOrdem(0);
        geral.setTitulo("Geral");
        c.getSecoes().add(geral);
        cursos.save(c);
        matriculas.save(new Matricula(prof, c, PapelCurso.PROFESSOR));
        alunos.forEach(a -> matriculas.save(new Matricula(a, c, PapelCurso.ALUNO)));
        return c;
    }

    private Secao secao(Curso c, String titulo, String resumo) {
        Secao s = new Secao();
        s.setCurso(c);
        s.setOrdem(c.getSecoes().size());
        s.setTitulo(titulo);
        s.setResumoHtml(resumo);
        c.getSecoes().add(s);
        return s;
    }

    private <T extends Atividade> T add(Secao s, T a, String titulo) {
        a.setSecao(s);
        a.setOrdem(s.getAtividades().size());
        a.setTitulo(titulo);
        s.getAtividades().add(a);
        return a;
    }

    private Forum forum(Secao s, String titulo) {
        Forum f = add(s, new Forum(), titulo);
        f.setTipoForum(TipoForum.AVISOS);
        return f;
    }

    private void rotulo(Secao s, String html) {
        Rotulo r = add(s, new Rotulo(), "Rótulo");
        r.setDescricaoHtml(html);
    }

    private Link link(Secao s, String titulo, String url) {
        Link l = add(s, new Link(), titulo);
        l.setUrl(url);
        return l;
    }

    private void arquivo(Secao s, String titulo, String nomeArquivo, Usuario dono) {
        ArquivoArmazenado a = arquivos.salvarBytes(nomeArquivo, "application/pdf", pdf(titulo), dono);
        Arquivo r = add(s, new Arquivo(), titulo);
        r.setArquivo(a);
    }

    private Tarefa tarefa(Secao s, String titulo, LocalDateTime abertura, LocalDateTime vencimento, LocalDateTime limite) {
        Tarefa t = add(s, new Tarefa(), titulo);
        t.setAbertura(abertura);
        t.setVencimento(vencimento);
        t.setDataLimite(limite);
        t.setNotaMaxima(new BigDecimal("10.00"));
        t.setDescricaoHtml("<p>Envie a sua resolução como texto online ou anexe os arquivos.</p>");
        return t;
    }

    private void questionario(Secao s, String titulo, LocalDateTime abertura, LocalDateTime fechamento) {
        Questionario q = add(s, new Questionario(), titulo);
        q.setAbertura(abertura);
        q.setFechamento(fechamento);
        q.setTempoLimiteMin(20);
        q.setTentativasPermitidas(2);
        q.setNotaMaxima(new BigDecimal("10.00"));
        q.setDescricaoHtml("<p>Simulado com questões de múltipla escolha. Você tem 20 minutos e 2 tentativas.</p>");
        questao(q, "Qual pilar da orientação a objetos esconde os detalhes internos de uma classe?",
                "Encapsulamento", "Herança", "Polimorfismo", "Sobrecarga");
        questao(q, "Em Spring Boot, qual anotação marca uma classe que trata requisições REST?",
                "@RestController", "@Entity", "@Repository", "@Column");
        questao(q, "Qual método HTTP é o mais adequado para atualizar um recurso existente?",
                "PUT", "GET", "POST", "TRACE");
        Questao vf = new Questao();
        vf.setQuestionario(q);
        vf.setOrdem(3);
        vf.setTipo(TipoQuestao.VERDADEIRO_FALSO);
        vf.setEnunciado("Um DTO deve expor todos os campos da entidade, inclusive a senha.");
        vf.getAlternativas().add(alternativa(vf, "Verdadeiro", false));
        vf.getAlternativas().add(alternativa(vf, "Falso", true));
        q.getQuestoes().add(vf);
    }

    private void questao(Questionario q, String enunciado, String correta, String... erradas) {
        Questao x = new Questao();
        x.setQuestionario(q);
        x.setOrdem(q.getQuestoes().size());
        x.setTipo(TipoQuestao.MULTIPLA_ESCOLHA);
        x.setEnunciado(enunciado);
        x.getAlternativas().add(alternativa(x, correta, true));
        for (String e : erradas) {
            x.getAlternativas().add(alternativa(x, e, false));
        }
        q.getQuestoes().add(x);
    }

    private static Alternativa alternativa(Questao q, String texto, boolean correta) {
        Alternativa a = new Alternativa();
        a.setQuestao(q);
        a.setTexto(texto);
        a.setCorreta(correta);
        return a;
    }

    private void aviso(Forum f, Usuario autor, String assunto, String html) {
        Discussao d = new Discussao();
        d.setForum(f);
        d.setAutor(autor);
        d.setAssunto(assunto);
        d.setMensagemHtml(html);
        d.setCriadaEm(agora.minusDays(3));
        discussoes.save(d);
    }

    private void envio(Tarefa t, Usuario aluno, String texto, BigDecimal nota, String feedback, Usuario prof) {
        Envio e = new Envio();
        e.setTarefa(t);
        e.setAluno(aluno);
        e.setTexto(texto);
        e.setStatus(StatusEnvio.ENVIADO);
        e.setEnviadoEm(t.getVencimento().minusHours(2));
        e.setAtualizadoEm(e.getEnviadoEm());
        if (nota != null) {
            e.setNota(nota);
            e.setFeedback(feedback);
            e.setAvaliadoPor(prof);
            e.setAvaliadoEm(t.getVencimento().plusDays(2));
        }
        envios.save(e);
    }

    /** PDF mínimo válido com o título do material. */
    static byte[] pdf(String titulo) {
        String texto = titulo.replaceAll("[^\\x20-\\x7E]", "?").replace("(", "[").replace(")", "]");
        String conteudo = "BT /F1 18 Tf 72 760 Td (" + texto + ") Tj ET\nBT /F1 11 Tf 72 730 Td "
                + "(Material de exemplo gerado pelo clone do APNP.) Tj ET";
        String[] objs = {
            "<< /Type /Catalog /Pages 2 0 R >>",
            "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
            "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
            "<< /Length " + conteudo.length() + " >>\nstream\n" + conteudo + "\nendstream",
            "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"
        };
        StringBuilder sb = new StringBuilder("%PDF-1.4\n");
        int[] offsets = new int[objs.length];
        for (int i = 0; i < objs.length; i++) {
            offsets[i] = sb.length();
            sb.append(i + 1).append(" 0 obj\n").append(objs[i]).append("\nendobj\n");
        }
        int xref = sb.length();
        sb.append("xref\n0 ").append(objs.length + 1).append("\n0000000000 65535 f \n");
        for (int o : offsets) {
            sb.append(String.format("%010d 00000 n \n", o));
        }
        sb.append("trailer\n<< /Size ").append(objs.length + 1).append(" /Root 1 0 R >>\nstartxref\n").append(xref).append("\n%%EOF\n");
        return sb.toString().getBytes(StandardCharsets.ISO_8859_1);
    }
}
