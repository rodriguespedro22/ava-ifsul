# AVA IFSul: proposta de um Moodle melhor para o IFSul

**Integrante:** Pedro Rodrigues · matrícula: _preencher_
**Disciplinas:** Desenvolvimento Back-end II e Desenvolvimento Front-end III (TSI-4AN, 2026.2, IFSul Charqueadas)

> A professora autorizou usar o mesmo projeto nas duas disciplinas, desde que cada uma tenha todos os seus requisitos atendidos. As tabelas da seção [Mapa de requisitos](#mapa-de-requisitos) mostram onde cada um está.

## Objetivo

Propor uma versão melhorada do ambiente virtual APNP (Moodle 5.1, tema Boost) para o IFSul. O fluxo completo de uma disciplina é o do Moodle, com um painel e uma navegação redesenhados (veja [Proposta de design](#proposta-de-design)):

- o **administrador** cria cursos e usuários e faz as matrículas;
- o **professor** edita o conteúdo das seções, controla visibilidade e disponibilidade, cria tarefas e questionários e lança notas;
- o **aluno** vê só os seus cursos, envia tarefas, responde questionários e participa do fórum.

## Stack

| Camada | Tecnologia |
|---|---|
| Back-end | Java 21, Spring Boot 4.1 (Web MVC, Data JPA, Validation), Lombok |
| Banco | H2 em arquivo (padrão) ou MySQL 8 (perfil `mysql`) |
| Front-end | HTML5 semântico, CSS3 e JavaScript puro (ES modules, `fetch`, `async/await`), sem framework |
| Testes | JUnit 5 + Spring Boot Test (105 testes) e `node --test` (110 testes) |
| Build | Gradle 9 (wrapper incluído) |

## API pública usada (Front-end III)

**BrasilAPI: Feriados nacionais**: <https://brasilapi.com.br/docs#tag/Feriados-Nacionais>

- Endpoint: `GET https://brasilapi.com.br/api/feriados/v1/{ano}`
- É chamada direto do navegador com `fetch()` (sem chave e sem bloqueio de CORS) em `js/api/FeriadosService.js`.
- Os feriados aparecem no bloco **Calendário** do Painel, marcados no dia, na lista de próximos feriados junto da **Linha do tempo** e na faixa **Sua semana** (`js/componentes/SemanaFaixa.js`).
- Se a API falhar, o calendário continua funcionando com os prazos do curso e mostra o aviso "Feriados indisponíveis no momento", com o botão "Tentar novamente".

## Proposta de design

O Moodle com o tema Boost entrega tudo, mas mistura o que é urgente com o que é raro. A proposta reorganiza a interface para que o aluno saiba, ao entrar, o que precisa fazer primeiro.

- **Painel que começa pela prioridade.** O topo traz uma saudação (`js/util/saudacao.js`), a faixa **Sua semana** com as entregas dos próximos 7 dias e os feriados, e o **Progresso** por disciplina. Linha do tempo e calendário continuam logo abaixo.
- **Menos poluição que o Boost.** Uma barra lateral fixa (`js/componentes/BarraLateral.js`) concentra a navegação principal, no lugar da barra superior cheia de menus. A cor de cada disciplina (`js/util/coresDisciplina.js`) aparece nos cursos, na semana e no progresso, para o aluno reconhecer a disciplina sem ler. O verde do IFSul (`#2f9e41`) fica só para ação e progresso, e o vermelho (`#c8191e`) só para prazo e reprovação.
- **Sistema visual único.** Os valores de cor, tipografia (Gloock nos títulos grandes, Onest no resto), raios e espaços ficam em `css/tokens.css`. O `apnp.css` e o `componentes.css` só aplicam esses valores sobre o Bootstrap.
- **Acessibilidade (meta AA).** Os verdes e vermelhos de texto foram escolhidos para ter contraste AA sobre o fundo (`--accent-ink`), os botões e itens da barra lateral têm foco visível, o que importa ao usar só o teclado, e as animações só rodam com `prefers-reduced-motion: no-preference`.
- **Responsivo.** Em tela estreita (menos de 900 px) a barra lateral e as gavetas viram painéis sobrepostos.

## Como executar

Requisito: **JDK 21** (o Gradle vem no wrapper, não precisa instalar).

```powershell
.\gradlew.bat bootRun
```

Abra <http://localhost:8080>. Na primeira execução o banco é criado em `./dados/` e preenchido com dados de exemplo.

### Contas de demonstração (dados fictícios)

A senha de todas é **`Apnp@2026`**. Ela vem só do seed de demonstração e não é senha real.

| Usuário | Perfil |
|---|---|
| `admin` | Administrador do site |
| `prof.ana`, `prof.carlos` | Professores |
| `aluno1` … `aluno6` | Estudantes |

### Console do H2

<http://localhost:8080/h2-console>, com JDBC URL `jdbc:h2:file:./dados/apnp;AUTO_SERVER=TRUE`, usuário `sa` e senha vazia.

### Perfil MySQL (opcional)

1. Crie o banco e o usuário com o script [`database/criar_banco_mysql.sql`](database/criar_banco_mysql.sql). Antes de rodar, troque a senha de exemplo por uma sua.
2. Rode a aplicação informando a senha por variável de ambiente. Ela nunca fica no repositório.

```powershell
$env:DB_PASSWORD = "sua-senha"; .\gradlew.bat bootRun --args="--spring.profiles.active=mysql"
```

As tabelas são criadas pelo Hibernate (`ddl-auto: update`) e o seed roda na primeira vez. Não havia MySQL disponível na máquina de desenvolvimento, então **o projeto foi testado com H2**. O perfil `mysql` usa a mesma camada JPA, sem SQL específico de banco.

### Testes

```powershell
.\gradlew.bat test
```

```powershell
npm test
```

### Coleção Postman

[`postman/APNP.postman_collection.json`](postman/APNP.postman_collection.json) (coleção "AVA IFSul") traz o fluxo do administrador: login, criação de usuário, curso, matrícula, participantes e exportação JSON/XML. No fim há os dois requests do painel (`/painel/semana` e `/painel/progresso`), que respondem conforme o usuário logado. O Postman guarda o cookie de sessão sozinho entre as requisições.

## Login e sessão

O login copia a tela do APNP (opção escolhida no início do projeto). A autenticação é simples, por sessão HTTP:

- `POST /api/auth/login` confere a senha (hash BCrypt) e guarda o id do usuário na sessão;
- o cookie é `HttpOnly` com `SameSite=Lax`, e a sessão expira em 2 h;
- sem sessão, a API responde **401** e o front volta para o login. Perfil insuficiente responde **403**.

Login não era obrigatório em Back-end II. Ele foi incluído porque os três perfis fazem parte do fluxo do Moodle e não substitui nenhum requisito.

## Entidades e relacionamentos

```
Usuario 1──* Matricula *──1 Curso 1──* Secao 1──* Atividade  (herança SINGLE_TABLE)
   │            (papel: PROFESSOR | ALUNO,                       ├─ Arquivo ──1 ArquivoArmazenado
   │             único usuario+curso)                            ├─ Link
   │                                                             ├─ Rotulo
   │                                                             ├─ Forum 1──* Discussao 1──* RespostaForum
   │                                                             ├─ Tarefa 1──* Envio *──* ArquivoArmazenado
   │                                                             └─ Questionario 1──* Questao 1──* Alternativa
   │                                                                      └─1──* Tentativa 1──* RespostaQuestao
   ├──* Envio (aluno, avaliadoPor)
   ├──* Tentativa (aluno)
   └──* Discussao / RespostaForum (autor)
```

`Atividade` é abstrata e cada subclasse responde do seu jeito a `tipo()` e à regra de disponibilidade (polimorfismo).

## Endpoints REST (prefixo `/api`)

| Recurso | Métodos e caminhos |
|---|---|
| Autenticação | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Usuários (admin) | `GET /usuarios`, `GET /usuarios/{id}`, `POST /usuarios`, `PUT /usuarios/{id}`, `DELETE /usuarios/{id}` |
| Cursos | `GET /cursos`, `GET /cursos/{id}`, `POST /cursos`, `PUT /cursos/{id}`, `DELETE /cursos/{id}` |
| Matrículas | `GET /cursos/{id}/participantes`, `POST /cursos/{id}/matriculas`, `PUT /matriculas/{id}`, `DELETE /matriculas/{id}` |
| Seções | `GET /cursos/{id}/conteudo`, `POST /cursos/{id}/secoes`, `PUT /secoes/{id}`, `PUT /secoes/{id}/mover`, `DELETE /secoes/{id}` |
| Atividades | `POST /secoes/{id}/atividades`, `GET/PUT/DELETE /atividades/{id}`, `PUT /atividades/{id}/visibilidade`, `PUT /atividades/{id}/mover` |
| Arquivos | `POST /arquivos` (multipart, até 20 MB), `GET /arquivos/{id}` |
| Tarefas | `GET /tarefas/{id}/meu-status`, `PUT /tarefas/{id}/meu-envio`, `GET /tarefas/{id}/envios`, `PUT /envios/{id}/avaliacao`, `PUT /tarefas/{t}/alunos/{a}/avaliacao` |
| Questionários | `GET/POST /questionarios/{id}/questoes`, `PUT/DELETE /questoes/{id}`, `GET /questionarios/{id}/resumo`, `POST /questionarios/{id}/tentativas`, `PUT /tentativas/{id}/respostas`, `POST /tentativas/{id}/finalizar`, `GET /tentativas/{id}/revisao` |
| Fórum | `GET/POST /foruns/{id}/discussoes`, `GET/DELETE /discussoes/{id}`, `POST /discussoes/{id}/respostas` |
| Notas | `GET /cursos/{id}/notas`, `GET /cursos/{id}/notas/exportar?formato=json\|xml` |
| Exportação | `GET /cursos/{id}/participantes/exportar?formato=json\|xml` |
| Painel | `GET /painel/linha-do-tempo`, `GET /painel/eventos?mes=AAAA-MM`, `GET /painel/semana?inicio=AAAA-MM-DD`, `GET /painel/progresso` |

`/painel/semana` devolve as aberturas e os prazos (tarefas e questionários) dos 7 dias a partir de `inicio`, com o status do usuário (`PENDENTE`, `VENCENDO`, `ATRASADA` ou `ENVIADA`). `/painel/progresso` devolve, por disciplina, as atividades concluídas, o total e a média das notas. Para o professor, os números são de envios corrigidos e recebidos. As duas respostas respeitam a visibilidade e a disponibilidade, como o resto da API.

Os erros saem sempre no mesmo formato JSON (`status`, `mensagem` e, quando houver, `campos`), pelo `ApiExceptionHandler`.

## Regras de negócio

1. `username` e `email` são únicos → **409**.
2. Cada pessoa tem no máximo uma matrícula por curso → **409**.
3. O aluno só vê os cursos em que está matriculado e só abre atividades **visíveis** e **dentro da janela** de disponibilidade. Fora dela, a atividade aparece como no Moodle ("Não disponível a menos que: a partir de …"), sem link. Professor e admin veem tudo, com o selo "Oculto para estudantes".
4. A tarefa aceita envio entre a abertura e a data limite. Depois do vencimento, o envio fica marcado "com atraso". Depois da data limite, ou depois de avaliado, a API responde **409**.
5. A nota vai de 0 até a nota máxima (fora disso → **400**). Só o professor do curso ou o admin dá nota (outros → **403**).
6. O questionário só abre dentro da janela e respeita o número de tentativas (**409**) e o tempo limite. Depois do prazo, a tentativa é enviada automaticamente. A nota é calculada sozinha: soma do valor das questões certas, escalada para a nota máxima.
7. Não é possível excluir um usuário com envios avaliados, nem o único professor de um curso → **409**. Excluir um curso remove em cascata seções, atividades e matrículas, depois de confirmação na tela.
8. As entradas são validadas com Bean Validation nos DTOs → **400**, com a lista de campos (o formulário mostra o erro embaixo de cada campo).
9. Sem sessão → **401**. Perfil insuficiente → **403**.
10. Em fórum de **avisos**, só professor ou admin abre tópico (aluno → **403**). Qualquer matriculado responde. As mensagens são guardadas como texto escapado (sem HTML ativo).
11. Uma tentativa de questionário cujo tempo acabou é finalizada sozinha quando o aluno abre o resumo (`GET /questionarios/{id}/resumo`) ou tenta responder, e a nota é calculada com o que já estava salvo.

## Mapa de requisitos

Caminhos relativos a `src/main/resources/static/` (front) e `src/main/java/br/edu/ifsul/apnp/` (back).

### Front-end III

| # | Requisito | Onde está |
|---|---|---|
| 1 | HTML semântico, CSS organizado, responsivo | `*.html` (`header`, `nav`, `main`, `aside`, `section`, `article`), `css/tokens.css` (design tokens), `css/apnp.css` (`@media` de largura e de `prefers-reduced-motion`), `css/paginas/*.css`. A gaveta do índice e a dos blocos viram painéis sobrepostos no celular. |
| 2 | Dois objetos literais | `js/config.js:2` (`CONFIG`: URLs, BrasilAPI, locale), `js/estado.js:4` (`ESTADO`: usuário logado, modo de edição, filtros) |
| 3 | Classes e uso de método | `js/modelos/Atividade.js:4` (classe base) e `:31` (`Tarefa extends Atividade`), `js/modelos/Usuario.js:9` (`nomeCompleto()`), `js/modelos/Questionario.js` (`Cronometro.restante()`), `js/api/ApiClient.js:16` |
| 4 | DOM: selecionar, alterar, criar e remover | `js/util/dom.js:3` (`el()` cria elementos), `js/componentes/Toast.js:21` (remove), `js/componentes/Modal.js`, `js/componentes/EditorSecao.js` (cria e remove atividades ao vivo) |
| 5 | Eventos | Filtro e busca em `js/paginas/meusCursos.js:63`, formulários (`js/componentes/FormularioMoodle.js`), arrastar e soltar arquivo (`js/paginas/tarefa.js`), botões do questionário (`js/paginas/tentativa.js`) |
| 6 | API pública com `fetch()` | `js/api/FeriadosService.js` (BrasilAPI), usado em `js/componentes/Calendario.js`, `js/componentes/SemanaFaixa.js` e `js/paginas/painel.js:6` |
| 7 | `async/await` | `js/api/ApiClient.js:34` (`requisitar`), `js/api/FeriadosService.js:14` (`doAno`), todas as `js/paginas/*.js` (top-level `await`) |
| 8 | `try/catch` e estados de carregando, erro e vazio | `js/api/ApiClient.js`, `js/api/FeriadosService.js:17`, `js/componentes/Estado.js` (`carregando`, `erro` com "Tentar novamente", `vazio`) |
| 9 | Arquivos separados e legíveis | `css/` (`tokens.css`, `apnp.css`, `componentes.css`, `paginas/`), `js/api`, `js/modelos`, `js/componentes` (`BarraLateral.js`, `SemanaFaixa.js`…), `js/paginas` (um JS por página), `js/util` (`saudacao.js`, `coresDisciplina.js`…) |
| 10 | README | este arquivo |

### Back-end II

| Seção | Requisito | Onde está |
|---|---|---|
| 1.1 | Controller / Service / Repository | `controller/*Controller.java` (12, incluindo `PainelController`), `service/*Service.java` (ex.: `PainelService`), `repository/*Repository.java` |
| 1.1 | Entidades JPA | `entity/` (19 classes, herança `Atividade` SINGLE_TABLE) |
| 1.1 | DTOs de entrada e saída | `dto/<recurso>/*Request.java` e `*Response.java` (records) |
| 1.1 | Validação | Bean Validation nos DTOs (ex.: `dto/usuario/UsuarioRequest.java`) + regras nos services (`DadosInvalidosException`) |
| 1.1 | REST com métodos HTTP adequados e tratamento de erros | `GET/POST/PUT/DELETE` (tabela acima), `exception/ApiExceptionHandler.java:16` (`@RestControllerAdvice`: 400, 401, 403, 404, 409) |
| 1.2 | Banco relacional, entidades relacionadas, Spring Data JPA | H2/MySQL (`application*.yaml`), `@ManyToOne` / `@OneToMany` (ex.: `entity/Matricula.java:32`), `JpaRepository`. Índices em `entity/Atividade.java:28` (`vencimento`, `fechamento`, `secao_id + ordem`) e `entity/Tentativa.java:14` (questionário + aluno + estado), conferidos por `src/test/java/br/edu/ifsul/apnp/repository/IndicesBancoTest.java` |
| 1.3 | CRUD | Usuários e cursos (Administração do site), seções, atividades e questões (modo de edição), envios e notas. Create, Read, Update e Delete aparecem na tela. |
| 1.4 | Interface web consumindo a API | todas as páginas em `static/` usam `js/api/ApiClient.js`. O Painel usa `/painel/semana` e `/painel/progresso` (`js/paginas/painel.js`) |
| 1.5 | Exportação JSON/XML baixável | `controller/NotaController.java:28` e `:34`, `service/ExportacaoService.java`. Na tela: menu **Exportar** em Notas e Participantes (`js/componentes/MenuExportar.js`) |

## Roteiros de apresentação

### Back-end II (passos do enunciado)

1. **Tema e objetivo:** versão melhorada do APNP, com o fluxo completo de admin, professor e aluno.
2. **Entidades e relacionamentos:** diagrama acima e console H2 (`MATRICULAS`, `ATIVIDADES` com a coluna discriminadora).
3. **Camadas:** abrir `CursoController` → `CursoService` → `CursoRepository` → `Curso` + `CursoRequest`/`CursoResponse`.
4. **CRUD:** como `admin`, criar um usuário (mostrar o erro de *username* duplicado), criar um curso, editar e excluir.
5. **Integração:** matricular o novo usuário. Entrar como ele e mostrar o curso em Meus cursos. Como professor, ligar o modo de edição e criar uma tarefa com "a partir de" no futuro, que o aluno vê bloqueada.
6. **Exportação:** em Notas, Exportar → JSON e XML (o arquivo é baixado).
7. **Painel:** em Postman (ou no navegador), `GET /painel/semana?inicio=…` e `GET /painel/progresso` como aluno e como professor, e o resultado na faixa Sua semana e no bloco de progresso.
8. **Regras:** envio depois da data limite (409), nota acima da máxima (400), aluno tentando abrir aviso no fórum (403), segunda matrícula no mesmo curso (409).

### Front-end III (cerca de 20 minutos)

| Tempo | Conteúdo |
|---|---|
| 0–3 min | Objetivo e API: Painel com a faixa Sua semana e o calendário marcando os feriados da BrasilAPI. Abrir `FeriadosService.js` e mostrar `fetch` + `async/await` + `try/catch`. |
| 3–7 min | Objetos literais (`config.js`, `estado.js`) e classes (`Atividade`/`Tarefa`, `Usuario.nomeCompleto()`, `Cronometro`). |
| 7–12 min | DOM e eventos: busca e filtro em Meus cursos, modo de edição criando e removendo atividades sem recarregar, arrastar e soltar arquivo na tarefa. |
| 12–16 min | Estados de carregando, erro e vazio: desligar a rede no DevTools e mostrar "Tentar novamente"; mostrar uma busca sem resultado. |
| 16–20 min | Responsividade (DevTools em 375 px: barra lateral e gavetas do índice e dos blocos) e organização das pastas `css/` e `js/`. |
