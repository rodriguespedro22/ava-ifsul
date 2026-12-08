import { api, ErroApi } from '../api/ApiClient.js';
import { CONFIG } from '../config.js';
import { Modal } from '../componentes/Modal.js';
import { el } from '../util/dom.js';
import { caminhoInterno } from '../util/redirecionamento.js';

// Requisito 5 (Front-end III): eventos da página de login.
const form = document.querySelector('#login');
const caixaErro = document.querySelector('#loginerrors');
const mensagemErro = document.querySelector('#loginerrormessage');
const botao = document.querySelector('#loginbtn');

function destino() {
    const voltar = new URLSearchParams(location.search).get('voltar');
    // Só aceita caminhos da mesma origem, para não virar redirecionamento aberto.
    return caminhoInterno(voltar, location.origin) ?? CONFIG.paginaInicial;
}

function mostrarErro(texto) {
    mensagemErro.textContent = texto;
    caixaErro.classList.remove('d-none');
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = form.username.value.trim();
    const senha = form.password.value;
    if (!username || !senha) {
        mostrarErro('Nome de usuário ou senha errados. Por favor tente outra vez.');
        return;
    }
    botao.disabled = true;
    try {
        await api.post('/auth/login', { username, senha });
        location.assign(destino());
    } catch (erro) {
        form.password.value = '';
        mostrarErro(erro instanceof ErroApi ? erro.message : 'Não foi possível acessar. Tente novamente.');
        form.password.focus();
    } finally {
        botao.disabled = false;
    }
});

document.querySelector('#avisocookies').addEventListener('click', () => {
    const corpo = el('div', {},
        el('p', {}, 'Dois cookies são usados neste site:'),
        el('p', {}, 'O essencial é o cookie de sessão, normalmente chamado JSESSIONID. Você deve permitir esse cookie no seu navegador para manter a continuidade e permanecer conectado ao navegar no site. Quando você sai ou fecha o navegador, esse cookie é destruído (no seu navegador e no servidor).'),
        el('p', { class: 'mb-0' }, 'O outro cookie é apenas por conveniência: o navegador guarda o estado das gavetas e das seções recolhidas no armazenamento local.'));
    const fechar = el('button', { type: 'button', class: 'btn btn-primary' }, 'OK');
    const modal = new Modal({ titulo: 'Os cookies devem estar habilitados em seu navegador', corpo, botoes: [fechar] });
    fechar.addEventListener('click', () => modal.fechar(true));
    modal.abrir();
});

document.querySelector('[data-action="footer-popover"]').addEventListener('click', () => {
    document.querySelector('.footer-content-popover').classList.toggle('show');
});

// Já está logado? Vai direto para o destino.
api.get('/auth/me').then(() => location.assign(destino())).catch(() => {});
form.username.focus();
