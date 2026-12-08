import { el, icone } from '../util/dom.js';
import { Toast } from './Toast.js';

const vazio = (v) => v === null || v === undefined || (typeof v === 'string' && v.trim() === '');

/** { campo: 'Obrigatório' } para cada campo obrigatório vazio (checkbox nunca conta como vazio). */
export function errosObrigatorios(campos, dados) {
    const erros = {};
    for (const c of campos) {
        if (c.obrigatorio && c.tipo !== 'checkbox' && vazio(dados[c.nome])) erros[c.nome] = 'Obrigatório';
    }
    return erros;
}

/**
 * Formulário no padrão "mform" do Moodle: rótulo à esquerda, "!" vermelho nos obrigatórios,
 * erro do campo abaixo dele (vindo da validação local ou de `campos` do 400 da API).
 * campos: [{ nome, rotulo, tipo: text|email|password|textarea|select|date|checkbox, valor, obrigatorio, opcoes, ajuda, autocomplete }]
 */
export class FormularioMoodle {
    constructor(campos, { botao = 'Salvar mudanças', cancelarHref = null, aoEnviar }) {
        // Itens { secao: 'Geral' } viram cabeçalhos de grupo (fieldset do Moodle), não campos.
        this.campos = campos.filter((c) => !c.secao);
        this.entradas = {};
        this.feedbacks = {};
        this.elemento = el('form', { class: 'mform', novalidate: true, autocomplete: 'off' });
        for (const c of campos) {
            this.elemento.append(c.secao ? el('h3', { class: 'mform-secao' }, c.secao) : this.#linha(c));
        }
        const salvar = el('button', { type: 'submit', class: 'btn btn-primary' }, botao);
        this.elemento.append(
            el('div', { class: 'mb-3 row fitem femptylabel' },
                el('div', { class: 'col-md-3' }),
                el('div', { class: 'col-md-9 d-flex gap-2 felement' }, salvar,
                    cancelarHref ? el('a', { class: 'btn btn-secondary', href: cancelarHref }, 'Cancelar') : null)),
            el('div', { class: 'fdescription required' }, 'Este formulário contém campos obrigatórios marcados com ',
                icone('fa-solid fa-circle-exclamation text-danger', 'Campo obrigatório'), '.'));
        this.elemento.addEventListener('submit', async (e) => {
            e.preventDefault();
            const dados = this.ler();
            const erros = errosObrigatorios(this.campos, dados);
            this.mostrarErros(erros);
            if (Object.keys(erros).length) return;
            salvar.disabled = true;
            try {
                await aoEnviar(dados);
            } catch (erro) {
                if (erro?.campos && Object.keys(erro.campos).some((k) => this.entradas[k])) this.mostrarErros(erro.campos);
                Toast.erro(erro?.message ?? 'Erro ao salvar');
            } finally {
                salvar.disabled = false;
            }
        });
    }

    #linha(c) {
        const id = `id_${c.nome}`;
        let entrada;
        if (c.tipo === 'textarea') {
            entrada = el('textarea', { class: 'form-control', id, name: c.nome, rows: c.linhas ?? 5 });
            entrada.value = c.valor ?? '';
        } else if (c.tipo === 'select') {
            entrada = el('select', { class: 'form-select', id, name: c.nome },
                ...(c.opcoes ?? []).map((o) => el('option', { value: o.valor, selected: String(o.valor) === String(c.valor ?? '') }, o.texto)));
        } else if (c.tipo === 'file') {
            entrada = el('input', { class: 'form-control', type: 'file', id, name: c.nome });
        } else if (c.tipo === 'checkbox') {
            entrada = el('input', { class: 'form-check-input', type: 'checkbox', id, name: c.nome, checked: Boolean(c.valor) });
        } else {
            entrada = el('input', { class: 'form-control', id, name: c.nome, type: c.tipo ?? 'text', autocomplete: c.autocomplete ?? 'off' });
            entrada.value = c.valor ?? '';
            if (c.sugestoes?.length) {
                entrada.setAttribute('list', `${id}_lista`);
                this.listas = { ...(this.listas ?? {}), [c.nome]: el('datalist', { id: `${id}_lista` }, ...c.sugestoes.map((v) => el('option', { value: v }))) };
            }
        }
        const feedback = el('div', { class: 'form-control-feedback invalid-feedback', id: `id_error_${c.nome}` });
        entrada.setAttribute('aria-describedby', feedback.id);
        this.entradas[c.nome] = entrada;
        this.feedbacks[c.nome] = feedback;
        return el('div', { class: 'mb-3 row fitem', id: `fitem_${id}` },
            el('div', { class: 'col-md-3 col-form-label d-flex pb-0 pe-md-0' },
                el('label', { class: 'd-inline word-break', for: id }, c.rotulo),
                c.obrigatorio ? el('div', { class: 'form-label-addon d-flex align-items-center align-self-start' },
                    el('div', { class: 'text-danger', title: 'Obrigatório' }, icone('fa-solid fa-circle-exclamation text-danger fa-fw', 'Obrigatório'))) : null),
            el('div', { class: 'col-md-9 d-flex flex-column align-items-start felement' },
                c.tipo === 'checkbox' ? el('div', { class: 'form-check mt-2' }, entrada) : entrada,
                this.listas?.[c.nome] ?? null,
                feedback,
                c.ajuda ? el('div', { class: 'form-text' }, c.ajuda) : null));
    }

    ler() {
        const dados = {};
        for (const c of this.campos) {
            const e = this.entradas[c.nome];
            if (c.tipo === 'checkbox') dados[c.nome] = e.checked;
            else if (c.tipo === 'file') dados[c.nome] = e.files?.[0] ?? null;
            else if (c.tipo === 'date') dados[c.nome] = e.value || null;
            else dados[c.nome] = e.value.trim();
        }
        return dados;
    }

    mostrarErros(erros = {}) {
        let primeiro = null;
        for (const [nome, entrada] of Object.entries(this.entradas)) {
            const msg = erros[nome];
            entrada.classList.toggle('is-invalid', Boolean(msg));
            this.feedbacks[nome].textContent = msg ? `- ${msg}` : '';
            this.feedbacks[nome].classList.toggle('d-block', Boolean(msg));
            if (msg && !primeiro) primeiro = entrada;
        }
        primeiro?.focus();
    }
}
