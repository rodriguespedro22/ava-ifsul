import { PALETA_DISCIPLINAS } from './coresDisciplina.js';

/** Cor estável de avatar para uma pessoa: hash simples do nome sobre a paleta das disciplinas. */
export function corPessoa(nome) {
    let h = 0;
    for (const c of String(nome ?? '')) h = (h * 31 + c.codePointAt(0)) >>> 0;
    return PALETA_DISCIPLINAS[h % PALETA_DISCIPLINAS.length];
}
