// controllers/cartas.js — regras e SQL do recurso "cartas"
import db from '../db/mysql.js';

// Colunas que podem ser usadas na ordenação: lista FECHADA (ORDER BY não aceita "?")
const CAMPOS_ORDENACAO = {
  titulo: 'c.titulo',
  nivel: 'c.nivel',
  atk: 'c.atk',
  id: 'c.id',
};

// Consulta base: a carta + o nome do usuário que a criou (JOIN pela chave estrangeira)
const SELECT_CARTAS = `
  SELECT c.*, u.nome AS autor
  FROM cartas c
  JOIN usuarios u ON u.id = c.usuario_id`;

// GET /api/cartas?busca=&ordem=asc|desc&campo=&categoria=&atributo=&deck=
export const listar = async (req, res) => {
  try {
    const { busca = '', categoria, atributo, deck } = req.query;
    const coluna = CAMPOS_ORDENACAO[req.query.campo] ?? CAMPOS_ORDENACAO.id;
    const ordem = req.query.ordem === 'desc' ? 'DESC' : 'ASC';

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
    const [cartas] = await db.query(`${SELECT_CARTAS} WHERE c.id = ?`, [req.params.id]);
    if (cartas.length === 0) {
      return res.status(404).json({ erro: 'Carta não encontrada' });
    }
    res.status(200).json(cartas[0]);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Não foi possível buscar a carta' });
  }
};
