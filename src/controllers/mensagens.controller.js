import { MensagensService } from '../services/mensagens.service.js';
import { SuporteUsuariosService } from '../services/suporteUsuarios.service.js';
import { sendSuccess, sendError } from '../utils/response.js';

export const MensagensController = {
  // POST /api/mensagens - Criar nova mensagem
  create: (req, res) => {
    try {
      const { mensagem } = req.body;
      const user = req.user;

      if (!mensagem || !mensagem.trim()) {
        return sendError(res, 'Mensagem é obrigatória', null, 400);
      }

      // Obter equipeId do usuário logado
      const equipeId = req.equipeId || user?.equipeId;
      if (!equipeId) {
        return sendError(res, 'Usuário não possui equipe associada', null, 400);
      }

      // Buscar suporte atribuído ao usuário
      let suporteId = null;
      if (user.role === 'user' || user.tipo === 'usuario') {
        const suporte = SuporteUsuariosService.getSuporteDoUsuario(user.id);
        if (suporte) {
          suporteId = suporte.id;
        }
      }

      const mensagemData = {
        remetenteId: user.id,
        remetenteTipo: user.tipo || 'usuario',
        remetenteNome: user.nome || 'Usuário',
        destinatarioId: suporteId, // Suporte atribuído ao usuário
        destinatarioTipo: suporteId ? 'suporte' : null,
        mensagem: mensagem.trim(),
        lida: 0,
        equipeId: equipeId
      };

      const novaMensagem = MensagensService.create(mensagemData);
      return sendSuccess(res, novaMensagem, 'Mensagem enviada com sucesso', 201);
    } catch (error) {
      console.error('Erro ao criar mensagem:', error);
      return sendError(res, 'Erro ao enviar mensagem', error.message);
    }
  },

  // GET /api/mensagens/recebidas - Buscar mensagens recebidas (para suporte)
  getReceived: (req, res) => {
    try {
      // Verificar se o usuário é de suporte
      const user = req.user;
      if (user.role !== 'suporte') {
        return sendError(res, 'Acesso negado. Apenas usuários de suporte podem acessar esta rota', null, 403);
      }

      // Não filtrar por equipeId, apenas por destinatarioId (suporte)
      // Isso permite que mensagens de diferentes equipes sejam recebidas se necessário
      const mensagens = MensagensService.findReceivedBySuporte(user.id, null);
      
      return sendSuccess(res, mensagens);
    } catch (error) {
      return sendError(res, 'Erro ao buscar mensagens', error.message);
    }
  },

  // GET /api/mensagens/nao-lidas - Buscar mensagens não lidas (para suporte)
  getUnread: (req, res) => {
    try {
      // Verificar se o usuário é de suporte
      const user = req.user;
      if (user.role !== 'suporte') {
        return sendError(res, 'Acesso negado. Apenas usuários de suporte podem acessar esta rota', null, 403);
      }

      // Não filtrar por equipeId, apenas por destinatarioId (suporte)
      const mensagens = MensagensService.findUnreadBySuporte(user.id, null);
      
      return sendSuccess(res, mensagens);
    } catch (error) {
      return sendError(res, 'Erro ao buscar mensagens não lidas', error.message);
    }
  },

  // GET /api/mensagens/enviadas - Buscar mensagens enviadas pelo usuário
  getSent: (req, res) => {
    try {
      const user = req.user;
      const equipeId = req.equipeId || user?.equipeId;
      const mensagens = MensagensService.findSentByUser(
        user.id,
        user.tipo || 'usuario',
        equipeId
      );
      
      return sendSuccess(res, mensagens);
    } catch (error) {
      return sendError(res, 'Erro ao buscar mensagens enviadas', error.message);
    }
  },

  // GET /api/mensagens/contador - Contar mensagens não lidas
  getUnreadCount: (req, res) => {
    try {
      // Verificar se o usuário é de suporte
      const user = req.user;
      if (user.role !== 'suporte') {
        return sendSuccess(res, { count: 0 });
      }

      // Não filtrar por equipeId, apenas por destinatarioId (suporte)
      const count = MensagensService.countUnread(user.id, null);
      
      return sendSuccess(res, { count });
    } catch (error) {
      return sendError(res, 'Erro ao contar mensagens não lidas', error.message);
    }
  },

  // PUT /api/mensagens/:id/ler - Marcar mensagem como lida
  markAsRead: (req, res) => {
    try {
      // Verificar se o usuário é de suporte
      const user = req.user;
      if (user.role !== 'suporte') {
        return sendError(res, 'Acesso negado. Apenas usuários de suporte podem marcar mensagens como lidas', null, 403);
      }

      const { id } = req.params;
      const mensagem = MensagensService.findById(id);

      if (!mensagem) {
        return sendError(res, 'Mensagem não encontrada', null, 404);
      }

      const atualizada = MensagensService.markAsRead(id);

      if (atualizada) {
        const mensagemAtualizada = MensagensService.findById(id);
        return sendSuccess(res, mensagemAtualizada, 'Mensagem marcada como lida');
      } else {
        return sendError(res, 'Erro ao marcar mensagem como lida');
      }
    } catch (error) {
      return sendError(res, 'Erro ao marcar mensagem como lida', error.message);
    }
  },

  // PUT /api/mensagens/ler-multiplas - Marcar múltiplas mensagens como lidas
  markMultipleAsRead: (req, res) => {
    try {
      // Verificar se o usuário é de suporte
      const user = req.user;
      if (user.role !== 'suporte') {
        return sendError(res, 'Acesso negado. Apenas usuários de suporte podem marcar mensagens como lidas', null, 403);
      }

      const { ids } = req.body;

      if (!ids || !Array.isArray(ids) || ids.length === 0) {
        return sendError(res, 'Lista de IDs é obrigatória', null, 400);
      }

      const count = MensagensService.markMultipleAsRead(ids);
      return sendSuccess(res, { count }, `${count} mensagem(ns) marcada(s) como lida(s)`);
    } catch (error) {
      return sendError(res, 'Erro ao marcar mensagens como lidas', error.message);
    }
  },

  // POST /api/mensagens/:id/responder - Responder uma mensagem
  responder: (req, res) => {
    try {
      // Verificar se o usuário é de suporte
      const user = req.user;
      if (user.role !== 'suporte') {
        return sendError(res, 'Acesso negado. Apenas usuários de suporte podem responder mensagens', null, 403);
      }

      const { id } = req.params;
      const { mensagem } = req.body;

      if (!mensagem || !mensagem.trim()) {
        return sendError(res, 'Mensagem é obrigatória', null, 400);
      }

      // Buscar mensagem original
      const mensagemOriginal = MensagensService.findById(id);
      if (!mensagemOriginal) {
        return sendError(res, 'Mensagem não encontrada', null, 404);
      }

      // Verificar se a mensagem foi destinada a este suporte
      if (mensagemOriginal.destinatarioId !== user.id && mensagemOriginal.destinatarioId !== null) {
        return sendError(res, 'Acesso negado. Você não pode responder esta mensagem', null, 403);
      }

      // Obter equipeId
      const equipeId = req.equipeId || user?.equipeId || mensagemOriginal.equipeId;
      if (!equipeId) {
        return sendError(res, 'Usuário não possui equipe associada', null, 400);
      }

      // Criar resposta
      const respostaData = {
        remetenteId: user.id,
        remetenteTipo: 'suporte',
        remetenteNome: user.nome || 'Suporte',
        destinatarioId: mensagemOriginal.remetenteId,
        destinatarioTipo: mensagemOriginal.remetenteTipo,
        mensagem: mensagem.trim(),
        lida: 0,
        mensagemOriginalId: id,
        equipeId: equipeId
      };

      const resposta = MensagensService.create(respostaData);
      return sendSuccess(res, resposta, 'Resposta enviada com sucesso', 201);
    } catch (error) {
      console.error('Erro ao responder mensagem:', error);
      return sendError(res, 'Erro ao enviar resposta', error.message);
    }
  },

  // GET /api/mensagens/:id/thread - Buscar thread de mensagens
  getThread: (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;

      // Buscar thread
      const thread = MensagensService.findThread(id);
      if (!thread) {
        return sendError(res, 'Mensagem não encontrada', null, 404);
      }

      // Verificar permissão
      if (user.role === 'suporte') {
        // Suporte pode ver threads de mensagens destinadas a ele
        if (thread.original.destinatarioId !== user.id && thread.original.destinatarioId !== null) {
          return sendError(res, 'Acesso negado', null, 403);
        }
      } else {
        // Usuário pode ver threads de mensagens que ele enviou
        if (thread.original.remetenteId !== user.id) {
          return sendError(res, 'Acesso negado', null, 403);
        }
      }

      return sendSuccess(res, thread);
    } catch (error) {
      return sendError(res, 'Erro ao buscar thread', error.message);
    }
  }
};

