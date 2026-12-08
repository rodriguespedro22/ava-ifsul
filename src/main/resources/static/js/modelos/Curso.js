// Requisito 3: classe de domínio do curso.
export class Curso {
    constructor(dto = {}) {
        Object.assign(this, dto);
    }

    /** 'andamento' | 'futuro' | 'passado', comparando datas ISO (yyyy-mm-dd). */
    situacao(hoje) {
        if (this.dataInicio && this.dataInicio > hoje) return 'futuro';
        if (this.dataFim && this.dataFim < hoje) return 'passado';
        return 'andamento';
    }

    urlView() {
        return `/course/view.html?id=${this.id}`;
    }

    ehProfessor() {
        return this.meuPapel === 'PROFESSOR';
    }

    /** Última parte da categoria ("Campus/Ensino Superior/TSI" → "TSI"). */
    categoriaCurta() {
        return this.trilha?.length ? this.trilha[this.trilha.length - 1] : (this.categoria ?? '');
    }
}
