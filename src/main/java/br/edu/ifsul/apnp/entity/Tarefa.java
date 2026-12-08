package br.edu.ifsul.apnp.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.OneToMany;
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
@DiscriminatorValue("TAREFA")
@Getter
@Setter
@NoArgsConstructor
public class Tarefa extends Atividade {

    private LocalDateTime abertura;

    private LocalDateTime vencimento;

    private LocalDateTime dataLimite;

    @Column(precision = 7, scale = 2)
    private BigDecimal notaMaxima = new BigDecimal("10.00");

    private Boolean permiteTexto = true;

    private Boolean permiteArquivo = true;

    @OneToMany(mappedBy = "tarefa", cascade = CascadeType.REMOVE)
    private List<Envio> envios = new ArrayList<>();

    /** Envio permitido entre a abertura e a data limite (campos nulos não restringem). */
    public boolean aceitaEnvio(LocalDateTime agora) {
        if (abertura != null && agora.isBefore(abertura)) {
            return false;
        }
        return dataLimite == null || !agora.isAfter(dataLimite);
    }

    /** Enviado depois do vencimento. */
    public boolean atrasado(LocalDateTime quando) {
        return vencimento != null && quando.isAfter(vencimento);
    }

    @Override
    public String tipo() {
        return "TAREFA";
    }
}
