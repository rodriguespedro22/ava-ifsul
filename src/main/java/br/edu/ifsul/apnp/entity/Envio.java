package br.edu.ifsul.apnp.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import br.edu.ifsul.apnp.entity.enums.StatusEnvio;

@Entity
@Table(name = "envios", uniqueConstraints = @UniqueConstraint(columnNames = {"tarefa_id", "aluno_id"}))
@Getter
@Setter
@NoArgsConstructor
public class Envio {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tarefa_id")
    private Tarefa tarefa;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "aluno_id")
    private Usuario aluno;

    @Lob
    private String texto;

    @ManyToMany
    @JoinTable(name = "envio_arquivos",
            joinColumns = @JoinColumn(name = "envio_id"),
            inverseJoinColumns = @JoinColumn(name = "arquivo_id"))
    private List<ArquivoArmazenado> arquivos = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private StatusEnvio status;

    private LocalDateTime enviadoEm;

    private LocalDateTime atualizadoEm;

    @Column(precision = 7, scale = 2)
    private BigDecimal nota;

    @Lob
    private String feedback;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "avaliado_por_id")
    private Usuario avaliadoPor;

    private LocalDateTime avaliadoEm;
}
