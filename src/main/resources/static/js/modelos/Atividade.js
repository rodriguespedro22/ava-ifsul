import { formatarDataMoodle } from '../util/datas.js';

// Requisito 3: hierarquia de classes com polimorfismo (cada tipo sabe sua URL, ícone e datas).
export class Atividade {
    constructor(dto = {}) {
        // Campos do DTO que têm o mesmo nome de um método (ex.: "icone") não podem esconder o método.
        for (const [chave, valor] of Object.entries(dto)) {
            if (typeof this[chave] !== 'function') this[chave] = valor;
        }
        this.detalhes = dto.detalhes ?? {};
    }

    static de(dto) {
        const Classe = { TAREFA: Tarefa, QUESTIONARIO: Questionario, FORUM: Forum, ARQUIVO: ArquivoRecurso, LINK: Link, ROTULO: Rotulo }[dto.tipo] ?? Atividade;
        return new Classe(dto);
    }

    modulo() { return null; }
    rotuloTipo() { return 'Atividade'; }
    icone() { return { classe: 'fa-cube', categoria: 'content' }; }
    linhasDeData() { return []; }
    /** Texto do botão de ação na linha do tempo / página (pode ser sobrescrito). */
    url() {
        const m = this.modulo();
        return m ? `/mod/${m}/view.html?id=${this.id}` : null;
    }
}

const data = (rotulo, iso) => (iso ? `${rotulo}: ${formatarDataMoodle(iso)}` : null);

export class Tarefa extends Atividade {
    modulo() { return 'assign'; }
    rotuloTipo() { return 'Tarefa'; }
    icone() { return { classe: 'fa-file-arrow-up', categoria: 'assessment' }; }
    linhasDeData() {
        return [data('Aberto', this.detalhes.abertura), data('Vencimento', this.detalhes.vencimento)].filter(Boolean);
    }
}

export class Questionario extends Atividade {
    modulo() { return 'quiz'; }
    rotuloTipo() { return 'Questionário'; }
    icone() { return { classe: 'fa-list-check', categoria: 'assessment' }; }
    linhasDeData(agora = new Date().toISOString()) {
        const { abertura, fechamento } = this.detalhes;
        return [
            abertura ? data(abertura <= agora ? 'Aberto' : 'Abre', abertura) : null,
            fechamento ? data(fechamento <= agora ? 'Fechado' : 'Fecha', fechamento) : null,
        ].filter(Boolean);
    }
}

export class Forum extends Atividade {
    modulo() { return 'forum'; }
    rotuloTipo() { return 'Fórum'; }
    icone() { return { classe: 'fa-comments', categoria: 'collaboration' }; }
}

export class ArquivoRecurso extends Atividade {
    modulo() { return 'resource'; }
    rotuloTipo() { return 'Arquivo'; }
    icone() {
        const mime = this.detalhes.tipoMime ?? '';
        const classe = mime.includes('pdf') ? 'fa-file-pdf'
            : mime.startsWith('image/') ? 'fa-file-image'
                : mime.includes('zip') ? 'fa-file-zipper'
                    : mime.startsWith('text/') ? 'fa-file-lines' : 'fa-file';
        return { classe, categoria: 'content' };
    }
}

export class Link extends Atividade {
    modulo() { return 'url'; }
    rotuloTipo() { return 'URL'; }
    icone() { return { classe: 'fa-link', categoria: 'content' }; }
}

export class Rotulo extends Atividade {
    rotuloTipo() { return 'Área de texto e mídia'; }
    icone() { return { classe: 'fa-tag', categoria: 'label' }; }
}
