package br.edu.ifsul.apnp.support;

import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.entity.enums.PapelGlobal;
import br.edu.ifsul.apnp.repository.UsuarioRepository;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Cria registros de apoio para os testes de integração. */
@Component
public class DadosTeste {

    public static final String SENHA = "Senha@123";

    private final UsuarioRepository usuarios;
    private final PasswordEncoder encoder;

    public DadosTeste(UsuarioRepository usuarios, PasswordEncoder encoder) {
        this.usuarios = usuarios;
        this.encoder = encoder;
    }

    public Usuario usuario(String prefixo, PapelGlobal papel) {
        String username = prefixo + "." + UUID.randomUUID().toString().substring(0, 8);
        Usuario u = new Usuario();
        u.setUsername(username);
        u.setEmail(username + "@exemplo.com");
        u.setSenhaHash(encoder.encode(SENHA));
        u.setNome(prefixo);
        u.setSobrenome("Teste");
        u.setPapelGlobal(papel);
        return usuarios.save(u);
    }

    public void desativar(Usuario u) {
        u.setAtivo(false);
        usuarios.save(u);
    }
}
