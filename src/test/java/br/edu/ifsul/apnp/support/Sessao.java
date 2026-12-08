package br.edu.ifsul.apnp.support;

import br.edu.ifsul.apnp.entity.Usuario;
import br.edu.ifsul.apnp.service.ControleAcesso;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/** Simula, em testes de service, uma requisição com o usuário logado na sessão. */
public final class Sessao {

    private Sessao() {
    }

    public static void como(Usuario u) {
        MockHttpServletRequest req = new MockHttpServletRequest();
        req.getSession(true).setAttribute(ControleAcesso.ATRIBUTO_SESSAO, u.getId());
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(req));
    }

    public static void sair() {
        RequestContextHolder.resetRequestAttributes();
    }
}
