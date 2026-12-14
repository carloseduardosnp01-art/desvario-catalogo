// routes/favoritos.js — favoritas do usuário logado (todas as rotas exigem token)
import { Router } from 'express';
import { listarFavoritas, favoritar, desfavoritar } from '../controllers/favoritos.js';
import { exigirLogin } from '../middlewares/auth.js';

const router = Router();

// As favoritas são de cada usuário: sem token não há de quem buscar (401)
router.use(exigirLogin);

router.get('/', listarFavoritas);
router.post('/:cartaId', favoritar);
router.delete('/:cartaId', desfavoritar);

export default router;
