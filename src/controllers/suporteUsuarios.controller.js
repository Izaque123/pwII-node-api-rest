import { SuporteUsuariosService } from '../services/suporteUsuarios.service.js';
import { sendSuccess, sendError } from '../utils/response.js';

export const SuporteUsuariosController = {
  // POST /api/suporte-usuarios - Atribuir usuário a um suporte
  atribuirUsuario: (req, res) => {
    try {
      // Verificar se o usuário é admin
      const user = req.user;
      if (user.role !== 'admin') {
        return sendError(res, 'Acesso negado. Apenas administradores podem gerenciar atribuições', null, 403);
      }

      const { suporteId, usuarioId } = req.body;

      if (!suporteId || !usuarioId) {
        return sendError(res, 'suporteId e usuarioId são obrigatórios', null, 400);
      }

      const atribuicao = SuporteUsuariosService.atribuirUsuario(suporteId, usuarioId);
      return sendSuccess(res, atribuicao, 'Usuário atribuído ao suporte com sucesso', 201);
    } catch (error) {
      if (error.message === 'Suporte não encontrado' || error.message === 'Usuário não encontrado') {
        return sendError(res, error.message, null, 404);
      }
      if (error.message === 'Usuário já está atribuído a este suporte') {
        return sendError(res, error.message, null, 409);
      }
      return sendError(res, 'Erro ao atribuir usuário ao suporte', error.message);
    }
  },

  // DELETE /api/suporte-usuarios/:suporteId/:usuarioId - Remover atribuição
  removerAtribuicao: (req, res) => {
    try {
      // Verificar se o usuário é admin
      const user = req.user;
      if (user.role !== 'admin') {
        return sendError(res, 'Acesso negado. Apenas administradores podem gerenciar atribuições', null, 403);
      }

      const { suporteId, usuarioId } = req.params;

      const removido = SuporteUsuariosService.removerAtribuicao(parseInt(suporteId), parseInt(usuarioId));

      if (removido) {
        return sendSuccess(res, { suporteId, usuarioId }, 'Atribuição removida com sucesso');
      } else {
        return sendError(res, 'Atribuição não encontrada', null, 404);
      }
    } catch (error) {
      return sendError(res, 'Erro ao remover atribuição', error.message);
    }
  },

  // GET /api/suporte-usuarios/suporte/:suporteId - Buscar usuários de um suporte
  getUsuariosPorSuporte: (req, res) => {
    try {
      // Verificar se o usuário é admin ou o próprio suporte
      const user = req.user;
      const { suporteId } = req.params;

      if (user.role !== 'admin' && parseInt(suporteId) !== user.id) {
        return sendError(res, 'Acesso negado', null, 403);
      }

      const usuarios = SuporteUsuariosService.getUsuariosPorSuporte(parseInt(suporteId));
      return sendSuccess(res, usuarios);
    } catch (error) {
      return sendError(res, 'Erro ao buscar usuários do suporte', error.message);
    }
  },

  // GET /api/suporte-usuarios/usuario/:usuarioId - Buscar suportes de um usuário
  getSuportesPorUsuario: (req, res) => {
    try {
      // Verificar se o usuário é admin ou o próprio usuário
      const user = req.user;
      const { usuarioId } = req.params;

      if (user.role !== 'admin' && parseInt(usuarioId) !== user.id) {
        return sendError(res, 'Acesso negado', null, 403);
      }

      const suportes = SuporteUsuariosService.getSuportesPorUsuario(parseInt(usuarioId));
      return sendSuccess(res, suportes);
    } catch (error) {
      return sendError(res, 'Erro ao buscar suportes do usuário', error.message);
    }
  },

  // GET /api/suporte-usuarios - Listar todas as atribuições (apenas admin)
  getAll: (req, res) => {
    try {
      // Verificar se o usuário é admin
      const user = req.user;
      if (user.role !== 'admin') {
        return sendError(res, 'Acesso negado. Apenas administradores podem ver todas as atribuições', null, 403);
      }

      const atribuicoes = SuporteUsuariosService.getAll();
      return sendSuccess(res, atribuicoes);
    } catch (error) {
      return sendError(res, 'Erro ao buscar atribuições', error.message);
    }
  }
};

