// Requisito 3: envio de tarefa com regras de exibição (status, nota formatada).
const numero = (v) => Number(String(v).replace(',', '.'));
const brl = (v) => numero(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export class Envio {
    constructor(dto = {}) {
        Object.assign(this, dto);
    }

    avaliado() {
        return this.nota !== null && this.nota !== undefined;
    }

    precisaDeAvaliacao() {
        return this.status === 'ENVIADO' && !this.avaliado();
    }

    /** Classe de cor da célula "Status de envio" no Moodle. */
    classeStatus(atrasadoSemEnvio = false) {
        if (this.status === 'ENVIADO') return 'submissionstatussubmitted';
        if (this.status === 'RASCUNHO') return 'submissionstatusdraft';
        return atrasadoSemEnvio ? 'overdue' : '';
    }

    textoStatus() {
        if (this.status === 'ENVIADO') return 'Enviado para avaliação';
        if (this.status === 'RASCUNHO') return 'Rascunho (não enviado)';
        return 'Nenhum envio';
    }

    notaFormatada(maximo) {
        return this.avaliado() ? `${brl(this.nota)} / ${brl(maximo)}` : '-';
    }
}
