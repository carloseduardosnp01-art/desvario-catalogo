// routes/auth.js — rotas de autenticação
import { Router } from 'express';
import { login, registrar, eu } from '../controllers/auth.js';
import { exigirLogin } from '../middlewares/auth.js';

const router = Router();

router.post('/login', login);
router.post('/registro', registrar);
router.get('/eu', exigirLogin, eu);

export default router;
