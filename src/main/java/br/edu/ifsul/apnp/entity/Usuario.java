package br.edu.ifsul.apnp.entity;

import br.edu.ifsul.apnp.entity.enums.PapelGlobal;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "usuarios")
@Getter
@Setter
@NoArgsConstructor
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String username;

    @Column(nullable = false, unique = true, length = 150)
    private String email;

    @Column(nullable = false, length = 100)
    private String senhaHash;

    @Column(nullable = false, length = 100)
    private String nome;

    @Column(nullable = false, length = 100)
    private String sobrenome;

    @Column(length = 120)
    private String cidade;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PapelGlobal papelGlobal = PapelGlobal.USUARIO;

    @Column(nullable = false)
    private boolean ativo = true;

    private LocalDateTime ultimoAcesso;

    @OneToMany(mappedBy = "usuario", cascade = CascadeType.REMOVE)
    private List<Matricula> matriculas = new ArrayList<>();

    @OneToMany(mappedBy = "aluno", cascade = CascadeType.REMOVE)
    private List<Envio> envios = new ArrayList<>();

    @OneToMany(mappedBy = "aluno", cascade = CascadeType.REMOVE)
    private List<Tentativa> tentativas = new ArrayList<>();

    public String nomeCompleto() {
        return nome + " " + sobrenome;
    }
}
