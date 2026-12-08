package br.edu.ifsul.apnp.entity;

import br.edu.ifsul.apnp.entity.enums.TipoForum;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.OneToMany;
import java.util.ArrayList;
import java.util.List;
import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@DiscriminatorValue("FORUM")
@Getter
@Setter
@NoArgsConstructor
public class Forum extends Atividade {

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private TipoForum tipoForum = TipoForum.GERAL;

    @OneToMany(mappedBy = "forum", cascade = CascadeType.REMOVE)
    private List<Discussao> discussoes = new ArrayList<>();

    @Override
    public String tipo() {
        return "FORUM";
    }
}
