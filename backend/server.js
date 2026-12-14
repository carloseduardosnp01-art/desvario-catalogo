// server.js — enxuto: configura os middlewares, monta as rotas e sobe o servidor
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'node:url';
import authRoutes from './routes/auth.js';
import cartasRoutes from './routes/cartas.js';
import favoritosRoutes from './routes/favoritos.js';
import { rotaNaoEncontrada, tratarErros } from './middlewares/erros.js';

// Sem o segredo não dá para assinar os tokens: avisa logo em vez de falhar no primeiro login
if (!process.env.JWT_SECRET) {
  console.error('Defina JWT_SECRET no arquivo backend/.env (veja o .env.example).');
  process.exit(1);
}

const app = express();
const PORTA = process.env.PORT || 3000;
const PASTA_FRONTEND = fileURLToPath(new URL('../frontend', import.meta.url));

// CORS: libera apenas as origens do frontend listadas no .env (ex.: Live Server na porta 5500)
app.use(cors({ origin: (process.env.CORS_ORIGIN || '').split(',').map((origem) => origem.trim()) }));
app.use(express.json());

// Log simples de cada requisição
app.use((req, res, next) => {
  console.log(`${new Date().toLocaleTimeString('pt-BR')} ${req.method} ${req.originalUrl}`);
  next();
});

// O próprio Express também entrega o frontend em http://localhost:3000
app.use(express.static(PASTA_FRONTEND));

// Rotas da API e tratamento de erros (sempre por último)
app.use('/api/auth', authRoutes);
app.use('/api/cartas', cartasRoutes);
app.use('/api/favoritos', favoritosRoutes);
app.use('/api', rotaNaoEncontrada);
app.use(tratarErros);

app.listen(PORTA, () => {
  console.log(`API do Desvario rodando em http://localhost:${PORTA}`);
});
