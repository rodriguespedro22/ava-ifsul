package br.edu.ifsul.apnp.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import br.edu.ifsul.apnp.entity.enums.EstadoTentativa;

@Entity
@Table(name = "tentativas", indexes = @Index(name = "idx_tentativas_questionario_aluno_estado",
        columnList = "questionario_id, aluno_id, estado"))
@Getter
@Setter
@NoArgsConstructor
public class Tentativa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "questionario_id")
    private Questionario questionario;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "aluno_id")
    private Usuario aluno;

    @Column(nullable = false)
    private int numero;

    @Column(nullable = false)
    private LocalDateTime iniciadaEm;

    private LocalDateTime finalizadaEm;

    @Column(precision = 7, scale = 2)
    private BigDecimal nota;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EstadoTentativa estado = EstadoTentativa.EM_ANDAMENTO;

    @OneToMany(mappedBy = "tentativa", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<RespostaQuestao> respostas = new ArrayList<>();
}
