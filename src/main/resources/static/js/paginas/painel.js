import { Layout } from '../componentes/Layout.js';
import { LinhaDoTempo } from '../componentes/LinhaDoTempo.js';
import { Calendario } from '../componentes/Calendario.js';
import { api } from '../api/ApiClient.js';
import { feriados } from '../api/FeriadosService.js';
import { el } from '../util/dom.js';

// Requisito 5: liga os eventos do Painel (my/index.html).
const layout = await Layout.montar({ titulo: 'Painel', ativo: 'myhome', classeBody: 'pagelayout-mydashboard path-my', gavetaBlocos: true, podeEditar: true });

const corpoLinha = el('div', { class: 'card-text content mt-3' });
const corpoCalendario = el('div', { class: 'card-text content mt-3 maincalendar' });
const bloco = (classe, titulo, corpo, id) => el('section', { class: `${classe} block card mb-3`, role: 'region', id, 'aria-labelledby': `${id}-titulo` },
    el('div', { class: 'card-body p-3' },
        el('div', { class: 'd-flex' }, el('h3', { class: 'h5 card-title', id: `${id}-titulo` }, titulo)),
        corpo));

layout.regiao.append(el('section', { class: 'block-region', 'aria-label': 'Blocos de conteúdo principal' },
    el('h2', { class: 'visually-hidden' }, 'Blocos de conteúdo principal'),
    bloco('block_timeline', 'Linha do tempo', corpoLinha, 'linha-do-tempo'),
    bloco('block_calendar_month', 'Calendário', corpoCalendario, 'calendario')));

const hoje = new Date();
const hojeIso = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
// Bloco lateral "Próximos feriados" (BrasilAPI) na gaveta de blocos, como os blocos do Moodle.
const corpoFeriados = el('div', { class: 'card-text content mt-2' });
layout.blocos.append(el('section', { class: 'block_feriados block card mb-3', role: 'region', 'aria-label': 'Próximos feriados' },
    el('div', { class: 'card-body p-3' }, el('h3', { class: 'h5 card-title mb-0' }, 'Próximos feriados'), corpoFeriados)));
new LinhaDoTempo(corpoLinha, api, { feriados, alvoFeriados: corpoFeriados, hoje: hojeIso }).render();

let cursos = [];
try {
    cursos = await api.get('/cursos');
} catch {
    cursos = [];
}
const calendario = new Calendario(corpoCalendario, {
    buscarEventos: (mes) => api.get(`/painel/eventos?mes=${mes}`),
    feriados,
    cursos,
});
calendario.render(hoje.getFullYear(), hoje.getMonth() + 1);
