import express from 'express';
import { ProfessionalsController } from '../controllers/professionals.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';

const router = express.Router();

// Todas as rotas requerem autenticação
router.use(authMiddleware);

// GET /api/professionals - Listar todos os profissionais
router.get('/', ProfessionalsController.getAll);

// GET /api/professionals/:id - Buscar profissional por ID
router.get('/:id', ProfessionalsController.getById);

// POST /api/professionals - Criar novo profissional
router.post('/', ProfessionalsController.create);

// PUT /api/professionals/:id - Atualizar profissional
router.put('/:id', ProfessionalsController.update);

// DELETE /api/professionals/:id - Inativar profissional
router.delete('/:id', ProfessionalsController.delete);

// POST /api/professionals/fix-equipe - Corrigir profissionais sem equipe
router.post('/fix-equipe', ProfessionalsController.fixEquipe);

export default router;
