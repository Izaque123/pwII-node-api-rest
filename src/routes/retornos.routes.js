import express from 'express';
import { RetornosController } from '../controllers/retornos.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';

const router = express.Router();

// Todas as rotas requerem autenticação
router.use(authMiddleware);

// GET /api/retornos - Listar todos os retornos
router.get('/', RetornosController.getAll);

// POST /api/retornos/fix-datas - Recalcular todas as datas de retorno
router.post('/fix-datas', RetornosController.fixDatas);

// GET /api/retornos/:id - Buscar retorno por ID
router.get('/:id', RetornosController.getById);

// DELETE /api/retornos/:id - Remover retorno
router.delete('/:id', RetornosController.delete);

export default router;
