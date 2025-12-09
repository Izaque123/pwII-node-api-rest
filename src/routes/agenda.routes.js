import express from 'express';
import { AgendaController } from '../controllers/agenda.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';

const router = express.Router();

// Todas as rotas de agenda requerem autenticação
router.use(authMiddleware);

// GET /api/agenda - Listar todos os eventos
router.get('/', AgendaController.getAll);

// GET /api/agenda/:id - Buscar evento por ID
router.get('/:id', AgendaController.getById);

// POST /api/agenda - Criar novo evento
router.post('/', AgendaController.create);

// PUT /api/agenda/:id - Atualizar evento
router.put('/:id', AgendaController.update);

// DELETE /api/agenda/:id - Deletar evento
router.delete('/:id', AgendaController.delete);

export default router;
