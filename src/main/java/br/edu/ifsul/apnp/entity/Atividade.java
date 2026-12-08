package br.edu.ifsul.apnp.entity;

import jakarta.persistence.Column;
import jakarta.persistence.DiscriminatorColumn;
import jakarta.persistence.DiscriminatorType;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Inheritance;
import jakarta.persistence.InheritanceType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Lob;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Item de uma seção do curso. Cada tipo do Moodle (tarefa, questionário, fórum...)
 * é uma subclasse, guardada na mesma tabela e diferenciada pela coluna "tipo".
 */
@Entity
@Table(name = "atividades", indexes = {
        @Index(name = "idx_atividades_secao_ordem", columnList = "secao_id, ordem"),
        @Index(name = "idx_atividades_vencimento", columnList = "vencimento"),
        @Index(name = "idx_atividades_fechamento", columnList = "fechamento")
})
@Inheritance(strategy = InheritanceType.SINGLE_TABLE)
@DiscriminatorColumn(name = "tipo", discriminatorType = DiscriminatorType.STRING, length = 20)
@Getter
@Setter
@NoArgsConstructor
public abstract class Atividade {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "secao_id")
    private Secao secao;

    @Column(nullable = false)
    private int ordem;

    @Column(nullable = false, length = 255)
    private String titulo;

    @Lob
    private String descricaoHtml;

    @Column(nullable = false)
    private boolean visivel = true;

    /** Restrição de acesso: a partir de. */
    private LocalDateTime disponivelDe;

    /** Restrição de acesso: até. */
    private LocalDateTime disponivelAte;

    /** Nome do tipo, igual ao valor da coluna discriminadora. */
    public abstract String tipo();

    /** Verdadeiro quando "agora" está dentro da janela de disponibilidade. */
    public boolean estaNaJanela(LocalDateTime agora) {
        if (disponivelDe != null && agora.isBefore(disponivelDe)) {
            return false;
        }
        return disponivelAte == null || !agora.isAfter(disponivelAte);
    }
}
