import { ProfessionalsService } from '../services/professionals.service.js';
import { ProfessionalsValidator } from '../validators/professionals.validator.js';
import { sendSuccess, sendError, sendValidationError } from '../utils/response.js';
import db from '../config/database.js';

export const ProfessionalsController = {
  // GET /api/professionals - Listar todos os profissionais
  getAll: (req, res) => {
    try {
      const filters = {
        busca: req.query.busca,
        tipo: req.query.tipo,
        ativo: req.query.ativo !== undefined ? req.query.ativo === 'true' : undefined
      };

      // Filtrar por equipe do usuário logado
      const equipeId = req.equipeId || req.user?.equipeId;
      const profissionais = ProfessionalsService.findAll(filters, equipeId);
      return sendSuccess(res, profissionais);
    } catch (error) {
      return sendError(res, 'Erro ao buscar profissionais', error.message);
    }
  },

  // GET /api/professionals/:id - Buscar profissional por ID
  getById: (req, res) => {
    try {
      const { id } = req.params;
      const profissional = ProfessionalsService.findById(id);

      if (!profissional) {
        return sendError(res, 'Profissional não encontrado', null, 404);
      }

      return sendSuccess(res, profissional);
    } catch (error) {
      return sendError(res, 'Erro ao buscar profissional', error.message);
    }
  },

  // POST /api/professionals - Criar novo profissional
  create: async (req, res) => {
    try {
      const validation = ProfessionalsValidator.validateCreate(req.body);
      
      if (!validation.isValid) {
        return sendValidationError(res, validation.errors);
      }

      // Verificar se email já existe (em usuários ou profissionais)
      const profissionalExistente = ProfessionalsService.findByEmail(req.body.email);
      if (profissionalExistente) {
        return sendError(res, 'Já existe um profissional cadastrado com este email', null, 409);
      }

      // Verificar se email já existe em usuários
      const usuarioExistente = db.prepare('SELECT * FROM usuarios WHERE email = ?').get(req.body.email);
      if (usuarioExistente) {
        return sendError(res, 'Já existe um usuário cadastrado com este email', null, 409);
      }

      // Obter equipeId do usuário logado
      const equipeId = req.equipeId || req.user?.equipeId;
      if (!equipeId) {
        return sendError(res, 'Usuário não possui equipe associada', null, 400);
      }

      // Função auxiliar para normalizar valores vazios
      const normalizeValue = (value) => {
        if (value === undefined || value === null || value === '') return null;
        return value;
      };

      const profissionalData = {
        nome: req.body.nome.trim(),
        email: req.body.email.trim().toLowerCase(),
        senha: req.body.senha || null, // Senha opcional
        tipo: req.body.tipo || 'dentista',
        especialidade: normalizeValue(req.body.especialidade),
        cro: normalizeValue(req.body.cro),
        cpf: normalizeValue(req.body.cpf),
        telefone: normalizeValue(req.body.telefone),
        color: normalizeValue(req.body.color),
        permissoes: req.body.permissoes || {
          geral: {
            acessarAniversariantesRetornos: true,
            baixarListagemPacientes: true,
            acessarListagemPacientes: true,
          },
          prontuario: {},
          agenda: {},
          financeiro: {},
          configuracoes: {},
          exclusoes: {},
        },
        equipeId: equipeId,
        ativo: req.body.ativo !== undefined ? req.body.ativo : true
      };

      const novoProfissional = await ProfessionalsService.create(profissionalData);
      return sendSuccess(res, novoProfissional, 'Profissional criado com sucesso', 201);
    } catch (error) {
      console.error('Erro ao criar profissional:', error);
      console.error('Stack:', error.stack);
      return sendError(res, 'Erro ao criar profissional', error.message);
    }
  },

  // PUT /api/professionals/:id - Atualizar profissional
  update: async (req, res) => {
    try {
      const { id } = req.params;
      const profissionalExistente = ProfessionalsService.findById(id);

      if (!profissionalExistente) {
        return sendError(res, 'Profissional não encontrado', null, 404);
      }

      const validation = ProfessionalsValidator.validateUpdate(req.body);
      
      if (!validation.isValid) {
        return sendValidationError(res, validation.errors);
      }

      // Verificar se email está sendo alterado e se já existe
      if (req.body.email && req.body.email !== profissionalExistente.email) {
        const profissionalComEmail = ProfessionalsService.findByEmail(req.body.email);
        if (profissionalComEmail && profissionalComEmail.id !== parseInt(id)) {
          return sendError(res, 'Já existe outro profissional cadastrado com este email', null, 409);
        }
        
        // Verificar se email já existe em usuários
        const usuarioExistente = db.prepare('SELECT * FROM usuarios WHERE email = ?').get(req.body.email);
        if (usuarioExistente) {
          return sendError(res, 'Já existe um usuário cadastrado com este email', null, 409);
        }
      }
      
      // Se estiver atualizando senha, fazer hash
      if (req.body.senha) {
        const bcrypt = (await import('bcryptjs')).default;
        req.body.senha = await bcrypt.hash(req.body.senha, 10);
      }

      // Função auxiliar para normalizar valores vazios
      const normalizeValue = (value) => {
        if (value === undefined || value === null || value === '') return null;
        return value;
      };

      const profissionalData = {
        ...(req.body.nome !== undefined && { nome: req.body.nome.trim() }),
        ...(req.body.email !== undefined && { email: req.body.email.trim().toLowerCase() }),
        ...(req.body.tipo !== undefined && { tipo: req.body.tipo }),
        ...(req.body.especialidade !== undefined && { especialidade: normalizeValue(req.body.especialidade) }),
        ...(req.body.cro !== undefined && { cro: normalizeValue(req.body.cro) }),
        ...(req.body.cpf !== undefined && { cpf: normalizeValue(req.body.cpf) }),
        ...(req.body.telefone !== undefined && { telefone: normalizeValue(req.body.telefone) }),
        ...(req.body.color !== undefined && { color: normalizeValue(req.body.color) }),
        ...(req.body.permissoes !== undefined && { permissoes: req.body.permissoes }),
        ...(req.body.ativo !== undefined && { ativo: req.body.ativo })
      };

      const profissionalAtualizado = ProfessionalsService.update(id, profissionalData);
      return sendSuccess(res, profissionalAtualizado, 'Profissional atualizado com sucesso');
    } catch (error) {
      return sendError(res, 'Erro ao atualizar profissional', error.message);
    }
  },

  // DELETE /api/professionals/:id - Inativar profissional
  delete: (req, res) => {
    try {
      const { id } = req.params;
      const profissionalExistente = ProfessionalsService.findById(id);

      if (!profissionalExistente) {
        return sendError(res, 'Profissional não encontrado', null, 404);
      }

      // Verificar se já está inativo
      if (!profissionalExistente.ativo) {
        return sendError(res, 'Profissional já está inativo', null, 400);
      }

      const inativado = ProfessionalsService.delete(id);

      if (inativado) {
        const profissionalInativado = ProfessionalsService.findById(id);
        return sendSuccess(res, profissionalInativado, 'Profissional inativado com sucesso');
      } else {
        return sendError(res, 'Erro ao inativar profissional');
      }
    } catch (error) {
      return sendError(res, 'Erro ao inativar profissional', error.message);
    }
  },

  // POST /api/professionals/fix-equipe - Corrigir profissionais sem equipe
  fixEquipe: (req, res) => {
    try {
      const equipeId = req.equipeId || req.user?.equipeId;
      if (!equipeId) {
        return sendError(res, 'Usuário não possui equipe associada', null, 400);
      }

      const result = ProfessionalsService.fixEquipe(equipeId);
      return sendSuccess(res, result, 'Profissionais corrigidos com sucesso');
    } catch (error) {
      return sendError(res, 'Erro ao corrigir profissionais', error.message);
    }
  }
};
