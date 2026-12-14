// controllers/favoritos.js — cartas favoritas de cada usuário (tabela favoritos)
import db from '../db/mysql.js';
import { idValido, SELECT_CARTAS } from './cartas.js';

// GET /api/favoritos  🔒 — as cartas favoritas do usuário do token (a mais recente primeiro)
export const listarFavoritas = async (req, res) => {
  try {
    const [cartas] = await db.query(
      `${SELECT_CARTAS}
       JOIN favoritos f ON f.carta_id = c.id
       WHERE f.usuario_id = ?
       ORDER BY f.criado_em DESC, c.id DESC`,
      [req.usuario.id],
    );
    res.status(200).json(cartas);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Não foi possível listar as suas favoritas' });
  }
};

// POST /api/favoritos/:cartaId  🔒 — 201 se favoritou agora, 200 se já era favorita
export const favoritar = async (req, res) => {
  try {
    const { cartaId } = req.params;
    const [cartas] = idValido(cartaId)
      ? await db.query('SELECT id FROM cartas WHERE id = ?', [cartaId])
      : [[]];
    if (cartas.length === 0) {
      return res.status(404).json({ erro: 'Carta não encontrada' });
    }

    // INSERT IGNORE: se o par (usuário, carta) já existe, não grava de novo (affectedRows = 0)
    const [r] = await db.query(
      'INSERT IGNORE INTO favoritos (usuario_id, carta_id) VALUES (?, ?)',
      [req.usuario.id, cartaId],
    );
    res.status(r.affectedRows === 1 ? 201 : 200).json({ carta_id: Number(cartaId), favorita: true });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Não foi possível favoritar a carta' });
  }
};

// DELETE /api/favoritos/:cartaId  🔒 — tira a carta das favoritas do usuário do token
export const desfavoritar = async (req, res) => {
  try {
    const { cartaId } = req.params;
    const [r] = idValido(cartaId)
      ? await db.query('DELETE FROM favoritos WHERE usuario_id = ? AND carta_id = ?', [req.usuario.id, cartaId])
      : [{ affectedRows: 0 }];
    if (r.affectedRows === 0) {
      return res.status(404).json({ erro: 'Esta carta não está nas suas favoritas' });
    }
    res.status(204).end();
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Não foi possível remover a carta das favoritas' });
  }
};
