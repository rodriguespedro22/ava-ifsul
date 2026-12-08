package br.edu.ifsul.apnp.service;

import br.edu.ifsul.apnp.dto.auth.LoginRequest;
import br.edu.ifsul.apnp.dto.usuario.UsuarioResponse;
import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.exception.NaoAutenticadoException;
import br.edu.ifsul.apnp.repository.UsuarioRepository;
import java.time.Clock;
import java.time.LocalDateTime;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    public static final String MENSAGEM_LOGIN_INVALIDO = "Nome de usuário ou senha errados. Por favor tente outra vez.";

    private final UsuarioRepository usuarios;
    private final PasswordEncoder encoder;
    private final Clock clock;

    /** Confere usuário e senha (BCrypt) e registra o último acesso. */
    @Transactional
    public UsuarioResponse autenticar(LoginRequest r) {
        Usuario u = usuarios.findByUsername(r.username().trim().toLowerCase())
                .filter(Usuario::isAtivo)
                .filter(x -> encoder.matches(r.senha(), x.getSenhaHash()))
                .orElseThrow(() -> new NaoAutenticadoException(MENSAGEM_LOGIN_INVALIDO));
        u.setUltimoAcesso(LocalDateTime.now(clock));
        return UsuarioResponse.de(u);
    }
}
