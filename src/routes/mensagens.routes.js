import express from 'express';
import { MensagensController } from '../controllers/mensagens.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';

const router = express.Router();

// Todas as rotas de mensagens requerem autenticação
router.use(authMiddleware);

// POST /api/mensagens - Criar nova mensagem
router.post('/', MensagensController.create);

// GET /api/mensagens/recebidas - Buscar mensagens recebidas (para suporte)
router.get('/recebidas', MensagensController.getReceived);

// GET /api/mensagens/nao-lidas - Buscar mensagens não lidas (para suporte)
router.get('/nao-lidas', MensagensController.getUnread);

// GET /api/mensagens/enviadas - Buscar mensagens enviadas pelo usuário
router.get('/enviadas', MensagensController.getSent);

// GET /api/mensagens/contador - Contar mensagens não lidas
router.get('/contador', MensagensController.getUnreadCount);

// PUT /api/mensagens/:id/ler - Marcar mensagem como lida
router.put('/:id/ler', MensagensController.markAsRead);

// PUT /api/mensagens/ler-multiplas - Marcar múltiplas mensagens como lidas
router.put('/ler-multiplas', MensagensController.markMultipleAsRead);

// POST /api/mensagens/:id/responder - Responder uma mensagem
router.post('/:id/responder', MensagensController.responder);

// GET /api/mensagens/:id/thread - Buscar thread de mensagens
router.get('/:id/thread', MensagensController.getThread);

export default router;

