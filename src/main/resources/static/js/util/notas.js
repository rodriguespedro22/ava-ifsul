// Formatação das notas como no livro de notas do Moodle (pt-BR).
const vazio = (v) => v === null || v === undefined || v === '';
const num = (v) => Number(String(v).replace(',', '.'));
const br = (v, casas) => num(v).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });

export function formatarNota(v) {
    return vazio(v) ? '-' : br(v, 2);
}

export function intervalo(maximo) {
    return `0–${num(maximo).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}`;
}

export function porcentagem(nota, maximo) {
    if (vazio(nota) || !num(maximo)) return '-';
    return `${br((num(nota) / num(maximo)) * 100, 2)} %`;
}
