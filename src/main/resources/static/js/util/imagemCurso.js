// Imagem padrão do curso: padrão de ondas gerado a partir do id (como o GeoPattern usado pelo Moodle).
const CORES = ['#fdcb6e', '#74b9ff', '#a29bfe', '#55efc4', '#fab1a0', '#81ecec', '#ffeaa7', '#dfe6e9', '#e17055', '#00b894', '#6c5ce7', '#0984e3'];

function hash(n) {
    let h = 2166136261;
    for (const c of String(n)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
}

export function imagemCurso(id) {
    const h = hash(id);
    const cor = CORES[h % CORES.length];
    let ondas = '';
    for (let i = 0; i < 18; i++) {
        const y = -72 + i * 24;
        const opacidade = (0.04 + ((h >> (i % 24)) & 7) / 60).toFixed(3);
        const traco = i % 2 ? '#ddd' : '#222';
        ondas += `<path d="M0 48 C 35 0, 65 0, 100 48 S 165 96, 200 48 S 265 0, 300, 48" fill="none" stroke="${traco}" style="opacity:${opacidade};stroke-width:12px" transform="translate(-50, ${y})"/>`;
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="360"><rect width="100%" height="100%" fill="${cor}"/>${ondas}</svg>`;
    return `url("data:image/svg+xml;base64,${btoa(svg)}")`;
}
