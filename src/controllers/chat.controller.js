import { ChatService } from '../services/chat.service.js';
import { sendError } from '../utils/response.js'; 

export const ChatController = {
    // Processa uma nova mensagem mandanda pelo usuário.
    sendMessage: async (req, res) => {
        try {
            const { message, history } = req.body;
            
            // Validação básica de entrada
            if (!message) {
                return sendError(res, 'Mensagem é obrigatória', null, 400);
            }
            // Chama o serviço de IA com array vazio no histórico
            const result = await ChatService.processMessage(message, history || []);
            
            return res.status(200).json(result);
        } catch (error) {
            console.error('Erro no controller de chat:', error);
            return sendError(res, 'Erro interno no chat', error.message);
        }
    }
};