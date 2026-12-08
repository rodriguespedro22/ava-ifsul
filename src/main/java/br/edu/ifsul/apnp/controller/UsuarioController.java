package br.edu.ifsul.apnp.controller;

import br.edu.ifsul.apnp.dto.usuario.UsuarioRequest;
import br.edu.ifsul.apnp.dto.usuario.UsuarioResponse;
import br.edu.ifsul.apnp.service.ControleAcesso;
import br.edu.ifsul.apnp.service.UsuarioService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/usuarios")
@RequiredArgsConstructor
public class UsuarioController {

    private final UsuarioService service;
    private final ControleAcesso acesso;

    @GetMapping
    public List<UsuarioResponse> listar(@RequestParam(required = false) String busca) {
        acesso.exigirAdminOuProfessor();
        return service.listar(busca);
    }

    @GetMapping("/{id}")
    public UsuarioResponse buscar(@PathVariable Long id) {
        service.exigirPodeVerPerfil(id);
        return service.buscar(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UsuarioResponse criar(@Valid @RequestBody UsuarioRequest r) {
        acesso.exigirAdmin();
        return service.criar(r);
    }

    @PutMapping("/{id}")
    public UsuarioResponse atualizar(@PathVariable Long id, @Valid @RequestBody UsuarioRequest r) {
        if (acesso.ehAdmin()) {
            return service.atualizar(id, r);
        }
        return service.atualizarProprioPerfil(acesso.idAtual(), id, r);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        acesso.exigirAdmin();
        service.excluir(id);
    }
}
