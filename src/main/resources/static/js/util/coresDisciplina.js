// Tintas de identidade das disciplinas: fundo (tinta clara), texto (AA sobre o fundo) e ponto (marcador).
export const PALETA_DISCIPLINAS = Object.freeze([
    Object.freeze({ fundo: '#dcebdf', texto: '#2f6b3b', ponto: '#7fb98a' }),
    Object.freeze({ fundo: '#e3e5f3', texto: '#3d4a8a', ponto: '#8d97d1' }),
    Object.freeze({ fundo: '#f3e7d9', texto: '#8a5a1f', ponto: '#d6a66a' }),
    Object.freeze({ fundo: '#f3e0e4', texto: '#8a3a4c', ponto: '#d08a9a' }),
    Object.freeze({ fundo: '#d9ecec', texto: '#2c6464', ponto: '#6fb3b1' }),
    Object.freeze({ fundo: '#ebe2f0', texto: '#5f3f7a', ponto: '#a98bc4' }),
]);

/** Cor estável de uma disciplina: índice cursoId % 6. */
export function corDisciplina(cursoId) {
    const n = Math.abs(Math.trunc(Number(cursoId))) || 0;
    return PALETA_DISCIPLINAS[n % PALETA_DISCIPLINAS.length];
}
