import { Layout } from '../componentes/Layout.js';
import { Estado } from '../componentes/Estado.js';

export const TRILHA_ADMIN = { texto: 'Administração do site', href: '/admin/users.html' };

export function abasAdmin(ativa) {
    return [
        { texto: 'Usuários', href: '/admin/users.html', ativa: ativa === 'usuarios' },
        { texto: 'Cursos', href: '/course/management.html', ativa: ativa === 'cursos' },
    ];
}

/** Monta uma página de administração; quem não é admin vê "Acesso negado" e recebe null. */
export async function montarAdmin({ aba, titulo, trilha = [] }) {
    const layout = await Layout.montar({
        titulo: 'Administração do site',
        tituloAba: `Administração: ${titulo}`,
        trilha: [TRILHA_ADMIN, ...trilha],
        abas: abasAdmin(aba),
        ativo: 'siteadminnode',
        classeBody: 'pagelayout-admin path-admin',
    });
    if (!layout.usuario.ehAdmin()) {
        Estado.erro(layout.regiao, 'Acesso negado: apenas administradores podem acessar esta página.');
        return null;
    }
    return layout;
}
