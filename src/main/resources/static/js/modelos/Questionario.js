// Requisito 3: regras do questionário no cliente (cronômetro da tentativa e textos de estado).
const dois = (n) => String(n).padStart(2, '0');

export class Cronometro {
    /** prazoFinalIso: LocalDateTime da API (horário local, sem fuso) ou null quando não há limite. */
    constructor(prazoFinalIso, agoraFn = Date.now) {
        this.prazo = prazoFinalIso ? Date.parse(prazoFinalIso) : null;
        this.agora = agoraFn;
    }

    segundosRestantes() {
        return this.prazo === null ? null : Math.max(0, Math.floor((this.prazo - this.agora()) / 1000));
    }

    restante() {
        const s = this.segundosRestantes();
        if (s === null) return null;
        return `${Math.floor(s / 3600)}:${dois(Math.floor((s % 3600) / 60))}:${dois(s % 60)}`;
    }

    expirou() {
        return this.prazo !== null && this.agora() >= this.prazo;
    }
}

/** "1 hora 5 minutos" — usado em "Limite de tempo" e "Tempo empregado". */
export function duracaoTexto(ms) {
    const min = Math.round(ms / 60000);
    if (min < 1) return `${Math.max(1, Math.round(ms / 1000))} segundos`;
    const h = Math.floor(min / 60);
    const m = min % 60;
    return [h ? `${h} ${h === 1 ? 'hora' : 'horas'}` : '', m ? `${m} ${m === 1 ? 'minuto' : 'minutos'}` : ''].filter(Boolean).join(' ');
}
