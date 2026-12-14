/* ==========================================================================
   Desvario · frontend/js/main.js
   Frontend que consome a API própria (backend/) com fetch + async/await.

     1. Configuração, estado e elementos da página
     2. Comunicação com a API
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
   ========================================================================== */


/* ---------- 1. Configuração, estado e elementos da página ---------- */

// Aberto pelo Express (qualquer PORT do .env): mesma origem.
// Aberto pelo Live Server (porta 5500) ou direto do arquivo: aponta para a API na porta 3000.
const abertoForaDoExpress = location.port === "5500" || location.protocol === "file:";
const API_URL = abertoForaDoExpress ? "http://localhost:3000/api" : "/api";
const CARTAS_POR_PAGINA = 12;
const CHAVE_SESSAO = "desvario-sessao";
const IMAGEM_PADRAO = "img/cartas/sem-arte.svg";

const estado = {
  token: null,         // token JWT devolvido pelo login
  usuario: null,       // { id, nome, email } do usuário logado
  todas: [],           // todas as cartas (para decks e regiões)
  resultado: [],       // cartas que voltaram da busca atual
  pagina: 1,
  buscaAtual: 0,       // número da busca mais recente (ignora respostas atrasadas)
  cartaAberta: null,   // carta mostrada no modal de detalhes
  idPedido: null,      // última carta pedida no modal (ignora respostas atrasadas)
  listaDoModal: [],    // lista percorrida por "Anterior" e "Próxima"
  posicaoNoModal: -1,  // posição da carta aberta dentro dessa lista
  cartaParaExcluir: null,
  favoritas: [],             // cartas favoritas do usuário logado (GET /api/favoritos)
  idsFavoritas: new Set(),   // ids dessas cartas, para saber rápido se uma carta é favorita
};

const $ = (seletor) => document.querySelector(seletor);

// Busca e filtros
const campoBusca = $("#filtro-busca");
const selectCampo = $("#filtro-campo");
const selectOrdem = $("#filtro-ordem");
const selectCategoria = $("#filtro-categoria");
const selectAtributo = $("#filtro-atributo");
const selectDeck = $("#filtro-deck");

// Catálogo
const listaCartas = $("#lista-cartas");
const statusCatalogo = $("#status-catalogo");
const contagem = $("#contagem-resultados");
const paginacao = $("#paginacao");

// Favoritas
const listaFavoritas = $("#lista-favoritas");
const statusFavoritas = $("#status-favoritas");
const contagemFavoritas = $("#contagem-favoritas");

// Formulário da carta
const formCarta = $("#form-carta");
const selectCategoriaCarta = $("#carta-categoria");
const selectSubtipo = $("#carta-subtipo");

// Modais do Bootstrap (abertos e fechados também pelo JavaScript)
const modalLogin = bootstrap.Modal.getOrCreateInstance($("#modal-login"));
const modalFormulario = bootstrap.Modal.getOrCreateInstance($("#modal-form-carta"));
const modalConfirmar = bootstrap.Modal.getOrCreateInstance($("#modal-confirmar"));

const ATRIBUTOS = {
  "CHÁ": { chave: "cha", nome: "Chá" },
  TEMPO: { chave: "tempo", nome: "Tempo" },
  TINTA: { chave: "tinta", nome: "Tinta" },
  ESPELHO: { chave: "espelho", nome: "Espelho" },
  FOLHA: { chave: "folha", nome: "Folha" },
  CINZA: { chave: "cinza", nome: "Cinza" },
};

// Cor da moldura de cada categoria (usada pelo CSS por meio do atributo data-moldura)
const MOLDURAS = {
  "Monstro Normal": "normal",
  "Monstro de Efeito": "efeito",
  Magia: "magia",
  Armadilha: "armadilha",
};

// Subtipos permitidos em cada categoria (as mesmas regras validadas pela API)
const SUBTIPOS = {
  "Monstro Normal": ["Normal"],
  "Monstro de Efeito": ["Efeito", "Efeito FLIP"],
  Magia: ["Magia Normal", "Magia Contínua", "Magia de Equipamento", "Magia de Campo"],
  Armadilha: ["Armadilha Normal", "Armadilha Contínua", "Armadilha de Resposta"],
};


/* ---------- 2. Comunicação com a API ---------- */

// Mensagens amigáveis para quando a API não manda uma mensagem própria
const MENSAGENS_STATUS = {
  400: "Os dados enviados são inválidos.",
  401: "Sua sessão expirou. Entre novamente.",
  403: "Você não tem permissão para fazer isso.",
  404: "O item procurado não foi encontrado.",
  500: "Erro no servidor. Tente novamente em instantes.",
};

// Faz a requisição, envia o token quando há usuário logado e transforma erros HTTP em exceções.
const requisitar = async (caminho, opcoes = {}) => {
  const cabecalhos = { "Content-Type": "application/json" };
  if (estado.token) {
    cabecalhos.Authorization = `Bearer ${estado.token}`;
  }

  let resposta;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, { ...opcoes, headers: cabecalhos });
  } catch {
    // O fetch só rejeita em falha de rede (servidor desligado, sem internet)
    throw new Error("Não foi possível conectar à API. Verifique se o servidor está rodando.");
  }

  if (resposta.status === 204) {
    return null; // sucesso sem corpo (DELETE)
  }
  const corpo = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    const erro = new Error(corpo.erro || MENSAGENS_STATUS[resposta.status] || `Erro HTTP ${resposta.status}`);
    erro.status = resposta.status;
    throw erro;
  }
  return corpo;
};

const enviarJSON = (metodo, dados) => ({ method: metodo, body: JSON.stringify(dados) });

const api = {
  listar: (consulta = "") => requisitar(`/cartas${consulta}`),
  obter: (id) => requisitar(`/cartas/${id}`),
  criar: (dados) => requisitar("/cartas", enviarJSON("POST", dados)),
  atualizar: (id, dados) => requisitar(`/cartas/${id}`, enviarJSON("PUT", dados)),
  remover: (id) => requisitar(`/cartas/${id}`, { method: "DELETE" }),
  login: (dados) => requisitar("/auth/login", enviarJSON("POST", dados)),
  registrar: (dados) => requisitar("/auth/registro", enviarJSON("POST", dados)),
  eu: () => requisitar("/auth/eu"),
  favoritas: () => requisitar("/favoritos"),
  favoritar: (id) => requisitar(`/favoritos/${id}`, { method: "POST" }),
  desfavoritar: (id) => requisitar(`/favoritos/${id}`, { method: "DELETE" }),
};


/* ---------- 3. Avisos (toasts) e estados da interface ---------- */

const criarElemento = (tag, classe = "", texto = "") => {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (texto) elemento.textContent = texto;
  return elemento;
};

// Aviso na tela com o toast do Bootstrap: tipo "success" ou "danger"
const avisar = (mensagem, tipo = "success") => {
  const toast = criarElemento("div", `toast align-items-center text-bg-${tipo} border-0`);
  toast.setAttribute("role", tipo === "danger" ? "alert" : "status");
  toast.setAttribute("aria-live", tipo === "danger" ? "assertive" : "polite");

  const conteudo = criarElemento("div", "d-flex");
  const fechar = criarElemento("button", "btn-close btn-close-white me-2 m-auto");
  fechar.type = "button";
  fechar.setAttribute("data-bs-dismiss", "toast");
  fechar.setAttribute("aria-label", "Fechar aviso");
  conteudo.append(criarElemento("div", "toast-body", mensagem), fechar);
  toast.appendChild(conteudo);

  $("#avisos").appendChild(toast);
  toast.addEventListener("hidden.bs.toast", () => toast.remove());
  bootstrap.Toast.getOrCreateInstance(toast, { delay: 6000 }).show();
};

// Tratamento comum dos erros: 401 encerra a sessão e leva de volta ao login
const tratarErro = (erro) => {
  if (erro.status === 401) {
    encerrarSessao();
    abrirLogin("Sua sessão expirou ou não é válida. Entre novamente para continuar.");
  }
  avisar(erro.message, "danger");
};

const mostrarCarregando = (area, mensagem) => {
  const bloco = criarElemento("div", "estado estado--carregando");
  bloco.setAttribute("role", "status");
  const spinner = criarElemento("div", "spinner-border text-desvario");
  spinner.setAttribute("aria-hidden", "true");
  bloco.append(spinner, criarElemento("p", "mb-0", mensagem));
  area.replaceChildren(bloco);
};

const mostrarVazio = (area, mensagem) => {
  const bloco = criarElemento("div", "estado estado--vazio");
  bloco.setAttribute("role", "status");
  const botao = criarElemento("button", "btn btn-outline-secondary", "Limpar filtros");
  botao.type = "button";
  botao.addEventListener("click", limparFiltros);
  bloco.append(criarElemento("p", "", mensagem), botao);
  area.replaceChildren(bloco);
};

// Aviso de erro com o botão "Tentar novamente" (aoTentarNovamente é um callback)
const mostrarErro = (area, titulo, mensagem, aoTentarNovamente) => {
  const bloco = criarElemento("div", "alert alert-danger estado estado--erro");
  bloco.setAttribute("role", "alert");
  const botao = criarElemento("button", "btn btn-danger", "Tentar novamente");
  botao.type = "button";
  botao.addEventListener("click", aoTentarNovamente);
  bloco.append(criarElemento("p", "fw-bold mb-1", titulo), criarElemento("p", "", mensagem), botao);
  area.replaceChildren(bloco);
};


/* ---------- 4. Sessão: login, cadastro e sair ---------- */

// O token fica no localStorage para a sessão continuar ao recarregar a página
const salvarSessao = ({ token, usuario }) => {
  estado.token = token;
  estado.usuario = usuario;
  localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token, usuario }));
  atualizarInterfaceSessao();
  carregarFavoritas();
};

const encerrarSessao = () => {
  estado.token = null;
  estado.usuario = null;
  estado.favoritas = [];
  estado.idsFavoritas = new Set();
  localStorage.removeItem(CHAVE_SESSAO);
  atualizarInterfaceSessao();
};

// Ao abrir o site, recupera a sessão salva e confirma com a API se o token ainda vale
const restaurarSessao = async () => {
  const salva = JSON.parse(localStorage.getItem(CHAVE_SESSAO) || "null");
  if (!salva) return;
  estado.token = salva.token;
  try {
    salvarSessao({ token: salva.token, usuario: await api.eu() });
  } catch (erro) {
    if (erro.status === 401) {
      encerrarSessao();
      avisar("Sua sessão expirou. Entre novamente.", "danger");
    } else {
      salvarSessao(salva); // API fora do ar: mantém a sessão salva e deixa o aviso para o catálogo
    }
  }
};

const ehDono = (carta) => Boolean(estado.usuario) && carta.usuario_id === estado.usuario.id;

// Mostra ou esconde o que depende de login e redesenha os botões das cartas
const atualizarInterfaceSessao = () => {
  const logado = Boolean(estado.usuario);
  $("#botao-entrar").hidden = logado;
  $("#usuario-logado").hidden = !logado;
  $("#botao-nova-carta").hidden = !logado;
  $("#dica-login").hidden = logado;
  $("#dica-favoritas").hidden = logado;

  if (logado) {
    $("#usuario-nome").textContent = estado.usuario.nome;
    $("#usuario-email").textContent = estado.usuario.email;
    $("#usuario-avatar").textContent = estado.usuario.nome.charAt(0).toUpperCase();
  }
  if (listaCartas.childElementCount > 0) mostrarPagina(); // mostra ou esconde Editar/Excluir
  if (estado.cartaAberta) atualizarAcoesDetalhes();
  if (!logado) desenharFavoritas(); // ao sair, a seção volta a mostrar só a dica de login
};

const abrirLogin = (mensagem = "") => {
  mostrarAlerta($("#login-alerta"), mensagem);
  modalLogin.show();
};

// Alerta dentro de um formulário (texto vazio = esconde)
const mostrarAlerta = (alerta, mensagem) => {
  alerta.textContent = mensagem;
  alerta.hidden = !mensagem;
};

// Marca um campo como inválido (ou válido) e escreve a mensagem na div .invalid-feedback logo abaixo dele
const marcarCampo = (campo, mensagem) => {
  campo.classList.toggle("is-invalid", Boolean(mensagem));
  campo.setAttribute("aria-invalid", mensagem ? "true" : "false");
  const feedback = campo.parentElement.querySelector(".invalid-feedback");
  if (feedback) feedback.textContent = mensagem;
};

// Valida os campos de um formulário de login/cadastro antes de enviar
const validarCamposSessao = (form, regras) => {
  let valido = true;
  Object.entries(regras).forEach(([nome, regra]) => {
    const campo = form.elements[nome];
    const mensagem = regra(campo.value.trim());
    marcarCampo(campo, mensagem);
    if (mensagem && valido) {
      campo.focus();
      valido = false;
    }
  });
  return valido;
};

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const entrar = async (evento) => {
  evento.preventDefault();
  const form = evento.target;
  const valido = validarCamposSessao(form, {
    email: (valor) => (EMAIL_VALIDO.test(valor) ? "" : "Informe um e-mail válido."),
    senha: (valor) => (valor ? "" : "Informe a senha."),
  });
  if (!valido) return;

  await enviarSessao(form, () => api.login({ email: form.email.value.trim(), senha: form.senha.value }));
};

const criarConta = async (evento) => {
  evento.preventDefault();
  const form = evento.target;
  const valido = validarCamposSessao(form, {
    nome: (valor) => (valor.length >= 2 ? "" : "Informe o seu nome (mínimo de 2 letras)."),
    email: (valor) => (EMAIL_VALIDO.test(valor) ? "" : "Informe um e-mail válido."),
    senha: (valor) => (valor.length >= 6 ? "" : "A senha deve ter pelo menos 6 caracteres."),
  });
  if (!valido) return;

  await enviarSessao(form, () => api.registrar({
    nome: form.nome.value.trim(),
    email: form.email.value.trim(),
    senha: form.senha.value,
  }));
};

// Parte comum de entrar e criar conta: chama a API, salva a sessão e fecha o modal
const enviarSessao = async (form, chamarApi) => {
  const botao = form.querySelector("[type=submit]");
  botao.disabled = true;
  mostrarAlerta($("#login-alerta"), "");
  try {
    const resposta = await chamarApi();
    salvarSessao(resposta);
    form.reset();
    modalLogin.hide();
    avisar(`Bem-vindo(a), ${resposta.usuario.nome}!`);
  } catch (erro) {
    mostrarAlerta($("#login-alerta"), erro.message);
  } finally {
    botao.disabled = false;
  }
};

const sair = () => {
  encerrarSessao();
  avisar("Você saiu da sua conta.");
};


/* ---------- 5. Montagem das cartas ---------- */

const ehMonstro = (carta) => carta.categoria === "Monstro Normal" || carta.categoria === "Monstro de Efeito";

const codigoDaCarta = (carta) => `DSV-${String(carta.id).padStart(3, "0")}`;

// Imagem da carta; se não houver ou não carregar, usa a arte padrão
const preencherArte = (imagem, carta, textoAlternativo) => {
  imagem.addEventListener("error", () => { imagem.src = IMAGEM_PADRAO; }, { once: true });
  imagem.src = carta.imagem || IMAGEM_PADRAO;
  imagem.alt = textoAlternativo;
};

// Cria a <img> da arte (usada no catálogo, nos decks e nas regiões)
const criarArte = (classe, carta, textoAlternativo) => {
  const arte = criarElemento("img", classe);
  arte.width = 640;
  arte.height = 640;
  arte.loading = "lazy";
  preencherArte(arte, carta, textoAlternativo);
  return arte;
};

// Ícone do canto da carta: o atributo (monstros) ou o tipo da carta (Magia e Armadilha)
const preencherIcone = (icone, carta) => {
  const atributo = ATRIBUTOS[carta.atributo];
  const chave = ehMonstro(carta) && atributo ? atributo.chave : MOLDURAS[carta.categoria];
  const nome = ehMonstro(carta) && atributo ? `Atributo ${atributo.nome}` : `Carta de ${carta.categoria}`;
  icone.setAttribute("data-atributo", chave);
  icone.setAttribute("aria-label", nome);
  icone.setAttribute("title", nome);
};

// Estrelas de Nível (monstros) ou o subtipo entre colchetes (Magias e Armadilhas)
const preencherNivel = (paragrafo, carta) => {
  if (ehMonstro(carta)) {
    const estrelas = criarElemento("span", "estrelas", "★".repeat(carta.nivel));
    estrelas.setAttribute("aria-hidden", "true");
    paragrafo.replaceChildren(estrelas, criarElemento("span", "visually-hidden", `Nível ${carta.nivel}`));
  } else {
    paragrafo.replaceChildren(criarElemento("span", "subtipo-magia", `[${carta.subtipo}]`));
  }
};

const descreverTributos = (nivel) => {
  if (nivel <= 4) return "Sem Tributo";
  if (nivel <= 6) return "1 Tributo";
  return "2 Tributos";
};

// Botão que abre um modal do Bootstrap (data-bs-*) e executa uma ação ao ser clicado
const criarBotaoModal = (texto, classe, alvo, aoClicar) => {
  const botao = criarElemento("button", classe, texto);
  botao.type = "button";
  botao.setAttribute("data-bs-toggle", "modal");
  botao.setAttribute("data-bs-target", alvo);
  botao.addEventListener("click", aoClicar);
  return botao;
};

// Monta uma carta do catálogo com createElement.
// lista = cartas percorridas por "Anterior"/"Próxima" nos detalhes (padrão: o resultado da busca)
const criarCarta = (carta, lista = null) => {
  const coluna = criarElemento("div", "col");
  const artigo = criarElemento("article", "card carta h-100");
  artigo.setAttribute("data-moldura", MOLDURAS[carta.categoria]);

  const icone = criarElemento("span", "icone-atributo");
  icone.setAttribute("role", "img");
  preencherIcone(icone, carta);
  const topo = criarElemento("div", "carta__topo");
  topo.append(criarElemento("h3", "card-title carta__nome", carta.titulo), icone);

  const nivel = criarElemento("p", "carta__nivel");
  preencherNivel(nivel, carta);

  const arte = criarArte("carta__arte", carta, `Ilustração da carta ${carta.titulo}`);

  const tipo = ehMonstro(carta) ? `[${carta.categoria}]` : `[Carta de ${carta.categoria}]`;
  const caixa = criarElemento("div", "card-body carta__caixa-texto");
  caixa.append(criarElemento("p", "carta__tipo", tipo), criarElemento("p", "card-text carta__resumo", carta.resumo));

  const detalhes = criarBotaoModal("Ver detalhes", "btn btn-sm btn-desvario", "#modal-carta", () => abrirDetalhes(carta.id, lista));
  detalhes.appendChild(criarElemento("span", "visually-hidden", ` de ${carta.titulo}`));
  const botoes = criarElemento("div", "carta__botoes");
  botoes.append(criarBotaoFavorita(carta), detalhes);
  const rodape = criarElemento("div", "card-footer carta__rodape");
  rodape.append(criarElemento("span", "carta__codigo", codigoDaCarta(carta)), botoes);

  artigo.append(topo, nivel, arte, caixa, rodape);
  if (ehDono(carta)) {
    artigo.appendChild(criarAcoesDoDono(carta));
  }
  coluna.appendChild(artigo);
  return coluna;
};

// Botões "Editar" e "Excluir": só aparecem nas cartas do usuário logado
const criarAcoesDoDono = (carta) => {
  const acoes = criarElemento("div", "carta__acoes");
  const editar = criarBotaoModal("Editar", "btn btn-sm btn-light", "#modal-form-carta", () => prepararFormulario(carta));
  const excluir = criarBotaoModal("Excluir", "btn btn-sm btn-danger", "#modal-confirmar", () => prepararExclusao(carta));
  editar.appendChild(criarElemento("span", "visually-hidden", ` ${carta.titulo}`));
  excluir.appendChild(criarElemento("span", "visually-hidden", ` ${carta.titulo}`));
  acoes.append(editar, excluir);
  return acoes;
};


/* ---------- 6. Catálogo: busca, ordenação e paginação ---------- */

// Monta a query string com os filtros preenchidos: ?busca=…&campo=…&ordem=…
const montarConsulta = () => {
  const filtros = {
    busca: campoBusca.value.trim(),
    campo: selectCampo.value,
    ordem: selectOrdem.value,
    categoria: selectCategoria.value,
    atributo: selectAtributo.value,
    deck: selectDeck.value,
  };
  const partes = Object.entries(filtros)
    .filter(([, valor]) => valor !== "")
    .map(([chave, valor]) => `${chave}=${encodeURIComponent(valor)}`);
  return `?${partes.join("&")}`;
};

// A busca, os filtros e a ordenação são feitos pela API (no SQL).
// manterPagina = true depois de salvar ou excluir, para não voltar à página 1.
const carregarCatalogo = async (manterPagina = false) => {
  const numeroDaBusca = ++estado.buscaAtual;
  mostrarCarregando(statusCatalogo, "Carregando as cartas de Desvario…");
  listaCartas.replaceChildren();
  paginacao.hidden = true;
  contagem.textContent = "";

  try {
    const cartas = await api.listar(montarConsulta());
    if (numeroDaBusca !== estado.buscaAtual) return; // já existe uma busca mais nova
    estado.resultado = cartas;
    if (!manterPagina) estado.pagina = 1;
    mostrarPagina();
  } catch (erro) {
    if (numeroDaBusca !== estado.buscaAtual) return;
    mostrarErro(statusCatalogo, "Não foi possível carregar o catálogo.", erro.message, () => carregarCatalogo());
  }
};

// Espera o usuário parar de digitar por um instante antes de buscar
let esperaBusca;
const buscarAoDigitar = () => {
  clearTimeout(esperaBusca);
  esperaBusca = setTimeout(() => carregarCatalogo(), 300);
};

const limparFiltros = () => {
  $("#form-filtros").reset();
  carregarCatalogo();
};

// Desenha só as cartas da página atual
const mostrarPagina = () => {
  const total = estado.resultado.length;
  if (total === 0) {
    listaCartas.replaceChildren();
    paginacao.hidden = true;
    contagem.textContent = "Nenhuma carta encontrada.";
    mostrarVazio(statusCatalogo, "Nenhuma carta corresponde à busca ou aos filtros escolhidos.");
    return;
  }

  statusCatalogo.replaceChildren();
  const totalPaginas = Math.ceil(total / CARTAS_POR_PAGINA);
  estado.pagina = Math.min(estado.pagina, totalPaginas);
  const inicio = (estado.pagina - 1) * CARTAS_POR_PAGINA;
  const cartasDaPagina = estado.resultado.slice(inicio, inicio + CARTAS_POR_PAGINA);

  listaCartas.replaceChildren(...cartasDaPagina.map((carta) => criarCarta(carta)));
  contagem.textContent = `${total} ${total === 1 ? "carta encontrada" : "cartas encontradas"} · exibindo ${inicio + 1}–${inicio + cartasDaPagina.length}.`;
  desenharPaginacao(totalPaginas);
};

const desenharPaginacao = (totalPaginas) => {
  paginacao.hidden = totalPaginas <= 1;
  if (totalPaginas <= 1) {
    paginacao.replaceChildren();
    return;
  }
  const lista = criarElemento("ul", "pagination justify-content-center flex-wrap");
  lista.appendChild(criarBotaoPagina("‹", estado.pagina - 1, "Página anterior", estado.pagina === 1));
  for (let numero = 1; numero <= totalPaginas; numero++) {
    lista.appendChild(criarBotaoPagina(String(numero), numero, `Página ${numero}`, false, numero === estado.pagina));
  }
  lista.appendChild(criarBotaoPagina("›", estado.pagina + 1, "Próxima página", estado.pagina === totalPaginas));
  paginacao.replaceChildren(lista);
};

const criarBotaoPagina = (rotulo, pagina, descricao, desabilitado, atual = false) => {
  const item = criarElemento("li", "page-item");
  const botao = criarElemento("button", "page-link", rotulo);
  botao.type = "button";
  botao.setAttribute("aria-label", descricao);
  if (desabilitado) {
    item.classList.add("disabled");
    botao.disabled = true;
  }
  if (atual) {
    item.classList.add("active");
    botao.setAttribute("aria-current", "page");
  }
  botao.addEventListener("click", () => {
    estado.pagina = pagina;
    mostrarPagina();
    contagem.scrollIntoView();
  });
  item.appendChild(botao);
  return item;
};


/* ---------- 7. Detalhes da carta ---------- */

// lista = cartas percorridas por "Anterior"/"Próxima" (se não vier, usa o resultado da busca ou todas)
const abrirDetalhes = async (id, lista = null) => {
  const estaNoResultado = estado.resultado.some((carta) => carta.id === id);
  estado.listaDoModal = lista ?? (estaNoResultado ? estado.resultado : estado.todas);
  estado.cartaAberta = null;
  estado.idPedido = id;
  atualizarNavegacao(id);
  atualizarAcoesDetalhes();

  $("#modal-carta-titulo").textContent = "Detalhes da carta";
  $("#detalhe-conteudo").hidden = true;
  mostrarCarregando($("#detalhe-status"), "Consultando os detalhes da carta…");

  try {
    const carta = await api.obter(id); // nova requisição: GET /api/cartas/:id
    if (estado.idPedido !== id) return; // o usuário já pediu outra carta
    estado.cartaAberta = carta;
    preencherDetalhes(carta);
    atualizarAcoesDetalhes();
    $("#detalhe-status").replaceChildren();
    $("#detalhe-conteudo").hidden = false;
  } catch (erro) {
    if (estado.idPedido !== id) return;
    mostrarErro($("#detalhe-status"), "Não foi possível carregar os detalhes desta carta.", erro.message, () => abrirDetalhes(id));
  }
};

const preencherDetalhes = (carta) => {
  const monstro = ehMonstro(carta);
  const texto = (seletor, valor) => { $(seletor).textContent = valor ?? ""; };

  $("#modal-carta-titulo").textContent = carta.titulo;
  $("#detalhe-carta").setAttribute("data-moldura", MOLDURAS[carta.categoria]);
  texto("#detalhe-nome", carta.titulo);
  preencherIcone($("#detalhe-atributo"), carta);
  preencherNivel($("#detalhe-nivel"), carta);
  preencherArte($("#detalhe-arte"), carta, `Ilustração da carta ${carta.titulo}`);

  texto("#detalhe-tipo", monstro
    ? `[${carta.tipo_monstro}${carta.categoria === "Monstro Normal" ? "" : ` / ${carta.subtipo}`}]`
    : `[${carta.subtipo}]`);
  texto("#detalhe-stats", monstro ? `ATK/${carta.atk}  DEF/${carta.def}` : "");
  $("#detalhe-stats").hidden = !monstro;

  // Monstro Normal mostra o texto de história na carta; as demais mostram o efeito
  texto("#detalhe-texto", carta.efeito || carta.historia);
  $("#detalhe-texto").classList.toggle("fst-italic", !carta.efeito);

  texto("#detalhe-codigo", codigoDaCarta(carta));
  texto("#detalhe-categoria", carta.categoria);
  texto("#detalhe-subtipo", monstro ? `${carta.tipo_monstro} · ${ATRIBUTOS[carta.atributo]?.nome ?? carta.atributo}` : carta.subtipo);
  $("#linha-invocacao").hidden = !monstro;
  texto("#detalhe-invocacao", monstro ? `Nível ${carta.nivel} · ${descreverTributos(carta.nivel)}` : "");
  texto("#detalhe-regiao", carta.regiao);
  texto("#detalhe-deck", `${carta.deck} (${carta.copias}×)`);

  $("#bloco-efeito").hidden = !carta.efeito;
  texto("#detalhe-efeito", carta.efeito);
  $("#bloco-historia").hidden = !carta.historia;
  texto("#detalhe-historia", carta.historia);
  texto("#detalhe-descricao-arte", carta.descricao_arte || "Esta carta ainda não tem descrição da ilustração.");
  texto("#detalhe-autor", `Carta cadastrada por ${carta.autor}.`);
};

// Botões do modal de detalhes: Favoritar para todos; Editar e Excluir só para o dono da carta
const atualizarAcoesDetalhes = () => {
  const carta = estado.cartaAberta;
  const dono = Boolean(carta) && ehDono(carta);
  $("#detalhe-editar").hidden = !dono;
  $("#detalhe-excluir").hidden = !dono;

  const favoritar = $("#detalhe-favoritar");
  favoritar.hidden = !carta;
  if (carta) {
    favoritar.dataset.favoritaId = carta.id;
    marcarBotaoFavorita(favoritar, ehFavorita(carta));
  }
};

// Botões "Anterior" e "Próxima" e o texto "3 de 33"
const atualizarNavegacao = (id) => {
  const posicao = estado.listaDoModal.findIndex((carta) => carta.id === id);
  const total = estado.listaDoModal.length;
  $("#detalhe-anterior").disabled = posicao <= 0;
  $("#detalhe-proxima").disabled = posicao === -1 || posicao >= total - 1;
  $("#detalhe-posicao").textContent = posicao === -1 ? "" : `${posicao + 1} de ${total}`;
  estado.posicaoNoModal = posicao;
};

// passo = -1 (anterior) ou +1 (próxima): cada troca faz uma nova requisição
const navegar = (passo) => {
  const vizinha = estado.listaDoModal[estado.posicaoNoModal + passo];
  if (vizinha) abrirDetalhes(vizinha.id, estado.listaDoModal);
};


/* ---------- 8. Formulário de criar e editar ---------- */

// Cada campo do formulário com o id da mensagem de erro dele
const CAMPOS_CARTA = [
  "titulo", "copias", "categoria", "subtipo", "atributo", "nivel", "tipo_monstro",
  "atk", "def", "resumo", "efeito", "historia", "regiao", "deck", "imagem", "descricao_arte",
];

// Ao trocar a categoria: atualiza os subtipos e mostra/esconde os campos de monstro
const atualizarCamposPorCategoria = (subtipoEscolhido = "") => {
  const categoria = selectCategoriaCarta.value;
  const opcoes = SUBTIPOS[categoria].map((subtipo) => {
    const opcao = criarElemento("option", "", subtipo);
    opcao.value = subtipo;
    return opcao;
  });
  selectSubtipo.replaceChildren(...opcoes);
  if (subtipoEscolhido) selectSubtipo.value = subtipoEscolhido;

  const monstro = categoria === "Monstro Normal" || categoria === "Monstro de Efeito";
  $("#campos-monstro").hidden = !monstro;
  $("#rotulo-efeito").textContent = categoria === "Monstro Normal" ? "Efeito (opcional)" : "Efeito *";
};

// Abre o formulário vazio (carta = null) ou preenchido com a carta a editar
const prepararFormulario = (carta = null) => {
  formCarta.reset();
  CAMPOS_CARTA.forEach((nome) => marcarCampo(formCarta.elements[nome], ""));
  mostrarAlerta($("#form-carta-alerta"), "");
  formCarta.elements.id.value = carta ? carta.id : "";
  $("#modal-form-titulo").textContent = carta ? `Editar: ${carta.titulo}` : "Nova carta";

  if (carta) {
    CAMPOS_CARTA.forEach((nome) => {
      formCarta.elements[nome].value = carta[nome] ?? "";
    });
  }
  atualizarCamposPorCategoria(carta ? carta.subtipo : "");
};

const lerFormulario = () => {
  const dados = {};
  CAMPOS_CARTA.forEach((nome) => {
    dados[nome] = formCarta.elements[nome].value.trim();
  });
  ["copias", "nivel", "atk", "def"].forEach((nome) => {
    dados[nome] = dados[nome] === "" ? null : Number(dados[nome]);
  });
  return dados;
};

const inteiroEntre = (valor, minimo, maximo) => Number.isInteger(valor) && valor >= minimo && valor <= maximo;

// Validação antes do envio (a API valida de novo: o frontend nunca é confiável)
const validarCarta = (dados) => {
  const erros = {};
  const monstro = dados.categoria === "Monstro Normal" || dados.categoria === "Monstro de Efeito";

  if (dados.titulo.length < 3) erros.titulo = "O nome deve ter pelo menos 3 caracteres.";
  if (!inteiroEntre(dados.copias, 1, 3)) erros.copias = "Escolha de 1 a 3 cópias.";
  if (monstro) {
    if (!dados.atributo) erros.atributo = "Escolha o atributo do monstro.";
    if (!inteiroEntre(dados.nivel, 1, 12)) erros.nivel = "O Nível deve ser um número de 1 a 12.";
    if (dados.tipo_monstro.length < 2) erros.tipo_monstro = "Informe o tipo do monstro.";
    if (!inteiroEntre(dados.atk, 0, 5000)) erros.atk = "O ATK deve ser de 0 a 5000.";
    if (!inteiroEntre(dados.def, 0, 5000)) erros.def = "A DEF deve ser de 0 a 5000.";
  }
  if (dados.resumo.length < 10) erros.resumo = "Escreva um resumo com pelo menos 10 caracteres.";
  if (dados.categoria !== "Monstro Normal" && !dados.efeito) erros.efeito = "Descreva o efeito da carta.";
  if (dados.imagem && !/^(https?:\/\/|img\/)/.test(dados.imagem)) {
    erros.imagem = "Use um endereço que comece com http(s):// ou img/.";
  }
  return erros;
};

const salvarCarta = async (evento) => {
  evento.preventDefault();
  const dados = lerFormulario();
  const erros = validarCarta(dados);

  CAMPOS_CARTA.forEach((nome) => marcarCampo(formCarta.elements[nome], erros[nome] || ""));
  const primeiroErro = CAMPOS_CARTA.find((nome) => erros[nome]);
  if (primeiroErro) {
    mostrarAlerta($("#form-carta-alerta"), "Corrija os campos destacados antes de salvar.");
    formCarta.elements[primeiroErro].focus();
    return;
  }

  const id = formCarta.elements.id.value;
  const botao = $("#botao-salvar-carta");
  botao.disabled = true;
  mostrarAlerta($("#form-carta-alerta"), "");
  try {
    const salva = id ? await api.atualizar(id, dados) : await api.criar(dados);
    modalFormulario.hide();
    avisar(id ? `Carta "${salva.titulo}" atualizada!` : `Carta "${salva.titulo}" criada!`);
    await recarregarCartas();
  } catch (erro) {
    if (erro.status === 401) {
      modalFormulario.hide();
      tratarErro(erro);
    } else {
      mostrarAlerta($("#form-carta-alerta"), erro.message);
    }
  } finally {
    botao.disabled = false;
  }
};


/* ---------- 9. Exclusão ---------- */

const prepararExclusao = (carta) => {
  estado.cartaParaExcluir = carta;
  $("#texto-confirmar").textContent = `Excluir a carta "${carta.titulo}"? Esta ação não pode ser desfeita.`;
};

const confirmarExclusao = async () => {
  const carta = estado.cartaParaExcluir;
  if (!carta) return;
  const botao = $("#botao-confirmar-exclusao");
  botao.disabled = true;
  try {
    await api.remover(carta.id);
    modalConfirmar.hide();
    avisar(`Carta "${carta.titulo}" excluída.`);
    await recarregarCartas();
  } catch (erro) {
    modalConfirmar.hide();
    tratarErro(erro);
  } finally {
    botao.disabled = false;
    estado.cartaParaExcluir = null;
  }
};


/* ---------- 10. Favoritas ---------- */

const ehFavorita = (carta) => estado.idsFavoritas.has(carta.id);

// Coração cheio (favorita) ou vazio; aria-pressed avisa o leitor de tela se está marcado
const marcarBotaoFavorita = (botao, favorita) => {
  botao.setAttribute("aria-pressed", String(favorita));
  botao.title = favorita ? "Remover das favoritas" : "Adicionar às favoritas";
  botao.querySelector(".coracao").textContent = favorita ? "♥" : "♡";
  const rotulo = botao.querySelector(".rotulo-favorita"); // só o botão do modal tem texto
  if (rotulo) rotulo.textContent = favorita ? "Favorita" : "Favoritar";
};

// Botão ♡ de cada carta (data-favorita-id permite atualizar todos os corações de uma vez)
const criarBotaoFavorita = (carta) => {
  const botao = criarElemento("button", "btn btn-sm btn-favorito");
  botao.type = "button";
  botao.dataset.favoritaId = carta.id;
  botao.setAttribute("aria-label", `Favoritar ${carta.titulo}`);
  const coracao = criarElemento("span", "coracao");
  coracao.setAttribute("aria-hidden", "true");
  botao.appendChild(coracao);
  marcarBotaoFavorita(botao, ehFavorita(carta));
  botao.addEventListener("click", () => alternarFavorita(carta, botao));
  return botao;
};

// Atualiza todos os corações da página (catálogo, favoritas e modal) sem redesenhar as cartas
const atualizarBotoesFavorita = () => {
  document.querySelectorAll("[data-favorita-id]").forEach((botao) => {
    marcarBotaoFavorita(botao, estado.idsFavoritas.has(Number(botao.dataset.favoritaId)));
  });
};

// Busca as favoritas do usuário logado (GET /api/favoritos)
const carregarFavoritas = async () => {
  if (!estado.usuario) {
    desenharFavoritas();
    atualizarBotoesFavorita();
    return;
  }
  const tokenDoPedido = estado.token;
  mostrarCarregando(statusFavoritas, "Carregando as suas favoritas…");
  try {
    const favoritas = await api.favoritas();
    if (estado.token !== tokenDoPedido) return; // o usuário saiu ou trocou de conta enquanto esperava
    estado.favoritas = favoritas;
    estado.idsFavoritas = new Set(favoritas.map((carta) => carta.id));
    desenharFavoritas();
    atualizarBotoesFavorita();
  } catch (erro) {
    if (estado.token !== tokenDoPedido) return;
    if (erro.status === 401) {
      tratarErro(erro);
      return;
    }
    listaFavoritas.replaceChildren();
    mostrarErro(statusFavoritas, "Não foi possível carregar as suas favoritas.", erro.message, carregarFavoritas);
  }
};

// Desenha a seção "Minhas cartas favoritas"
const desenharFavoritas = () => {
  const total = estado.favoritas.length;
  listaFavoritas.replaceChildren(...estado.favoritas.map((carta) => criarCarta(carta, estado.favoritas)));
  contagemFavoritas.textContent = total > 0
    ? `${total} ${total === 1 ? "carta favorita" : "cartas favoritas"}.`
    : "";

  if (estado.usuario && total === 0) {
    const bloco = criarElemento("div", "estado estado--vazio");
    bloco.setAttribute("role", "status");
    const link = criarElemento("a", "btn btn-outline-secondary", "Ir para o catálogo");
    link.href = "#catalogo";
    bloco.append(criarElemento("p", "", "Você ainda não favoritou nenhuma carta. Toque no ♡ de uma carta para guardá-la aqui."), link);
    statusFavoritas.replaceChildren(bloco);
  } else {
    statusFavoritas.replaceChildren();
  }
};

// Favoritar (POST) ou desfavoritar (DELETE). Visitante é levado ao login.
const alternarFavorita = async (carta, botao) => {
  if (!estado.usuario) {
    bootstrap.Modal.getInstance($("#modal-carta"))?.hide(); // se veio do modal de detalhes, fecha antes
    abrirLogin("Entre na sua conta para favoritar cartas.");
    return;
  }
  const eraFavorita = ehFavorita(carta);
  botao.disabled = true;
  try {
    if (eraFavorita) {
      await api.desfavoritar(carta.id);
    } else {
      await api.favoritar(carta.id);
    }
    avisar(eraFavorita
      ? `"${carta.titulo}" saiu das suas favoritas.`
      : `"${carta.titulo}" foi para as suas favoritas!`);
    await carregarFavoritas();
  } catch (erro) {
    if (erro.status === 401) bootstrap.Modal.getInstance($("#modal-carta"))?.hide();
    tratarErro(erro);
  } finally {
    botao.disabled = false;
  }
};


/* ---------- 11. Decks e regiões ---------- */

const somarCopias = (cartas) => cartas.reduce((soma, carta) => soma + carta.copias, 0);

// Busca todas as cartas (sem filtros) para montar os decks e as regiões
const carregarTodas = async () => {
  try {
    estado.todas = await api.listar();
    desenharDecks();
    desenharRegioes();
  } catch (erro) {
    document.querySelectorAll("[data-deck]").forEach((painel) => {
      mostrarErro(painel, "Não foi possível carregar os decks.", erro.message, carregarTodas);
    });
  }
};

// Depois de criar, editar ou excluir: atualiza o catálogo, os decks, as regiões e as favoritas ao mesmo tempo
const recarregarCartas = () => Promise.all([carregarCatalogo(true), carregarTodas(), carregarFavoritas()]);

// As versões novas dos decks usam os próprios monstros + as Magias e Armadilhas do deck original
const DECK_ORIGINAL = {
  "Sonhadores Despertos": "Sonhadores de Desvario",
  "Ordem do Arquivo": "Ordem Cinzenta",
};

const cartasDoDeck = (nomeDoDeck) => {
  const proprias = estado.todas.filter((carta) => carta.deck === nomeDoDeck);
  const original = DECK_ORIGINAL[nomeDoDeck];
  if (!original) return proprias;
  const emprestadas = estado.todas.filter((carta) => carta.deck === original && !ehMonstro(carta));
  return [...proprias, ...emprestadas];
};

const desenharDecks = () => {
  document.querySelectorAll("[data-deck]").forEach((painel) => {
    const nomeDoDeck = painel.getAttribute("data-deck");
    const cartas = cartasDoDeck(nomeDoDeck);
    const monstros = cartas.filter(ehMonstro);
    const magias = cartas.filter((carta) => carta.categoria === "Magia");
    const armadilhas = cartas.filter((carta) => carta.categoria === "Armadilha");

    const resumo = criarElemento("p", "resumo-deck",
      `Total: ${somarCopias(cartas)} cartas (${somarCopias(monstros)} monstros · `
      + `${somarCopias(magias)} magias · ${somarCopias(armadilhas)} armadilhas) · `
      + `${cartas.length} cartas diferentes`);

    const mesa = criarElemento("ul", "row row-cols-3 row-cols-sm-4 row-cols-md-6 g-3 list-unstyled mesa-deck");
    mesa.setAttribute("aria-label", `Cartas do deck ${nomeDoDeck}`);
    mesa.append(...cartas.map(criarMiniCarta));
    painel.replaceChildren(resumo, mesa);
  });
};

const criarMiniCarta = (carta) => {
  const item = criarElemento("li", "col");
  const botao = criarBotaoModal("", "mini-carta", "#modal-carta", () => abrirDetalhes(carta.id));
  botao.setAttribute("data-moldura", MOLDURAS[carta.categoria]);
  botao.setAttribute("data-copias", Math.min(carta.copias, 3));

  const arte = criarArte("mini-carta__arte", carta, ""); // decorativa: o nome da carta já está escrito no botão

  const copias = criarElemento("span", "badge rounded-pill mini-carta__copias", `${carta.copias}×`);
  copias.appendChild(criarElemento("span", "visually-hidden", carta.copias === 1 ? " cópia no deck" : " cópias no deck"));

  botao.append(criarElemento("span", "mini-carta__nome", carta.titulo), arte, copias);
  item.appendChild(botao);
  return item;
};

// Em cada região, mostra as cartas cujo campo "regiao" é igual ao nome dela
const desenharRegioes = () => {
  document.querySelectorAll("[data-regiao]").forEach((area) => {
    const nomeDaRegiao = area.getAttribute("data-regiao");
    const cartasDaRegiao = estado.todas.filter((carta) => carta.regiao === nomeDaRegiao);

    const lista = criarElemento("ul", "lista-cartas-regiao");
    lista.append(...cartasDaRegiao.map(criarCartaDaRegiao));
    area.replaceChildren(
      criarElemento("h5", "h6 titulo-ficha", `Cartas referentes a esta região (${cartasDaRegiao.length})`),
      lista,
    );
    area.hidden = cartasDaRegiao.length === 0;
  });
};

const criarCartaDaRegiao = (carta) => {
  const item = criarElemento("li");
  const botao = criarBotaoModal("", "carta-regiao", "#modal-carta", () => abrirDetalhes(carta.id));
  botao.setAttribute("data-moldura", MOLDURAS[carta.categoria]);

  const arte = criarArte("carta-regiao__arte", carta, ""); // decorativa: o nome da carta está escrito ao lado

  botao.append(arte, criarElemento("span", "carta-regiao__nome", carta.titulo));
  item.appendChild(botao);
  return item;
};


/* ---------- 12. Eventos e início ---------- */

// Busca a cada tecla (com uma pequena espera) e filtros a cada mudança
campoBusca.addEventListener("input", buscarAoDigitar);
[selectCampo, selectOrdem, selectCategoria, selectAtributo, selectDeck].forEach((select) => {
  select.addEventListener("change", () => carregarCatalogo());
});
$("#botao-limpar").addEventListener("click", limparFiltros);
$("#form-filtros").addEventListener("submit", (evento) => {
  evento.preventDefault(); // Enter no campo de busca não recarrega a página
  carregarCatalogo();
});

// Sessão
$("#form-login").addEventListener("submit", entrar);
$("#form-registro").addEventListener("submit", criarConta);
$("#botao-sair").addEventListener("click", sair);
$("#modal-login").addEventListener("hidden.bs.modal", () => mostrarAlerta($("#login-alerta"), ""));

// Criar, editar e excluir
$("#botao-nova-carta").addEventListener("click", () => prepararFormulario());
selectCategoriaCarta.addEventListener("change", () => atualizarCamposPorCategoria());
formCarta.addEventListener("submit", salvarCarta);
$("#detalhe-editar").addEventListener("click", () => prepararFormulario(estado.cartaAberta));
$("#detalhe-excluir").addEventListener("click", () => prepararExclusao(estado.cartaAberta));
$("#botao-confirmar-exclusao").addEventListener("click", confirmarExclusao);
$("#detalhe-favoritar").addEventListener("click", (evento) => alternarFavorita(estado.cartaAberta, evento.currentTarget));

// Detalhes
$("#detalhe-anterior").addEventListener("click", () => navegar(-1));
$("#detalhe-proxima").addEventListener("click", () => navegar(1));
$("#modal-carta").addEventListener("hidden.bs.modal", () => { estado.cartaAberta = null; });
document.querySelectorAll(".leque__carta").forEach((botao) => {
  botao.addEventListener("click", () => abrirDetalhes(Number(botao.getAttribute("data-carta-id"))));
});

// Menu do celular: fecha ao escolher um link ou ao apertar Esc
const menu = $("#menu-principal");
const botaoMenu = $(".navbar-toggler");
const fecharMenu = () => {
  menu.classList.remove("show");
  botaoMenu.classList.add("collapsed");
  botaoMenu.setAttribute("aria-expanded", "false");
};
document.querySelectorAll("#menu-principal .nav-link").forEach((link) => link.addEventListener("click", fecharMenu));
document.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape" && menu.classList.contains("show")) {
    fecharMenu();
    botaoMenu.focus();
  }
});

// Início: recupera a sessão salva (e as favoritas dela) e carrega as cartas da API
const iniciar = async () => {
  atualizarInterfaceSessao();
  await restaurarSessao();
  await Promise.all([carregarCatalogo(), carregarTodas()]);
};

iniciar();
