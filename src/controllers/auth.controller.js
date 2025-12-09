import { AuthService } from '../services/auth.service.js';
import { sendSuccess, sendError, sendValidationError } from '../utils/response.js';

export const AuthController = {
  // POST /api/auth/register - Registrar novo usuário
  register: async (req, res) => {
    try {
      const { nome, email, senha, role } = req.body;

      // Validações
      const errors = [];

      if (!nome || !nome.trim()) {
        errors.push('Nome é obrigatório');
      }

      if (!email || !email.trim()) {
        errors.push('Email é obrigatório');
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.push('Email inválido');
      }

      if (!senha || senha.length < 6) {
        errors.push('Senha deve ter no mínimo 6 caracteres');
      }

      if (errors.length > 0) {
        return sendValidationError(res, errors);
      }

      const result = await AuthService.register({ nome, email, senha, role });

      return sendSuccess(res, result, 'Usuário criado com sucesso', 201);
    } catch (error) {
      if (error.message === 'Email já cadastrado') {
        return sendError(res, error.message, null, 409);
      }
      return sendError(res, 'Erro ao criar usuário', error.message);
    }
  },

  // POST /api/auth/login - Login
  login: async (req, res) => {
    try {
      const { email, senha } = req.body;

      // Validações
      const errors = [];

      if (!email || !email.trim()) {
        errors.push('Email é obrigatório');
      }

      if (!senha) {
        errors.push('Senha é obrigatória');
      }

      if (errors.length > 0) {
        return sendValidationError(res, errors);
      }

      const result = await AuthService.login(email, senha);

      return sendSuccess(res, result, 'Login realizado com sucesso');
    } catch (error) {
      // Se o profissional não tem senha, retornar código especial
      if (error.code === 'SENHA_NAO_DEFINIDA') {
        return sendError(res, error.message, { email: error.email, precisaDefinirSenha: true }, 403);
      }
      if (error.message === 'Email ou senha inválidos' || error.message === 'Usuário inativo') {
        return sendError(res, error.message, null, 401);
      }
      return sendError(res, 'Erro ao fazer login', error.message);
    }
  },

  // POST /api/auth/verificar-senha - Verificar se profissional precisa definir senha
  verificarSenha: async (req, res) => {
    try {
      const { email } = req.body;

      if (!email || !email.trim()) {
        return sendError(res, 'Email é obrigatório', null, 400);
      }

      const result = await AuthService.verificarSenhaProfissional(email);

      return sendSuccess(res, result);
    } catch (error) {
      return sendError(res, error.message, null, 404);
    }
  },

  // POST /api/auth/definir-senha - Definir senha para profissional
  definirSenha: async (req, res) => {
    try {
      const { email, senha } = req.body;

      const errors = [];

      if (!email || !email.trim()) {
        errors.push('Email é obrigatório');
      }

      if (!senha || senha.length < 6) {
        errors.push('Senha deve ter no mínimo 6 caracteres');
      }

      if (errors.length > 0) {
        return sendValidationError(res, errors);
      }

      const profissional = await AuthService.definirSenhaProfissional(email, senha);

      // Após definir senha, fazer login automático
      const loginResult = await AuthService.login(email, senha);

      return sendSuccess(res, loginResult, 'Senha definida com sucesso. Login realizado.');
    } catch (error) {
      if (error.message === 'Profissional não encontrado' || error.message === 'Profissional inativo') {
        return sendError(res, error.message, null, 404);
      }
      return sendError(res, 'Erro ao definir senha', error.message);
    }
  },

  // GET /api/auth/me - Obter usuário atual
  getMe: async (req, res) => {
    try {
      const userId = req.user.id;
      const tipo = req.user.tipo || 'usuario';
      const user = AuthService.findById(userId, tipo);

      if (!user) {
        return sendError(res, 'Usuário não encontrado', null, 404);
      }

      return sendSuccess(res, user);
    } catch (error) {
      return sendError(res, 'Erro ao buscar usuário', error.message);
    }
  }
};
