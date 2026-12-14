// routes/cartas.js — mapeia método + caminho → função do controlador
import { Router } from 'express';
import { listar, obter } from '../controllers/cartas.js';

const router = Router();

router.get('/', listar);
router.get('/:id', obter);

export default router;
