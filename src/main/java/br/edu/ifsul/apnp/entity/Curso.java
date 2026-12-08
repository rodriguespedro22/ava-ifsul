package br.edu.ifsul.apnp.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Lob;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "cursos")
@Getter
@Setter
@NoArgsConstructor
public class Curso {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 254)
    private String nomeCompleto;

    @Column(nullable = false, unique = true, length = 100)
    private String nomeBreve;

    @Column(nullable = false, length = 255)
    private String categoria;

    @Lob
    private String resumo;

    private LocalDate dataInicio;

    private LocalDate dataFim;

    @Column(nullable = false)
    private boolean visivel = true;

    @OneToMany(mappedBy = "curso", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("ordem ASC")
    private List<Secao> secoes = new ArrayList<>();

    @OneToMany(mappedBy = "curso", cascade = CascadeType.REMOVE)
    private List<Matricula> matriculas = new ArrayList<>();
}
