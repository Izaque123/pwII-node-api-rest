import express from 'express';
import { SuporteUsuariosController } from '../controllers/suporteUsuarios.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';

const router = express.Router();

// Todas as rotas requerem autenticação
router.use(authMiddleware);

// POST /api/suporte-usuarios - Atribuir usuário a um suporte
router.post('/', SuporteUsuariosController.atribuirUsuario);

// DELETE /api/suporte-usuarios/:suporteId/:usuarioId - Remover atribuição
router.delete('/:suporteId/:usuarioId', SuporteUsuariosController.removerAtribuicao);

// GET /api/suporte-usuarios/suporte/:suporteId - Buscar usuários de um suporte
router.get('/suporte/:suporteId', SuporteUsuariosController.getUsuariosPorSuporte);

// GET /api/suporte-usuarios/usuario/:usuarioId - Buscar suportes de um usuário
router.get('/usuario/:usuarioId', SuporteUsuariosController.getSuportesPorUsuario);

// GET /api/suporte-usuarios - Listar todas as atribuições (apenas admin)
router.get('/', SuporteUsuariosController.getAll);

export default router;

