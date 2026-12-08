// Requisito 3 (Front-end III): classe com métodos.
export class Usuario {
    constructor(dto = {}) {
        // O DTO traz "nomeCompleto" como texto; o método da classe é que monta o nome.
        const { nomeCompleto, ...dados } = dto;
        Object.assign(this, dados);
    }

    nomeCompleto() {
        return [this.nome, this.sobrenome].filter(Boolean).join(' ');
    }

    iniciais() {
        return [this.nome, this.sobrenome].filter(Boolean).map((p) => p.trim()[0].toUpperCase()).join('');
    }

    ehAdmin() {
        return this.papelGlobal === 'ADMIN';
    }
}
