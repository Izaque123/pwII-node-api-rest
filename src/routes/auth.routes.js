import express from 'express';
import { AuthController } from '../controllers/auth.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';

const router = express.Router();

// POST /api/auth/register - Registrar novo usuário
router.post('/register', AuthController.register);

// POST /api/auth/login - Login
router.post('/login', AuthController.login);

// POST /api/auth/verificar-senha - Verificar se profissional precisa definir senha
router.post('/verificar-senha', AuthController.verificarSenha);

// POST /api/auth/definir-senha - Definir senha para profissional
router.post('/definir-senha', AuthController.definirSenha);

// GET /api/auth/me - Obter usuário atual (protegido)
router.get('/me', authMiddleware, AuthController.getMe);

export default router;
