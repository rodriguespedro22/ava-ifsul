package br.edu.ifsul.apnp.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@DiscriminatorValue("QUESTIONARIO")
@Getter
@Setter
@NoArgsConstructor
public class Questionario extends Atividade {

    private LocalDateTime abertura;

    private LocalDateTime fechamento;

    private Integer tempoLimiteMin;

    private Integer tentativasPermitidas = 1;

    @Column(precision = 7, scale = 2)
    private BigDecimal notaMaxima = new BigDecimal("10.00");

    @OneToMany(mappedBy = "questionario", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("ordem ASC")
    private List<Questao> questoes = new ArrayList<>();

    @OneToMany(mappedBy = "questionario", cascade = CascadeType.REMOVE)
    private List<Tentativa> tentativas = new ArrayList<>();

    /** Aberto para tentativas neste momento. */
    public boolean abertoEm(LocalDateTime agora) {
        if (abertura != null && agora.isBefore(abertura)) {
            return false;
        }
        return fechamento == null || !agora.isAfter(fechamento);
    }

    @Override
    public String tipo() {
        return "QUESTIONARIO";
    }
}
