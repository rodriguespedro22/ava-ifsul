// Saudação do painel: período do dia + primeiro nome + o fato mais urgente da semana.
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function periodo(hora) {
    if (hora >= 5 && hora < 12) return 'Bom dia';
    if (hora >= 12 && hora < 18) return 'Boa tarde';
    return 'Boa noite';
}

/**
 * @param {Date} agora
 * @param {string} nome
 * @param {{titulo: string, quando: string, marco: string, status: string}[]} eventos
 * @returns {{titulo: string, destaque?: string}}
 */
export function saudacao(agora, nome, eventos = []) {
    const primeiro = String(nome ?? '').trim().split(/\s+/)[0] || 'olá';
    const inicio = `${periodo(agora.getHours())}, ${primeiro}.`;
    const hoje = iso(agora);
    const amanha = iso(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1));
    const pendentes = eventos
        .filter((e) => e.marco !== 'ABRE' && e.status !== 'ENVIADA' && e.status !== 'ATRASADA' && new Date(e.quando) >= agora)
        .sort((a, b) => String(a.quando).localeCompare(String(b.quando)));
    for (const dia of [['hoje', hoje], ['amanhã', amanha]]) {
        const e = pendentes.find((p) => String(p.quando).slice(0, 10) === dia[1]);
        if (e) return { titulo: `${inicio} ${e.titulo} vence ${dia[0]}.`, destaque: dia[0] };
    }
    return { titulo: `${inicio} ${pendentes.length ? "Nada vence hoje nem amanhã." : "Nada vence esta semana."}` };
}
