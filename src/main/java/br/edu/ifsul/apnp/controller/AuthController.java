package br.edu.ifsul.apnp.controller;

import br.edu.ifsul.apnp.dto.auth.LoginRequest;
import br.edu.ifsul.apnp.dto.usuario.UsuarioResponse;
import br.edu.ifsul.apnp.service.AuthService;
import br.edu.ifsul.apnp.service.ControleAcesso;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService auth;
    private final ControleAcesso acesso;

    @PostMapping("/login")
    public UsuarioResponse login(@Valid @RequestBody LoginRequest r, HttpServletRequest request) {
        UsuarioResponse usuario = auth.autenticar(r);
        HttpSession antiga = request.getSession(false);
        if (antiga != null) {
            antiga.invalidate(); // evita fixação de sessão
        }
        request.getSession(true).setAttribute(ControleAcesso.ATRIBUTO_SESSAO, usuario.id());
        return usuario;
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest request) {
        HttpSession sessao = request.getSession(false);
        if (sessao != null) {
            sessao.invalidate();
        }
    }

    @GetMapping("/me")
    public UsuarioResponse me() {
        return UsuarioResponse.de(acesso.atual());
    }
}
