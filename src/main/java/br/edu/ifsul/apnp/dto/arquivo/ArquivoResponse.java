package br.edu.ifsul.apnp.dto.arquivo;

import br.edu.ifsul.apnp.entity.ArquivoArmazenado;

public record ArquivoResponse(Long id, String nomeOriginal, long tamanho, String tipoMime) {

    public static ArquivoResponse de(ArquivoArmazenado a) {
        return new ArquivoResponse(a.getId(), a.getNomeOriginal(), a.getTamanho(), a.getTipoMime());
    }
}
