// Ícone e cor (categoria "purpose" do Moodle 5) de cada tipo de atividade.
const TIPOS = {
    TAREFA: { classe: 'fa-file-arrow-up', categoria: 'assessment', nome: 'Tarefa' },
    QUESTIONARIO: { classe: 'fa-list-check', categoria: 'assessment', nome: 'Questionário' },
    FORUM: { classe: 'fa-comments', categoria: 'collaboration', nome: 'Fórum' },
    ARQUIVO: { classe: 'fa-file-lines', categoria: 'content', nome: 'Arquivo' },
    LINK: { classe: 'fa-link', categoria: 'content', nome: 'URL' },
    ROTULO: { classe: 'fa-tag', categoria: 'label', nome: 'Área de texto e mídia' },
};

export function infoTipo(tipo) {
    return TIPOS[tipo] ?? TIPOS.ARQUIVO;
}

/** Caminho da página de uma atividade, espelhando o Moodle (mod/assign/view.html?id=...). */
export function urlAtividade(tipo, id) {
    const modulo = { TAREFA: 'assign', QUESTIONARIO: 'quiz', FORUM: 'forum', ARQUIVO: 'resource', LINK: 'url' }[tipo];
    return modulo ? `/mod/${modulo}/view.html?id=${id}` : null;
}
