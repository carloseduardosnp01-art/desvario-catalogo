// middlewares/auth.js — opção A (JWT): barra as requisições sem token válido
import jwt from 'jsonwebtoken';

export const exigirLogin = (req, res, next) => {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ erro: 'Token não informado. Faça login para continuar.' });
  }
  try {
    // jwt.verify LANÇA exceção se o token for inválido ou estiver expirado
    req.usuario = jwt.verify(token, process.env.JWT_SECRET); // { id, nome, email, iat, exp }
    next();
  } catch {
    return res.status(401).json({ erro: 'Token inválido ou expirado. Faça login novamente.' });
  }
};
