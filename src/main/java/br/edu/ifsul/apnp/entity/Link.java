package br.edu.ifsul.apnp.entity;

import jakarta.persistence.Column;
import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@DiscriminatorValue("LINK")
@Getter
@Setter
@NoArgsConstructor
public class Link extends Atividade {

    @Column(length = 1000)
    private String url;

    @Override
    public String tipo() {
        return "LINK";
    }
}
