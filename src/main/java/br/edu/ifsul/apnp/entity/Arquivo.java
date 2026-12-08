package br.edu.ifsul.apnp.entity;

import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@DiscriminatorValue("ARQUIVO")
@Getter
@Setter
@NoArgsConstructor
public class Arquivo extends Atividade {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "arquivo_id")
    private ArquivoArmazenado arquivo;

    @Override
    public String tipo() {
        return "ARQUIVO";
    }
}
