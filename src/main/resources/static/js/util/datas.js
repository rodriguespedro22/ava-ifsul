const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MESES = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
export const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto',
    'setembro', 'outubro', 'novembro', 'dezembro'];

const dois = (n) => String(n).padStart(2, '0');

/** Lê "2026-08-28T19:00[:ss]" como horário de parede (o back-end já manda no fuso de São Paulo). */
export function partes(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(iso ?? '');
    if (!m) return null;
    const [ano, mes, dia, hora = 0, min = 0] = m.slice(1).map((v) => (v === undefined ? 0 : Number(v)));
    const semana = new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay();
    return { ano, mes, dia, hora, min, semana };
}

/** "sexta-feira, 28 ago. 2026, 00:00" — formato das datas do Moodle em pt_br. */
export function formatarDataMoodle(iso) {
    const p = partes(iso);
    if (!p) return '';
    return `${DIAS[p.semana]}, ${p.dia} ${MESES[p.mes - 1]} ${p.ano}, ${dois(p.hora)}:${dois(p.min)}`;
}

/** "sexta-feira, 28 agosto" — cabeçalho de dia da linha do tempo. */
export function formatarDiaLongo(iso) {
    const p = partes(iso);
    return p ? `${DIAS[p.semana]}, ${p.dia} ${MESES_LONGOS[p.mes - 1]} ${p.ano}` : '';
}

export function formatarHora(iso) {
    const p = partes(iso);
    return p ? `${dois(p.hora)}:${dois(p.min)}` : '';
}

export function formatarCurta(iso) {
    const p = partes(iso);
    return p ? `${dois(p.dia)}/${dois(p.mes)}/${p.ano} ${dois(p.hora)}:${dois(p.min)}` : '';
}

/** Valor para <input type="datetime-local">. */
export function paraInputLocal(iso) {
    return iso ? iso.slice(0, 16) : '';
}

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

/** "5 dias 3 horas", "1 hora 1 minuto" — como o "Tempo restante" do Moodle. */
export function tempoRelativo(ms) {
    const total = Math.floor(Math.abs(ms) / 60000);
    const dias = Math.floor(total / 1440);
    const horas = Math.floor((total % 1440) / 60);
    const min = total % 60;
    if (dias > 0) return [plural(dias, 'dia', 'dias'), horas ? plural(horas, 'hora', 'horas') : ''].filter(Boolean).join(' ');
    if (horas > 0) return [plural(horas, 'hora', 'horas'), min ? plural(min, 'minuto', 'minutos') : ''].filter(Boolean).join(' ');
    if (min > 0) return plural(min, 'minuto', 'minutos');
    return 'menos de 1 minuto';
}
