package br.edu.ifsul.apnp.controller;

import br.edu.ifsul.apnp.dto.painel.EventoSemana;
import br.edu.ifsul.apnp.dto.painel.ItemLinhaDoTempo;
import br.edu.ifsul.apnp.dto.painel.ProgressoDisciplina;
import br.edu.ifsul.apnp.service.PainelService;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/painel")
@RequiredArgsConstructor
public class PainelController {

    private final PainelService service;

    @GetMapping("/linha-do-tempo")
    public List<ItemLinhaDoTempo> linhaDoTempo(@RequestParam(defaultValue = "7") String filtro,
                                               @RequestParam(defaultValue = "data") String ordem,
                                               @RequestParam(required = false) String busca) {
        return service.linhaDoTempo(filtro, ordem, busca);
    }

    @GetMapping("/eventos")
    public List<ItemLinhaDoTempo> eventos(@RequestParam YearMonth mes) {
        return service.eventos(mes);
    }

    @GetMapping("/semana")
    public List<EventoSemana> semana(@RequestParam LocalDate inicio) {
        return service.semana(inicio);
    }

    @GetMapping("/progresso")
    public List<ProgressoDisciplina> progresso() {
        return service.progresso();
    }
}
