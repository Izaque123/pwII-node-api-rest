import { AuthService } from '../services/auth.service.js';
import { sendError } from '../utils/response.js';

export const authMiddleware = (req, res, next) => {
  try {
    // Pegar token do header Authorization
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return sendError(res, 'Token não fornecido', null, 401);
    }

    // Formato: "Bearer <token>"
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return sendError(res, 'Formato de token inválido', null, 401);
    }

    const token = parts[1];

    // Verificar token
    const decoded = AuthService.verifyToken(token);

    // Buscar usuário (pode ser usuário ou profissional)
    const tipo = decoded.tipo || 'usuario';
    const user = AuthService.findById(decoded.id, tipo);
    if (!user || user.ativo === 0) {
      return sendError(res, 'Usuário não encontrado ou inativo', null, 401);
    }

    // Adicionar usuário à requisição (incluindo equipeId do token ou do banco)
    req.user = {
      ...user,
      equipeId: decoded.equipeId || user.equipeId,
      tipo: tipo,
      role: decoded.role || user.role || (tipo === 'profissional' ? 'profissional' : 'user'),
      // Se for profissional, incluir nome no req.user
      nome: tipo === 'profissional' ? (decoded.nome || user.nome) : user.nome
    };
    req.userId = user.id;
    req.equipeId = decoded.equipeId || user.equipeId;

    next();
  } catch (error) {
    return sendError(res, 'Token inválido ou expirado', null, 401);
  }
};
