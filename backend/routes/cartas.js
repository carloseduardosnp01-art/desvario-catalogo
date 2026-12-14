// routes/cartas.js — mapeia método + caminho → função do controlador
import { Router } from 'express';
import { listar, obter, criar, atualizar, remover } from '../controllers/cartas.js';
import { exigirLogin } from '../middlewares/auth.js';

const router = Router();

// Leitura pública: qualquer visitante pode ver o catálogo
router.get('/', listar);
router.get('/:id', obter);

// Escrita protegida: exige token válido (401 sem token ou com token inválido)
router.post('/', exigirLogin, criar);
router.put('/:id', exigirLogin, atualizar);
router.delete('/:id', exigirLogin, remover);

export default router;
