package br.edu.ifsul.apnp.entity;


import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@DiscriminatorValue("ROTULO")
@Getter
@Setter
@NoArgsConstructor
public class Rotulo extends Atividade {

    @Override
    public String tipo() {
        return "ROTULO";
    }
}
