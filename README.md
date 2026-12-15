# Desvario: O Reino do Avesso · Catálogo de Cartas (full-stack)

Aplicação web full-stack com o catálogo das cartas de **Desvario**, um jogo de duelo de cartas autoral inspirado nas regras clássicas de Yu-Gi-Oh! e no universo do absurdo.

Qualquer visitante pode **consultar, buscar, filtrar e ordenar** as cartas. Quem tem conta faz **login com JWT** e pode **criar, editar e excluir as próprias cartas**, tudo sem recarregar a página. O frontend (HTML, CSS, JavaScript e Bootstrap) consome uma **API REST própria** feita em **Node.js + Express**, que guarda os dados em **MySQL**.

| | |
|---|---|
| **Aluno** | Carlos Eduardo Pena Fiel Menon de Freitas (trabalho individual) |
| **Disciplina** | Desenvolvimento Web · FACET-SNP-307 · UNEMAT · 2026/2 |
| **Professor** | Ivan Luiz Pedroso Pires |
| **Avaliação** | Avaliação Final: aplicação full-stack (frontend + backend) |
| **Tema** | Catálogo de cartas do jogo *Desvario: O Reino do Avesso* |
| **Autenticação escolhida** | **JWT** (`jsonwebtoken`) com senhas criptografadas por **bcrypt** |
| **Repositório** | [github.com/carloseduardosnp01-art/desvario-catalogo](https://github.com/carloseduardosnp01-art/desvario-catalogo) |

---

## Sumário
1. [Sobre o tema](#sobre-o-tema)
2. [Tecnologias](#tecnologias)
3. [Como criar o banco e rodar o projeto](#como-criar-o-banco-e-rodar-o-projeto)
4. [Usuários de teste](#usuários-de-teste)
5. [Endpoints da API](#endpoints-da-api)
6. [Autenticação (JWT)](#autenticação-jwt)
7. [Banco de dados](#banco-de-dados)
8. [Funcionalidades do frontend](#funcionalidades-do-frontend)
9. [Segurança](#segurança)
10. [Roteiro de testes](#roteiro-de-testes)
11. [Estrutura de pastas](#estrutura-de-pastas)
12. [Fontes, imagens e bibliotecas](#fontes-imagens-e-bibliotecas)

---

## Sobre o tema

Em Desvario, rios de chá correm morro acima e relógios andam para trás: é o absurdo que mantém o reino vivo e colorido. O **Arquiteto Cinzento** e a **Ordem Cinzenta** (réguas, carimbos e borrachas vivos) querem “corrigir” o mundo, apagando suas cores. O **Sonhador de Tinta**, alguém do nosso mundo que caiu numa poça de tinta, precisa reunir os habitantes do reino em duelos de cartas para salvá-lo.

O banco já vem com as **53 cartas** oficiais do jogo, divididas em quatro categorias (Monstro Normal, Monstro de Efeito, Magia e Armadilha), seis atributos (Chá, Tempo, Tinta, Espelho, Folha e Cinza), seis regiões e quatro decks: os dois iniciais (**Sonhadores de Desvario** e **Ordem Cinzenta**) e as versões novas com os monstros da expansão (**Sonhadores Despertos** e **Ordem do Arquivo**), que mantêm as Magias e Armadilhas do deck original. Cada usuário logado pode criar novas cartas para o catálogo e montar a sua lista de **cartas favoritas**.

---

## Tecnologias

| Parte | Tecnologias |
|---|---|
| **Frontend** | HTML5 semântico, CSS3, JavaScript (`fetch`, `async/await`, arrow functions, manipulação do DOM) e **Bootstrap 5.3** (grid, navbar, cards, formulários, modais, toasts, accordion, abas e paginação) |
| **Backend** | **Node.js** com **Express 5**, ES Modules (`"type": "module"`), `express.Router()`, `cors`, `dotenv` e **nodemon** no modo de desenvolvimento |
| **Banco de dados** | **MySQL** (testado no MySQL 9.1 do WampServer) com o driver **`mysql2/promise`** e pool de conexões |
| **Autenticação** | **JWT** (`jsonwebtoken`) e **bcryptjs** para guardar as senhas como hash |
| **Testes da API** | Arquivo `backend/testes.http` (extensão REST Client do VS Code) |

---

## Como criar o banco e rodar o projeto

**Pré-requisitos:** [Node.js](https://nodejs.org/) 18 ou superior e um servidor **MySQL** rodando (WampServer, XAMPP, MySQL Installer ou Docker).

### 1. Clonar o repositório

```bash
git clone https://github.com/carloseduardosnp01-art/desvario-catalogo.git
cd desvario-catalogo
```

### 2. Criar o banco de dados

O arquivo [`backend/banco.sql`](backend/banco.sql) cria o banco `desvario`, as tabelas `usuarios`, `cartas` e `favoritos` e insere os dados iniciais (2 usuários, 53 cartas e 3 favoritas). Use **uma** das opções:

- **Terminal** (PowerShell, Prompt de Comando ou Bash), na pasta raiz do projeto:
  ```bash
  mysql -u root -p -e "source backend/banco.sql"
  ```
  No WampServer, o `mysql.exe` fica em `C:\wamp64\bin\mysql\mysql<versão>\bin\` (no PowerShell, chame com `& "C:\wamp64\bin\mysql\mysql<versão>\bin\mysql.exe" -u root -p -e "source backend/banco.sql"`). Se o usuário `root` não tiver senha, basta apertar Enter quando ela for pedida.
- **phpMyAdmin ou MySQL Workbench:** abra o arquivo `backend/banco.sql` e execute o script inteiro (no phpMyAdmin: aba **Importar**).

> ⚠️ O script apaga e recria as tabelas `usuarios` e `cartas` do banco `desvario`. Rode de novo sempre que quiser voltar aos dados iniciais.

### 3. Configurar o `.env`

```bash
cd backend
cp .env.example .env
```

No Windows (PowerShell), use `Copy-Item .env.example .env`. Depois abra o `.env` e:
- confira `DB_USER`, `DB_PASSWORD` e `DB_PORT` do seu MySQL;
- preencha `JWT_SECRET` com um texto longo e aleatório (sem ele o servidor não inicia). Para gerar um:
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```

| Variável | Para que serve | Exemplo |
|---|---|---|
| `PORT` | Porta da API | `3000` |
| `CORS_ORIGIN` | Origens que podem chamar a API (separadas por vírgula) | `http://localhost:3000,http://localhost:5500` |
| `DB_HOST`, `DB_PORT` | Endereço do MySQL | `localhost`, `3306` |
| `DB_USER`, `DB_PASSWORD` | Usuário e senha do MySQL | `root`, *(vazio no Wamp)* |
| `DB_NAME` | Nome do banco | `desvario` |
| `JWT_SECRET` | Segredo usado para assinar os tokens | *(texto aleatório)* |
| `JWT_EXPIRES_IN` | Validade do token | `2h` |

### 4. Instalar as dependências e iniciar

```bash
npm install
npm run dev
```

O terminal mostra `API do Desvario rodando em http://localhost:3000`.

### 5. Abrir o site

Acesse **http://localhost:3000**. O próprio Express entrega o frontend (`express.static`) e a API fica em `http://localhost:3000/api`.

> Também dá para abrir o `frontend/index.html` com o **Live Server** do VS Code (porta 5500). Nesse caso o JavaScript chama a API em `http://localhost:3000/api`, que precisa estar rodando. A porta 5500 já está liberada no `CORS_ORIGIN` do `.env.example`.

---

## Usuários de teste

Os dois usuários abaixo são criados pelo `banco.sql`. Também é possível criar uma conta nova pela aba **Criar conta** da tela de login.

| Nome | E-mail | Senha | Observação |
|---|---|---|---|
| Mestre de Desvario | `mestre@desvario.com` | `desvario123` | Dono das 53 cartas iniciais |
| Jogador Convidado | `jogador@desvario.com` | `desvario123` | Começa sem cartas próprias e com 3 favoritas: bom para testar que **não** consegue editar cartas de outro usuário |

---

## Endpoints da API

Base: `http://localhost:3000/api`. Todas as respostas são JSON. Erros vêm no formato `{ "erro": "mensagem" }`. 🔒 = exige o cabeçalho `Authorization: Bearer <token>`.

### Autenticação

| Método | Rota | Corpo | Respostas |
|---|---|---|---|
| `POST` | `/auth/login` | `{ "email", "senha" }` | **200** `{ token, usuario }` · **400** faltou e-mail ou senha · **401** e-mail ou senha incorretos |
| `POST` | `/auth/registro` | `{ "nome", "email", "senha" }` | **201** `{ token, usuario }` · **400** dados inválidos · **409** e-mail já cadastrado |
| `GET` 🔒 | `/auth/eu` | — | **200** `{ id, nome, email }` · **401** sem token ou token inválido |

### Cartas

| Método | Rota | Descrição | Respostas |
|---|---|---|---|
| `GET` | `/cartas` | Lista as cartas (com o nome do autor). Aceita filtros pela query string (tabela abaixo) | **200** · **500** |
| `GET` | `/cartas/:id` | Detalhes de uma carta | **200** · **404** · **500** |
| `POST` 🔒 | `/cartas` | Cria uma carta. O dono (`usuario_id`) vem **do token**, nunca do corpo | **201** carta criada · **400** dados inválidos · **401** · **500** |
| `PUT` 🔒 | `/cartas/:id` | Atualiza uma carta do próprio usuário | **200** · **400** · **401** · **403** carta de outro usuário · **404** · **500** |
| `DELETE` 🔒 | `/cartas/:id` | Exclui uma carta do próprio usuário | **204** sem corpo · **401** · **403** · **404** · **500** |

### Favoritas

Cada usuário tem a sua lista. Todas as rotas exigem token, e o usuário vem **do token**.

| Método | Rota | Descrição | Respostas |
|---|---|---|---|
| `GET` 🔒 | `/favoritos` | Lista as cartas favoritas do usuário logado (a mais recente primeiro) | **200** · **401** · **500** |
| `POST` 🔒 | `/favoritos/:cartaId` | Favorita uma carta | **201** favoritou · **200** já era favorita · **401** · **404** carta inexistente · **500** |
| `DELETE` 🔒 | `/favoritos/:cartaId` | Tira a carta das favoritas | **204** sem corpo · **401** · **404** não estava nas favoritas · **500** |

**Filtros e ordenação de `GET /cartas`** (todos opcionais e combináveis, executados no SQL com `WHERE … LIKE ?` e `ORDER BY`):

| Parâmetro | Valores | Exemplo |
|---|---|---|
| `busca` | Texto procurado no nome e no resumo da carta | `?busca=dragão` |
| `campo` | Campo de ordenação: `id` (padrão), `titulo`, `nivel` ou `atk` | `?campo=titulo` |
| `ordem` | `asc` (padrão) ou `desc` | `?campo=nivel&ordem=desc` |
| `categoria` | `Monstro Normal`, `Monstro de Efeito`, `Magia` ou `Armadilha` | `?categoria=Magia` |
| `atributo` | `CHÁ`, `TEMPO`, `TINTA`, `ESPELHO`, `FOLHA` ou `CINZA` | `?atributo=TINTA` |
| `deck` | `Sonhadores de Desvario`, `Ordem Cinzenta`, `Sonhadores Despertos` ou `Ordem do Arquivo` | `?deck=Ordem%20Cinzenta` |

**Corpo de `POST` e `PUT /cartas`:**

```json
{
  "titulo": "Gato de Tinteiro",
  "categoria": "Monstro de Efeito",
  "subtipo": "Efeito",
  "atributo": "TINTA",
  "nivel": 3,
  "tipo_monstro": "Fera",
  "atk": 1200,
  "def": 900,
  "resumo": "Um gato feito de tinta que pula entre os tinteiros do reino.",
  "efeito": "Uma vez por turno: compre 1 carta.",
  "historia": "",
  "regiao": "Nosso mundo",
  "deck": "Sonhadores de Desvario",
  "copias": 2,
  "imagem": "",
  "descricao_arte": ""
}
```

Regras de validação (respondem **400** com a lista dos problemas):
- `titulo` com 3 a 80 caracteres;
- `categoria` válida e `subtipo` compatível com ela;
- monstros exigem `atributo`, `nivel` (1 a 12), `tipo_monstro`, `atk` e `def` (0 a 5000);
- `resumo` com 10 a 255 caracteres;
- `efeito` obrigatório, exceto em Monstro Normal;
- `regiao` e `deck` entre os valores do jogo;
- `copias` de 1 a 3;
- `imagem` opcional, começando com `http(s)://` ou `img/`.

Rotas inexistentes em `/api` respondem **404**, e um corpo JSON malformado responde **400**.

---

## Autenticação (JWT)

1. O usuário envia e-mail e senha para `POST /api/auth/login`.
2. O backend busca o usuário e compara a senha com o hash salvo usando `bcrypt.compare`.
3. Se estiver certa, gera um token com `jwt.sign({ id, nome, email }, JWT_SECRET, { expiresIn: '2h' })`.
4. O frontend guarda o token no `localStorage` e o envia em toda requisição como `Authorization: Bearer <token>`.
5. O middleware `exigirLogin` ([backend/middlewares/auth.js](backend/middlewares/auth.js)) protege as rotas de escrita: sem token ou com token inválido/expirado, responde **401**. Com token válido, coloca o usuário em `req.usuario`.
6. Na criação, o dono da carta é `req.usuario.id`. Na edição e na exclusão, o controller confere se a carta pertence a esse usuário (senão, **403**). As favoritas também são sempre as de `req.usuario.id`.

Ao abrir o site com uma sessão salva, o frontend confirma o token com `GET /api/auth/eu`. Se a API responder 401 a qualquer momento, a sessão é encerrada e a tela de login é aberta.

---

## Banco de dados

Três tabelas relacionadas, criadas por [`backend/banco.sql`](backend/banco.sql) com `ENGINE=InnoDB` para as chaves estrangeiras funcionarem:

- **usuarios → cartas (1 para N):** cada carta tem o usuário que a criou;
- **usuarios ↔ cartas pela tabela favoritos (N para N):** um usuário favorita várias cartas, e uma carta pode ser favorita de vários usuários.

```
usuarios                         cartas
─────────────────────            ─────────────────────────────────────────────
id          INT PK AI   ◄──┐     id            INT PK AI
nome        VARCHAR(80)    │     titulo        VARCHAR(80)
email       VARCHAR(120) UQ│     categoria     VARCHAR(20)
senha_hash  VARCHAR(100)   │     subtipo       VARCHAR(30)
criado_em   TIMESTAMP      │     atributo, nivel, tipo_monstro, atk, def  (só monstros)
                           │     resumo, efeito, historia, regiao, deck, copias
                           │     imagem, descricao_arte
                           └──── usuario_id    INT FK → usuarios(id) ON DELETE CASCADE
                                 criado_em, atualizado_em

favoritos
─────────────────────────────────────────────────────────────
usuario_id  INT  PK, FK → usuarios(id) ON DELETE CASCADE
carta_id    INT  PK, FK → cartas(id)   ON DELETE CASCADE
criado_em   TIMESTAMP
```

A chave primária dupla `(usuario_id, carta_id)` impede favoritar a mesma carta duas vezes. Se a carta for excluída, ela sai das favoritas de todo mundo automaticamente (`ON DELETE CASCADE`).

A conexão usa um **pool** do `mysql2/promise` ([backend/db/mysql.js](backend/db/mysql.js)). Como os dados ficam no MySQL, eles continuam lá depois de reiniciar o servidor.

---

## Funcionalidades do frontend

- **Catálogo vindo da API:** `GET /api/cartas` com `fetch` + `async/await`. Cada carta é montada no DOM com `createElement`, com paginação de 12 por página.
- **Busca e ordenação pela API:** o texto da busca, os filtros (categoria, atributo, deck) e a ordenação (campo + crescente/decrescente) viram uma query string (`?busca=…&campo=…&ordem=…`), e a filtragem acontece no SQL.
- **Estados da interface:** spinner de carregamento, mensagem de lista vazia com botão **Limpar filtros** e aviso de erro com **Tentar novamente**.
- **Detalhes da carta:** modal do Bootstrap que busca `GET /api/cartas/:id`, com navegação **Anterior/Próxima** e o nome de quem cadastrou a carta.
- **Login e cadastro:** modal com as abas **Entrar** e **Criar conta**. Depois do login, o menu mostra o avatar com a inicial, o nome, o e-mail e o botão **Sair**.
- **Elementos só para quem está logado:** o botão **+ Nova carta** fica escondido para visitantes. **Editar** e **Excluir** só aparecem nas cartas do próprio usuário.
- **Criar e editar com o mesmo formulário:** um modal com campo oculto `id` (vazio = criar, preenchido = editar). Os campos de monstro aparecem ou somem conforme a categoria, e os subtipos se ajustam a ela.
- **Validação antes do envio:** as mesmas regras da API, com a mensagem embaixo de cada campo (`is-invalid` do Bootstrap) e o foco levado ao primeiro erro. A API valida de novo.
- **Cartas favoritas:** o botão **♡** de cada carta (e o botão **Favoritar** dos detalhes) salva a carta na conta do usuário com `POST /api/favoritos/:id`, e um novo clique tira com `DELETE`. A seção **Minhas cartas favoritas** (link **Favoritas** no menu) mostra a lista vinda de `GET /api/favoritos`. Visitantes que clicam no coração são levados ao login.
- **Excluir com confirmação:** modal “Excluir a carta …? Esta ação não pode ser desfeita.”
- **Sem recarregar a página:** depois de criar, editar, excluir ou favoritar, o catálogo, os decks, as regiões e as favoritas são atualizados com novas requisições.
- **Mensagens amigáveis:** erros 400, 401, 403, 404 e 500 (e falha de conexão) aparecem em **toasts** e **alerts** do Bootstrap, não só no console. Um 401 encerra a sessão e reabre o login.
- **Conteúdo do jogo:** apresentação com leque de cartas, história em capítulos, as cinco regiões em abas (com as cartas de cada região vindas da API), regras em accordion e os quatro decks montados a partir das cartas cadastradas (as versões novas juntam os próprios monstros com as Magias e Armadilhas do deck original).
- **Acessibilidade:** HTML semântico (`header`, `nav`, `main`, `section`, `footer`), link “Pular para o conteúdo”, `label` em todos os campos, mensagens de erro ligadas aos campos por `aria-describedby`, `alt` nas imagens, `aria-live` na contagem e nos avisos, foco visível dourado e contraste AA.
- **Responsivo:** grid do Bootstrap com 2 colunas no celular, 3 em tablets e 4 em telas grandes. Menu colapsável que fecha com **Esc**.

---

## Segurança

- **Consultas parametrizadas:** todo SQL usa `?` (`db.query(sql, valores)`); nenhum texto do usuário é concatenado na consulta. A ordenação só aceita uma lista fechada de colunas (`id`, `titulo`, `nivel`, `atk`) e `asc`/`desc`.
- **Senhas com hash:** `bcrypt.hash(senha, 10)`; a senha em texto puro nunca é salva nem devolvida.
- **Segredos fora do Git:** o `.env` (com o `JWT_SECRET` e a senha do banco) está no `.gitignore`; só o `.env.example` vai para o repositório. `node_modules/` e arquivos de credenciais (`key.json`) também estão no `.gitignore`.
- **CORS configurado:** só as origens listadas em `CORS_ORIGIN` podem chamar a API pelo navegador.
- **Dono vindo do token:** o `usuario_id` nunca é lido do corpo da requisição, só o dono altera ou exclui a carta, e cada usuário só vê e altera as próprias favoritas.
- **Textos inseridos com `textContent`:** o frontend não usa `innerHTML` com dados da API, o que evita injeção de HTML.

---

## Roteiro de testes

Os cenários abaixo também estão prontos em [`backend/testes.http`](backend/testes.http) (abra no VS Code com a extensão **REST Client** e clique em *Send Request*).

| # | Teste | Resultado esperado |
|---|---|---|
| 1 | Clonar em uma pasta nova e seguir o passo a passo acima | API sobe com `npm run dev` e o site abre em `http://localhost:3000` |
| 2 | Sem login, abrir o site | As 53 cartas aparecem; não há botões de criar, editar ou excluir |
| 3 | Sem login, `POST /api/cartas` direto (pelo `testes.http`) | **401** “Token não informado” |
| 4 | Login com e-mail ou senha errados | Mensagem “E-mail ou senha incorretos” (API: **401**) |
| 5 | Login como `jogador@desvario.com` | Nome, e-mail e avatar no menu; botão **+ Nova carta** aparece |
| 6 | Clicar em **Salvar carta** com o formulário vazio | O frontend destaca os campos e não envia; enviando direto à API → **400** |
| 7 | Criar uma carta válida | Toast “Carta criada!”, carta aparece no catálogo, no deck e na região sem recarregar |
| 8 | Buscar pelo nome e trocar a ordenação | A lista muda conforme a resposta da API (`?busca=…&campo=…&ordem=…`) |
| 9 | Editar a carta criada | Formulário vem preenchido; depois de salvar, a lista já mostra a mudança |
| 10 | Como jogador, `PUT /api/cartas/1` (carta do Mestre) | **403**; na tela, as cartas do Mestre não têm Editar/Excluir |
| 11 | Excluir a carta criada | Pede confirmação; depois some da lista (API: **204**) |
| 12 | Parar o servidor (Ctrl+C) e rodar `npm run dev` de novo | As cartas criadas continuam lá (dados no MySQL) |
| 13 | Com o site aberto, parar o servidor e mudar um filtro | Aviso “Não foi possível conectar à API” com botão **Tentar novamente** |
| 14 | Trocar o token salvo por um inválido e tentar salvar | Toast de sessão expirada e a tela de login abre (API: **401**) |
| 15 | Sem login, clicar no **♡** de uma carta | A tela de login abre; `GET /api/favoritos` sem token → **401** |
| 16 | Logado, clicar no **♡** de uma carta | Coração fica cheio, toast de confirmação e a carta aparece em **Minhas cartas favoritas** (API: **201**) |
| 17 | Recarregar a página ou entrar de outro computador | As favoritas continuam lá (estão no MySQL, ligadas ao usuário) |
| 18 | Clicar de novo no **♡** | A carta sai das favoritas (API: **204**) |
| 19 | Conferir o GitHub | Sem `.env`, `key.json` ou `node_modules` no repositório |

---

## Estrutura de pastas

```
desvario-catalogo/
├── README.md
├── .gitignore               # .env, key.json, node_modules/ e arquivos locais ficam fora do Git
├── frontend/
│   ├── index.html           # página única (header, nav, main, footer e os modais)
│   ├── css/style.css        # identidade visual: molduras, atributos, animações
│   ├── js/main.js           # fetch + async/await: catálogo, login, CRUD, favoritas e avisos
│   ├── img/                 # artes das cartas, regiões, atributos e logo
│   └── fontes/              # Cinzel e Crimson Pro (woff2)
├── backend/
│   ├── package.json         # "type": "module" e o script "dev" com nodemon
│   ├── server.js            # só configura o app e monta as rotas
│   ├── .env.example         # modelo do .env (o .env real não vai para o Git)
│   ├── banco.sql            # cria o banco, as tabelas e os dados iniciais
│   ├── testes.http          # roteiro de testes da API (REST Client)
│   ├── db/mysql.js          # pool de conexões (mysql2/promise)
│   ├── middlewares/
│   │   ├── auth.js          # exigirLogin: valida o token JWT
│   │   └── erros.js         # 404 de rota inexistente e tratamento de erros
│   ├── routes/
│   │   ├── auth.js          # /api/auth
│   │   ├── cartas.js        # /api/cartas
│   │   └── favoritos.js     # /api/favoritos
│   └── controllers/
│       ├── auth.js          # login, registro e "quem sou eu"
│       ├── cartas.js        # listar, obter, criar, atualizar e remover
│       └── favoritos.js     # listar, favoritar e desfavoritar
└── docs/                    # planilha das cartas e descrições das artes
```

### Organização do `main.js`

O arquivo é dividido em blocos numerados, todos com arrow functions:

1. Configuração, estado e elementos da página
2. Comunicação com a API (`requisitar`, que adiciona o token e transforma erros HTTP em exceções, e o objeto `api`)
3. Avisos (toasts) e estados da interface
4. Sessão: login, cadastro e sair
5. Montagem das cartas
6. Catálogo: busca, ordenação e paginação
7. Detalhes da carta
8. Formulário de criar e editar
9. Exclusão
10. Favoritas
11. Decks e regiões
12. Eventos e início

---

## Fontes, imagens e bibliotecas

| Recurso | Origem | Licença |
|---|---|---|
| Textos, cartas, regras e dados | Autorais | — |
| Ícones de Magia e Armadilha (`frontend/img/atributos/magia.svg` e `armadilha.svg`), arte padrão (`frontend/img/cartas/sem-arte.svg`) e SVGs inline do `index.html` | Autorais (SVG escrito à mão) | — |
| Artes das cartas (`img/cartas/dsv-*.webp`), das regiões, dos atributos e logo | Geradas com inteligência artificial a partir das descrições autorais em `docs/`, depois recortadas e comprimidas para o site | — |
| [Bootstrap 5.3.3](https://getbootstrap.com/) (CSS e JS com Popper) | CDN jsDelivr | MIT |
| Fontes [Cinzel](https://fonts.google.com/specimen/Cinzel) e [Crimson Pro](https://fonts.google.com/specimen/Crimson+Pro) | Google Fonts (arquivos em `frontend/fontes/`) | SIL Open Font License |
| [Express](https://expressjs.com/), [mysql2](https://github.com/sidorares/node-mysql2), [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken), [bcryptjs](https://github.com/dcodeIO/bcrypt.js), [cors](https://github.com/expressjs/cors), [dotenv](https://github.com/motdotla/dotenv) e [nodemon](https://nodemon.io/) | npm | MIT |
| Estrutura de regras (Nível, Tributo, Magias e Armadilhas) | Inspirada em *Yu-Gi-Oh!* (Konami). Projeto acadêmico, sem fins comerciais e sem uso de marcas, nomes ou imagens do jogo original | — |
| Ferramentas | VS Code, DevTools do navegador, WampServer (MySQL) e REST Client | — |
| Assistente de programação | Claude Code (Anthropic), usado como auxílio no desenvolvimento: sugestões de código, revisão e testes. | — |
