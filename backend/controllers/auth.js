// controllers/auth.js — login, cadastro e dados do usuário logado
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db/mysql.js';

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Assina o token com o segredo do .env e com prazo de validade
const gerarToken = (usuario) =>
  jwt.sign(
    { id: usuario.id, nome: usuario.nome, email: usuario.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '2h' },
  );

const resposta = (usuario) => ({
  token: gerarToken(usuario),
  usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email },
});

// POST /api/auth/login  { email, senha }
export const login = async (req, res) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const senha = String(req.body?.senha ?? '');
    if (!email || !senha) {
      return res.status(400).json({ erro: 'Informe o e-mail e a senha' });
    }

    const [usuarios] = await db.query('SELECT * FROM usuarios WHERE email = ?', [email]);
    const usuario = usuarios[0];
    // Mesma mensagem para e-mail inexistente e senha errada: não revela quais e-mails existem
    if (!usuario || !(await bcrypt.compare(senha, usuario.senha_hash))) {
      return res.status(401).json({ erro: 'E-mail ou senha incorretos' });
    }

    res.status(200).json(resposta(usuario));
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Não foi possível fazer login' });
  }
};

// POST /api/auth/registro  { nome, email, senha }
export const registrar = async (req, res) => {
  try {
    const nome = String(req.body?.nome ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const senha = String(req.body?.senha ?? '');

    if (nome.length < 2 || nome.length > 80) {
      return res.status(400).json({ erro: 'O nome deve ter entre 2 e 80 caracteres' });
    }
    if (!EMAIL_VALIDO.test(email) || email.length > 120) {
      return res.status(400).json({ erro: 'Informe um e-mail válido' });
    }
    if (senha.length < 6) {
      return res.status(400).json({ erro: 'A senha deve ter pelo menos 6 caracteres' });
    }

    const senhaHash = await bcrypt.hash(senha, 10); // a senha nunca é guardada em texto puro
    const [r] = await db.query(
      'INSERT INTO usuarios (nome, email, senha_hash) VALUES (?, ?, ?)',
      [nome, email, senhaHash],
    );
    res.status(201).json(resposta({ id: r.insertId, nome, email }));
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ erro: 'Já existe uma conta com este e-mail' });
    }
    console.error(erro);
    res.status(500).json({ erro: 'Não foi possível criar a conta' });
  }
};

// GET /api/auth/eu  🔒 — devolve quem é o dono do token (usado pelo frontend ao recarregar a página)
export const eu = (req, res) => {
  const { id, nome, email } = req.usuario;
  res.status(200).json({ id, nome, email });
};
