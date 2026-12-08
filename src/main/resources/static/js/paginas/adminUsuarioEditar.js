import { api } from '../api/ApiClient.js';
import { Estado } from '../componentes/Estado.js';
import { Toast } from '../componentes/Toast.js';
import { FormularioMoodle } from '../componentes/FormularioMoodle.js';
import { el, parametro } from '../util/dom.js';
import { montarAdmin } from './adminBase.js';

const id = parametro('id');
const titulo = id ? 'Editar perfil' : 'Adicionar um novo usuário';
const layout = await montarAdmin({ aba: 'usuarios', titulo, trilha: [{ texto: 'Usuários', href: '/admin/users.html' }, { texto: titulo }] });
if (layout) {
    let u = {};
    let ok = true;
    if (id) {
        try {
            u = await api.get(`/usuarios/${id}`);
        } catch (erro) {
            Estado.erro(layout.regiao, erro.message);
            ok = false;
        }
    }
    if (ok) {
        const form = new FormularioMoodle([
            { nome: 'username', rotulo: 'Nome de usuário', valor: u.username, obrigatorio: true, ajuda: 'Letras minúsculas, números, ponto, hífen ou @.' },
            { nome: 'senha', rotulo: id ? 'Nova senha' : 'Senha', tipo: 'password', obrigatorio: !id, autocomplete: 'new-password',
                ajuda: id ? 'Deixe em branco para manter a senha atual. Mínimo de 6 caracteres.' : 'Mínimo de 6 caracteres.' },
            { nome: 'nome', rotulo: 'Nome', valor: u.nome, obrigatorio: true },
            { nome: 'sobrenome', rotulo: 'Sobrenome', valor: u.sobrenome, obrigatorio: true },
            { nome: 'email', rotulo: 'Endereço de email', tipo: 'email', valor: u.email, obrigatorio: true },
            { nome: 'cidade', rotulo: 'Cidade/Município', valor: u.cidade },
            { nome: 'papelGlobal', rotulo: 'Papel no site', tipo: 'select', valor: u.papelGlobal ?? 'USUARIO',
                opcoes: [{ valor: 'USUARIO', texto: 'Usuário autenticado' }, { valor: 'ADMIN', texto: 'Administrador' }] },
            { nome: 'suspenso', rotulo: 'Suspender conta', tipo: 'checkbox', valor: id ? !u.ativo : false },
        ], {
            botao: id ? 'Atualizar perfil' : 'Criar usuário',
            cancelarHref: '/admin/users.html',
            aoEnviar: async (d) => {
                const corpo = { ...d, senha: d.senha || null, ativo: !d.suspenso };
                delete corpo.suspenso;
                let salvo;
                try {
                    salvo = id ? await api.put(`/usuarios/${id}`, corpo) : await api.post('/usuarios', corpo);
                } catch (erro) {
                    // 409 de duplicidade vem sem "campos": aponta o campo pelo texto, como o Moodle faz abaixo do campo.
                    if (erro.status === 409 && !erro.campos) {
                        if (/nome de usuário/i.test(erro.message)) erro.campos = { username: erro.message };
                        else if (/email/i.test(erro.message)) erro.campos = { email: erro.message };
                    }
                    throw erro;
                }
                Toast.sucesso(id ? `Perfil de "${salvo.nomeCompleto}" atualizado.` : `Usuário "${salvo.nomeCompleto}" criado.`);
                location.href = '/admin/users.html';
            },
        });
        layout.regiao.append(el('div', { class: 'tertiary-navigation' }, el('h2', {}, titulo)), form.elemento);
    }
}
