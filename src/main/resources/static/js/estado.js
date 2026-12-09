const armazenamento = typeof sessionStorage !== 'undefined' ? sessionStorage : null;

export const ESTADO = {
    usuario: null,
    filtros: {},
    get modoEdicao() {
        return armazenamento?.getItem('apnp.modoEdicao') === '1';
    },
    set modoEdicao(valor) {
        armazenamento?.setItem('apnp.modoEdicao', valor ? '1' : '0');
    },
};
