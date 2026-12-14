// controllers/cartas.js — regras e SQL do recurso "cartas"
import db from '../db/mysql.js';

// Colunas que podem ser usadas na ordenação: lista FECHADA (ORDER BY não aceita "?")
const CAMPOS_ORDENACAO = {
  titulo: 'c.titulo',
  nivel: 'c.nivel',
  atk: 'c.atk',
  id: 'c.id',
};

// Valores aceitos em cada campo (validação no servidor: o frontend nunca é confiável)
const SUBTIPOS = {
  'Monstro Normal': ['Normal'],
  'Monstro de Efeito': ['Efeito', 'Efeito FLIP'],
  Magia: ['Magia Normal', 'Magia Contínua', 'Magia de Equipamento', 'Magia de Campo'],
  Armadilha: ['Armadilha Normal', 'Armadilha Contínua', 'Armadilha de Resposta'],
};
const ATRIBUTOS = ['CHÁ', 'TEMPO', 'TINTA', 'ESPELHO', 'FOLHA', 'CINZA'];
const REGIOES = [
  'Bosque das Horas Tortas', 'Mar de Chá Morno', 'Biblioteca de Portas',
  'Jardim de Xadrez Vivo', 'Cidadela Cinzenta', 'Nosso mundo',
];
// Os dois decks iniciais e as duas versões novas (com os monstros da expansão)
const DECKS = ['Sonhadores de Desvario', 'Ordem Cinzenta', 'Sonhadores Despertos', 'Ordem do Arquivo'];

const texto = (valor) => String(valor ?? '').trim();

// Aceita só números (ou textos com um número inteiro) dentro do intervalo
const inteiroEntre = (valor, minimo, maximo) => {
  const ehNumero = typeof valor === 'number' || (typeof valor === 'string' && /^-?\d+$/.test(valor.trim()));
  return ehNumero && Number.isInteger(Number(valor)) && Number(valor) >= minimo && Number(valor) <= maximo;
};

// O id da rota precisa ser um número inteiro positivo ("1abc" não vale)
export const idValido = (id) => /^[1-9]\d*$/.test(id);

// Parâmetro da query string como texto (se vier repetido, ?deck=a&deck=b, usa o primeiro)
const parametro = (valor) => texto(Array.isArray(valor) ? valor[0] : valor);

// Confere o corpo da requisição. Devolve { erros } ou { carta } com os dados já limpos.
const validarCarta = (corpo = {}) => {
  const erros = [];
  const categoria = texto(corpo.categoria);
  const ehMonstro = categoria === 'Monstro Normal' || categoria === 'Monstro de Efeito';

  const carta = {
    titulo: texto(corpo.titulo),
    categoria,
    subtipo: texto(corpo.subtipo),
    atributo: ehMonstro ? texto(corpo.atributo) : null,
    nivel: ehMonstro ? Number(corpo.nivel) : null,
    tipo_monstro: ehMonstro ? texto(corpo.tipo_monstro) : null,
    atk: ehMonstro ? Number(corpo.atk) : null,
    def: ehMonstro ? Number(corpo.def) : null,
    resumo: texto(corpo.resumo),
    efeito: texto(corpo.efeito) || null,
    historia: texto(corpo.historia) || null,
    regiao: texto(corpo.regiao),
    deck: texto(corpo.deck),
    copias: Number(corpo.copias),
    imagem: texto(corpo.imagem) || null,
    descricao_arte: texto(corpo.descricao_arte) || null,
  };

  if (carta.titulo.length < 3 || carta.titulo.length > 80) erros.push('o título deve ter entre 3 e 80 caracteres');
  if (!SUBTIPOS[categoria]) {
    erros.push('categoria inválida');
  } else if (!SUBTIPOS[categoria].includes(carta.subtipo)) {
    erros.push(`subtipo inválido para ${categoria}`);
  }
  if (ehMonstro) {
    if (!ATRIBUTOS.includes(carta.atributo)) erros.push('atributo inválido');
    if (!inteiroEntre(corpo.nivel, 1, 12)) erros.push('o nível deve ser um número de 1 a 12');
    if (carta.tipo_monstro.length < 2 || carta.tipo_monstro.length > 30) erros.push('informe o tipo do monstro (2 a 30 caracteres)');
    if (!inteiroEntre(corpo.atk, 0, 5000)) erros.push('o ATK deve ser um número de 0 a 5000');
    if (!inteiroEntre(corpo.def, 0, 5000)) erros.push('a DEF deve ser um número de 0 a 5000');
  }
  if (carta.resumo.length < 10 || carta.resumo.length > 255) erros.push('o resumo deve ter entre 10 e 255 caracteres');
  if (categoria !== 'Monstro Normal' && !carta.efeito) erros.push('informe o efeito da carta');
  if (!REGIOES.includes(carta.regiao)) erros.push('região inválida');
  if (!DECKS.includes(carta.deck)) erros.push('deck inválido');
  if (!inteiroEntre(corpo.copias, 1, 3)) erros.push('as cópias devem ser de 1 a 3');
  if (carta.imagem && !/^(https?:\/\/|img\/)/.test(carta.imagem)) erros.push('a imagem deve ser um endereço http(s) ou um caminho img/...');
  if (carta.imagem && carta.imagem.length > 255) erros.push('o endereço da imagem é longo demais');

  return erros.length ? { erros } : { carta };
};

// Busca a carta pelo id e confere se o usuário do token é o dono dela.
// Responde 404/403 e devolve null quando não pode continuar.
const buscarCartaDoUsuario = async (req, res) => {
  const [cartas] = idValido(req.params.id)
    ? await db.query('SELECT id, usuario_id FROM cartas WHERE id = ?', [req.params.id])
    : [[]];
  if (cartas.length === 0) {
    res.status(404).json({ erro: 'Carta não encontrada' });
    return null;
  }
  if (cartas[0].usuario_id !== req.usuario.id) {
    res.status(403).json({ erro: 'Você só pode alterar as cartas que você criou' });
    return null;
  }
  return cartas[0];
};

// Consulta base: a carta + o nome do usuário que a criou (JOIN pela chave estrangeira)
export const SELECT_CARTAS = `
  SELECT c.*, u.nome AS autor
  FROM cartas c
  JOIN usuarios u ON u.id = c.usuario_id`;

// Busca a carta completa (com o nome do autor) para devolver na resposta
const cartaPorId = async (id) => {
  const [cartas] = await db.query(`${SELECT_CARTAS} WHERE c.id = ?`, [id]);
  return cartas[0];
};

// GET /api/cartas?busca=&ordem=asc|desc&campo=&categoria=&atributo=&deck=
export const listar = async (req, res) => {
  try {
    const busca = parametro(req.query.busca);
    const categoria = parametro(req.query.categoria);
    const atributo = parametro(req.query.atributo);
    const deck = parametro(req.query.deck);
    const coluna = CAMPOS_ORDENACAO[parametro(req.query.campo)] ?? CAMPOS_ORDENACAO.id;
    const ordem = parametro(req.query.ordem) === 'desc' ? 'DESC' : 'ASC';

    // Cada filtro acrescenta um trecho FIXO de SQL; os valores vão sempre nos marcadores "?"
    const condicoes = ['(c.titulo LIKE ? OR c.resumo LIKE ?)'];
    const valores = [`%${busca}%`, `%${busca}%`];
    if (categoria) {
      condicoes.push('c.categoria = ?');
      valores.push(categoria);
    }
    if (atributo) {
      condicoes.push('c.atributo = ?');
      valores.push(atributo);
    }
    if (deck) {
      condicoes.push('c.deck = ?');
      valores.push(deck);
    }

    // "coluna IS NULL" primeiro: cartas sem Nível/ATK (Magias e Armadilhas) ficam sempre no fim
    const [cartas] = await db.query(
      `${SELECT_CARTAS}
       WHERE ${condicoes.join(' AND ')}
       ORDER BY ${coluna} IS NULL, ${coluna} ${ordem}, c.id ASC`,
      valores,
    );
    res.status(200).json(cartas);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Não foi possível listar as cartas' });
  }
};

// GET /api/cartas/:id
export const obter = async (req, res) => {
  try {
    const carta = idValido(req.params.id) ? await cartaPorId(req.params.id) : null;
    if (!carta) {
      return res.status(404).json({ erro: 'Carta não encontrada' });
    }
    res.status(200).json(carta);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Não foi possível buscar a carta' });
  }
};

// Colunas gravadas no INSERT e no UPDATE (mesma ordem dos valores)
const COLUNAS = [
  'titulo', 'categoria', 'subtipo', 'atributo', 'nivel', 'tipo_monstro', 'atk', 'def', 'resumo',
  'efeito', 'historia', 'regiao', 'deck', 'copias', 'imagem', 'descricao_arte',
];

// POST /api/cartas  🔒 — o dono vem do TOKEN, nunca do req.body
export const criar = async (req, res) => {
  try {
    const { erros, carta } = validarCarta(req.body);
    if (erros) {
      return res.status(400).json({ erro: `Dados inválidos: ${erros.join('; ')}.`, detalhes: erros });
    }
    const [r] = await db.query(
      `INSERT INTO cartas (${COLUNAS.join(', ')}, usuario_id)
       VALUES (${COLUNAS.map(() => '?').join(', ')}, ?)`,
      [...COLUNAS.map((coluna) => carta[coluna]), req.usuario.id],
    );
    res.status(201).json(await cartaPorId(r.insertId));
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Não foi possível criar a carta' });
  }
};

// PUT /api/cartas/:id  🔒 — só o dono pode atualizar
export const atualizar = async (req, res) => {
  try {
    // Primeiro confere se a carta existe e é do usuário (404/403), depois valida os dados (400)
    if (!(await buscarCartaDoUsuario(req, res))) return;
    const { erros, carta } = validarCarta(req.body);
    if (erros) {
      return res.status(400).json({ erro: `Dados inválidos: ${erros.join('; ')}.`, detalhes: erros });
    }

    await db.query(
      `UPDATE cartas SET ${COLUNAS.map((coluna) => `${coluna} = ?`).join(', ')} WHERE id = ?`,
      [...COLUNAS.map((coluna) => carta[coluna]), req.params.id],
    );
    res.status(200).json(await cartaPorId(req.params.id));
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Não foi possível atualizar a carta' });
  }
};

// DELETE /api/cartas/:id  🔒 — só o dono pode excluir
export const remover = async (req, res) => {
  try {
    if (!(await buscarCartaDoUsuario(req, res))) return;
    await db.query('DELETE FROM cartas WHERE id = ?', [req.params.id]);
    res.status(204).end();
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Não foi possível excluir a carta' });
  }
};
