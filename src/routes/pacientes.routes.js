import express from 'express';
import { PacientesController } from '../controllers/pacientes.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';

const router = express.Router();

// Todas as rotas de pacientes requerem autenticação
router.use(authMiddleware);

// GET /api/pacientes - Listar todos os pacientes
router.get('/', PacientesController.getAll);

// GET /api/pacientes/:id - Buscar paciente por ID
router.get('/:id', PacientesController.getById);

// POST /api/pacientes - Criar novo paciente
router.post('/', PacientesController.create);

// PUT /api/pacientes/:id - Atualizar paciente
router.put('/:id', PacientesController.update);

// DELETE /api/pacientes/:id - Deletar paciente
router.delete('/:id', PacientesController.delete);

export default router;
