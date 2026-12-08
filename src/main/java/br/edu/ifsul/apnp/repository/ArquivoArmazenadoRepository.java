package br.edu.ifsul.apnp.repository;

import br.edu.ifsul.apnp.entity.ArquivoArmazenado;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ArquivoArmazenadoRepository extends JpaRepository<ArquivoArmazenado, Long> {
}
