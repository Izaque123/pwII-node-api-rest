import express from 'express';
import { ChatController } from '../controllers/chat.controller.js';
// import { authMiddleware } from '../middleware/auth.middleware.js';

const router = express.Router();

// Rota POST  http://localhost:3000/api/chat
router.post('/', ChatController.sendMessage);

export default router;