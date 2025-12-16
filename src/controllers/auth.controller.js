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
  },

  // POST /api/auth/register-suporte - Registrar novo usuário de suporte (protegido)
  registerSuporte: async (req, res) => {
    try {
      // Verificar se o usuário tem permissão (admin ou suporte)
      const user = req.user;
      if (user.role !== 'suporte' && user.role !== 'admin') {
        return sendError(res, 'Acesso negado. Apenas administradores ou usuários de suporte podem cadastrar suportes', null, 403);
      }

      const { nome, email, senha, usuariosIds } = req.body;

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

      // Registrar com role 'suporte'
      const result = await AuthService.register({ nome, email, senha, role: 'suporte' });

      // Se houver usuários para atribuir, fazer as atribuições
      if (usuariosIds && Array.isArray(usuariosIds) && usuariosIds.length > 0) {
        const { SuporteUsuariosService } = await import('../services/suporteUsuarios.service.js');
        for (const usuarioId of usuariosIds) {
          try {
            await SuporteUsuariosService.atribuirUsuario(result.user.id, usuarioId);
          } catch (error) {
            // Log do erro mas não interrompe o cadastro
            console.error(`Erro ao atribuir usuário ${usuarioId} ao suporte:`, error.message);
          }
        }
      }

      return sendSuccess(res, result, 'Usuário de suporte criado com sucesso', 201);
    } catch (error) {
      if (error.message === 'Email já cadastrado') {
        return sendError(res, error.message, null, 409);
      }
      return sendError(res, 'Erro ao criar usuário de suporte', error.message);
    }
  },

  // GET /api/auth/usuarios - Listar todos os usuários (apenas admin)
  getAllUsers: async (req, res) => {
    try {
      // Verificar se o usuário é admin
      const user = req.user;
      if (user.role !== 'admin') {
        return sendError(res, 'Acesso negado. Apenas administradores podem acessar esta rota', null, 403);
      }

      const filters = {
        role: req.query.role,
        ativo: req.query.ativo !== undefined ? req.query.ativo === 'true' : undefined,
        busca: req.query.busca
      };

      const usuarios = AuthService.findAllUsers(filters);
      
      return sendSuccess(res, usuarios);
    } catch (error) {
      return sendError(res, 'Erro ao buscar usuários', error.message);
    }
  },

  // PUT /api/auth/usuarios/:id - Atualizar usuário (apenas admin)
  updateUser: async (req, res) => {
    try {
      // Verificar se o usuário é admin
      const user = req.user;
      if (user.role !== 'admin') {
        return sendError(res, 'Acesso negado. Apenas administradores podem atualizar usuários', null, 403);
      }

      const { id } = req.params;
      const { nome, email, role, ativo, senha } = req.body;

      // Validações
      const errors = [];

      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.push('Email inválido');
      }

      if (senha && senha.length < 6) {
        errors.push('Senha deve ter no mínimo 6 caracteres');
      }

      if (role && !['admin', 'suporte', 'user'].includes(role)) {
        errors.push('Role inválido');
      }

      if (errors.length > 0) {
        return sendValidationError(res, errors);
      }

      const userData = {};
      if (nome !== undefined) userData.nome = nome;
      if (email !== undefined) userData.email = email;
      if (role !== undefined) userData.role = role;
      if (ativo !== undefined) userData.ativo = ativo;
      if (senha) userData.senha = senha;

      const usuarioAtualizado = await AuthService.updateUser(id, userData);
      
      return sendSuccess(res, usuarioAtualizado, 'Usuário atualizado com sucesso');
    } catch (error) {
      if (error.message === 'Usuário não encontrado') {
        return sendError(res, error.message, null, 404);
      }
      if (error.message === 'E-mail já cadastrado') {
        return sendError(res, error.message, null, 409);
      }
      return sendError(res, 'Erro ao atualizar usuário', error.message);
    }
  },

  // DELETE /api/auth/usuarios/:id - Deletar/Inativar usuário (apenas admin)
  deleteUser: async (req, res) => {
    try {
      // Verificar se o usuário é admin
      const user = req.user;
      if (user.role !== 'admin') {
        return sendError(res, 'Acesso negado. Apenas administradores podem deletar usuários', null, 403);
      }

      const { id } = req.params;

      // Não permitir que o admin delete a si mesmo
      if (parseInt(id) === user.id) {
        return sendError(res, 'Você não pode deletar seu próprio usuário', null, 400);
      }

      const deletado = AuthService.deleteUser(id);

      if (deletado) {
        return sendSuccess(res, { id }, 'Usuário inativado com sucesso');
      } else {
        return sendError(res, 'Erro ao deletar usuário');
      }
    } catch (error) {
      if (error.message === 'Usuário não encontrado') {
        return sendError(res, error.message, null, 404);
      }
      return sendError(res, 'Erro ao deletar usuário', error.message);
    }
  }
};
