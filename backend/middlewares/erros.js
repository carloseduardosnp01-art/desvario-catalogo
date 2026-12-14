// middlewares/erros.js — tratamento centralizado do que dá errado

// Rota inexistente: só chega aqui a requisição que não casou com nenhuma rota.
export const rotaNaoEncontrada = (req, res) => {
  res.status(404).json({ erro: `Rota ${req.method} ${req.originalUrl} não existe` });
};

// Middleware de erro (4 parâmetros): log detalhado no servidor, mensagem genérica para o cliente.
export const tratarErros = (err, req, res, next) => {
  // JSON malformado no corpo da requisição (enviado pelo express.json)
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'O corpo da requisição não é um JSON válido' });
  }
  console.error(err);
  res.status(500).json({ erro: 'Erro interno do servidor' });
};
