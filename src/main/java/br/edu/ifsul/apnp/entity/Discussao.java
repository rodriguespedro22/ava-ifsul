package br.edu.ifsul.apnp.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "discussoes")
@Getter
@Setter
@NoArgsConstructor
public class Discussao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "forum_id")
    private Forum forum;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "autor_id")
    private Usuario autor;

    @Column(nullable = false, length = 255)
    private String assunto;

    @Lob
    private String mensagemHtml;

    @Column(nullable = false)
    private LocalDateTime criadaEm = LocalDateTime.now();

    @OneToMany(mappedBy = "discussao", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("criadaEm ASC")
    private List<RespostaForum> respostas = new ArrayList<>();
}
