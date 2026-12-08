/** Cria um elemento: el('a', { href: '#', class: 'x', onclick: fn }, 'texto', filho). */
export function el(tag, atributos = {}, ...filhos) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(atributos ?? {})) {
        if (v === null || v === undefined || v === false) continue;
        if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
        else if (k === 'class') e.className = v;
        else if (k === 'html') e.innerHTML = v;
        else if (k === 'dataset') Object.assign(e.dataset, v);
        else if (v === true) e.setAttribute(k, '');
        else e.setAttribute(k, v);
    }
    adicionar(e, filhos);
    return e;
}

function adicionar(pai, filhos) {
    for (const f of filhos.flat(Infinity)) {
        if (f === null || f === undefined || f === false) continue;
        // Strings viram nós de texto (nunca innerHTML): proteção contra XSS.
        pai.append(typeof f === 'object' && 'nodeType' in f ? f : document.createTextNode(String(f)));
    }
}

export function limpar(no) {
    while (no.firstChild) no.firstChild.remove();
    return no;
}

export function icone(classes, rotulo) {
    const i = el('i', { class: `icon fa ${classes} fa-fw`, 'aria-hidden': rotulo ? null : 'true' });
    if (rotulo) {
        i.setAttribute('title', rotulo);
        i.setAttribute('role', 'img');
        i.setAttribute('aria-label', rotulo);
    }
    return i;
}

export const qs = (sel, raiz = document) => raiz.querySelector(sel);
export const qsa = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

export function parametro(nome) {
    return new URLSearchParams(window.location.search).get(nome);
}

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function escaparHtml(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

/** Insere HTML confiável (descrições escritas por professores/admin) dentro de um elemento. */
export function htmlConfiavel(alvo, texto) {
    alvo.replaceChildren(html(texto));
    return alvo;
}

/** Converte HTML confiável do servidor (descrições escritas por professores) em nós. */
export function html(texto) {
    const t = document.createElement('template');
    t.innerHTML = texto ?? '';
    t.content.querySelectorAll('script, iframe, object, embed').forEach((s) => s.remove());
    for (const no of t.content.querySelectorAll('*')) {
        for (const atributo of [...no.attributes]) {
            const nome = atributo.name.toLowerCase();
            if (nome.startsWith('on') || (['href', 'src'].includes(nome) && /^\s*javascript:/i.test(atributo.value))) no.removeAttribute(atributo.name);
        }
    }
    return t.content;
}
