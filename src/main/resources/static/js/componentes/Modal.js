import { el, limpar } from '../util/dom.js';

// Diálogos modais montados e removidos do DOM a cada uso (requisito 4).
export class Modal {
    constructor({ titulo, corpo, botoes = [], tamanho = '' }) {
        this.fundo = el('div', { class: 'modal-backdrop fade show' });
        this.titulo = el('h5', { class: 'modal-title', id: 'modal-titulo' }, titulo);
        this.corpo = el('div', { class: 'modal-body' });
        if (corpo) this.corpo.append(corpo);
        this.rodape = el('div', { class: 'modal-footer' }, ...botoes);
        this.dialogo = el('div', { class: 'modal fade show d-block', tabindex: '-1', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'modal-titulo' },
            el('div', { class: `modal-dialog modal-dialog-scrollable ${tamanho}`, role: 'document' },
                el('div', { class: 'modal-content' },
                    el('div', { class: 'modal-header' }, this.titulo,
                        el('button', { type: 'button', class: 'btn-close', 'aria-label': 'Fechar', onclick: () => this.fechar(null) })),
                    this.corpo, this.rodape)));
        this.dialogo.addEventListener('mousedown', (e) => { if (e.target === this.dialogo) this.fechar(null); });
        this.teclado = (e) => { if (e.key === 'Escape') this.fechar(null); };
    }

    abrir() {
        this.fechado = false;
        document.body.append(this.fundo, this.dialogo);
        document.body.classList.add('modal-open');
        document.addEventListener('keydown', this.teclado);
        const foco = this.dialogo.querySelector('input, select, textarea, .btn-primary');
        foco?.focus();
        return new Promise((resolver) => { this.resolver = resolver; });
    }

    fechar(valor) {
        if (this.fechado) return;
        this.fechado = true;
        const fundo = this.fundo;
        const dialogo = this.dialogo;
        // Libera os ids (modal-titulo, modal-form) para um modal aberto logo em seguida.
        dialogo.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
        comSaida([fundo, dialogo]);
        document.body.classList.remove('modal-open');
        document.removeEventListener('keydown', this.teclado);
        this.resolver?.(valor);
    }

    /** Confirmação "Sim/Cancelar" → Promise<boolean>. */
    static confirmar(texto, { titulo = 'Confirmar', botao = 'Sim', perigo = false } = {}) {
        let modal;
        const ok = el('button', { type: 'button', class: `btn ${perigo ? 'btn-danger' : 'btn-primary'}`, onclick: () => modal.fechar(true) }, botao);
        const cancelar = el('button', { type: 'button', class: 'btn btn-secondary', onclick: () => modal.fechar(false) }, 'Cancelar');
        modal = new Modal({ titulo, corpo: el('p', { class: 'mb-0' }, texto), botoes: [ok, cancelar] });
        return modal.abrir().then((v) => v === true);
    }

    /**
     * Formulário em modal. campos: [{ nome, rotulo, tipo: text|textarea|number|select|datetime-local|checkbox|password|email,
     * valor, opcoes: [{valor, texto}], obrigatorio, ajuda }]. validar(dados) → mensagem de erro ou null.
     * Resolve com o objeto dos valores, ou null se cancelado.
     */
    static formulario({ titulo, campos, botao = 'Salvar mudanças', validar = null, tamanho = '', aoEnviar = null }) {
        let modal;
        const form = el('form', { novalidate: true });
        const alerta = el('div', { class: 'alert alert-danger d-none', role: 'alert' });
        form.append(alerta);
        for (const c of campos) form.append(Modal.#campo(c));
        const salvar = el('button', { type: 'submit', class: 'btn btn-primary' }, botao);
        const cancelar = el('button', { type: 'button', class: 'btn btn-secondary', onclick: () => modal.fechar(null) }, 'Cancelar');
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const dados = Modal.lerFormulario(form, campos);
            const faltando = campos.find((c) => c.obrigatorio && (dados[c.nome] === '' || dados[c.nome] === null));
            const erro = faltando ? `Preencha o campo "${faltando.rotulo}".` : validar?.(dados);
            if (erro) {
                alerta.textContent = erro;
                alerta.classList.remove('d-none');
                return;
            }
            if (!aoEnviar) { modal.fechar(dados); return; }
            // Envia ao servidor com o modal aberto: se a API recusar (400/409), a mensagem aparece aqui.
            salvar.disabled = true;
            Promise.resolve(aoEnviar(dados))
                .then((resultado) => modal.fechar(resultado ?? dados))
                .catch((e) => {
                    const campos = e?.campos ? ` ${Object.values(e.campos).join(' ')}` : '';
                    alerta.textContent = (e?.message ?? 'Erro ao salvar') + campos;
                    alerta.classList.remove('d-none');
                })
                .finally(() => { salvar.disabled = false; });
        });
        salvar.setAttribute('form', 'modal-form');
        form.id = 'modal-form';
        modal = new Modal({ titulo, corpo: form, botoes: [salvar, cancelar], tamanho });
        modal.mostrarErro = (msg) => { alerta.textContent = msg; alerta.classList.remove('d-none'); };
        return modal.abrir();
    }

    static #campo(c) {
        const id = `campo-${c.nome}`;
        if (c.tipo === 'checkbox') {
            return el('div', { class: 'form-check mb-3' },
                el('input', { class: 'form-check-input', type: 'checkbox', id, name: c.nome, checked: Boolean(c.valor) }),
                el('label', { class: 'form-check-label', for: id }, c.rotulo));
        }
        let entrada;
        if (c.tipo === 'textarea') {
            entrada = el('textarea', { class: 'form-control', id, name: c.nome, rows: c.linhas ?? 4 });
            entrada.value = c.valor ?? '';
        } else if (c.tipo === 'select') {
            entrada = el('select', { class: 'form-select', id, name: c.nome },
                ...(c.opcoes ?? []).map((o) => el('option', { value: o.valor, selected: String(o.valor) === String(c.valor ?? '') }, o.texto)));
        } else {
            entrada = el('input', { class: 'form-control', id, name: c.nome, type: c.tipo ?? 'text', step: c.passo, min: c.min, max: c.max });
            entrada.value = c.valor ?? '';
        }
        if (c.obrigatorio) entrada.required = true;
        return el('div', { class: 'mb-3' },
            el('label', { class: 'form-label', for: id }, c.rotulo,
                c.obrigatorio ? el('span', { class: 'text-danger ms-1', title: 'Obrigatório' }, '*') : null),
            entrada,
            c.ajuda ? el('div', { class: 'form-text' }, c.ajuda) : null);
    }

    static lerFormulario(form, campos) {
        const dados = {};
        for (const c of campos) {
            const entrada = form.elements[c.nome];
            if (c.tipo === 'checkbox') dados[c.nome] = entrada.checked;
            else if (c.tipo === 'number') dados[c.nome] = entrada.value === '' ? null : Number(entrada.value);
            else if (c.tipo === 'datetime-local') dados[c.nome] = entrada.value === '' ? null : entrada.value;
            else dados[c.nome] = entrada.value.trim();
        }
        return dados;
    }
}

/** Remove os elementos depois da animação de saída (ou na hora, se o usuário pediu menos movimento). */
export function comSaida(elementos, duracao = 160) {
    const anima = globalThis.matchMedia?.('(prefers-reduced-motion: no-preference)').matches;
    if (!anima) { elementos.forEach((e) => e.remove()); return; }
    elementos.forEach((e) => e.classList.add('saindo'));
    setTimeout(() => elementos.forEach((e) => e.remove()), duracao);
}

export { limpar };
