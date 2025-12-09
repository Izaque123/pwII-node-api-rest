import { PacientesService } from '../services/pacientes.service.js';
import { PacientesValidator } from '../validators/pacientes.validator.js';
import { sendSuccess, sendError, sendValidationError } from '../utils/response.js';

export const PacientesController = {
  // GET /api/pacientes - Listar todos os pacientes
  getAll: (req, res) => {
    try {
      const filters = {
        busca: req.query.busca,
        status: req.query.status
      };

      // Filtrar por equipe do usuário logado
      const equipeId = req.equipeId || req.user?.equipeId;
      const pacientes = PacientesService.findAll(filters, equipeId);
      return sendSuccess(res, pacientes);
    } catch (error) {
      return sendError(res, 'Erro ao buscar pacientes', error.message);
    }
  },

  // GET /api/pacientes/:id - Buscar paciente por ID
  getById: (req, res) => {
    try {
      const { id } = req.params;
      const paciente = PacientesService.findById(id);

      if (!paciente) {
        return sendError(res, 'Paciente não encontrado', null, 404);
      }

      return sendSuccess(res, paciente);
    } catch (error) {
      return sendError(res, 'Erro ao buscar paciente', error.message);
    }
  },

  // POST /api/pacientes - Criar novo paciente
  create: (req, res) => {
    try {
      const validation = PacientesValidator.validateCreate(req.body);
      
      if (!validation.isValid) {
        return sendValidationError(res, validation.errors);
      }

      // Verificar se CPF já existe (apenas se CPF foi fornecido e não está vazio)
      const cpfFornecido = req.body.cpf && typeof req.body.cpf === 'string' && req.body.cpf.trim();
      if (cpfFornecido) {
        const pacienteExistente = PacientesService.findByCPF(req.body.cpf);
        if (pacienteExistente) {
          return sendError(res, 'Já existe um paciente cadastrado com este CPF', null, 409);
        }
      }

      // Função auxiliar para normalizar valores vazios
      const normalizeValue = (value) => {
        if (value === undefined || value === null || value === '') return null;
        return value;
      };

      // Obter equipeId do usuário logado
      const equipeId = req.equipeId || req.user?.equipeId;
      if (!equipeId) {
        return sendError(res, 'Usuário não possui equipe associada', null, 400);
      }

      const pacienteData = {
        nome: req.body.nome.trim(),
        celular: normalizeValue(req.body.celular || req.body.telefone),
        telefone: normalizeValue(req.body.telefone || req.body.celular),
        lembretesAutomaticos: req.body.lembretesAutomaticos || 'whatsapp',
        email: normalizeValue(req.body.email),
        telefoneFixo: normalizeValue(req.body.telefoneFixo),
        comoConheceu: normalizeValue(req.body.comoConheceu),
        profissao: normalizeValue(req.body.profissao),
        genero: normalizeValue(req.body.genero),
        pacienteEstrangeiro: req.body.pacienteEstrangeiro || false,
        dataNascimento: normalizeValue(req.body.dataNascimento),
        cpf: normalizeValue(req.body.cpf),
        rg: normalizeValue(req.body.rg),
        observacoes: normalizeValue(req.body.observacoes),
        foto: normalizeValue(req.body.foto),
        status: req.body.status || 'ativo',
        dataCadastro: new Date().toISOString(),
        equipeId: equipeId
      };

      const novoPaciente = PacientesService.create(pacienteData);
      return sendSuccess(res, novoPaciente, 'Paciente criado com sucesso', 201);
    } catch (error) {
      console.error('Erro ao criar paciente:', error);
      console.error('Stack:', error.stack);
      return sendError(res, 'Erro ao criar paciente', error.message);
    }
  },

  // PUT /api/pacientes/:id - Atualizar paciente
  update: (req, res) => {
    try {
      const { id } = req.params;
      const pacienteExistente = PacientesService.findById(id);

      if (!pacienteExistente) {
        return sendError(res, 'Paciente não encontrado', null, 404);
      }

      const validation = PacientesValidator.validateUpdate(req.body);
      
      if (!validation.isValid) {
        return sendValidationError(res, validation.errors);
      }

      // Verificar se CPF está sendo alterado e se já existe
      if (req.body.cpf && req.body.cpf !== pacienteExistente.cpf) {
        const pacienteComCPF = PacientesService.findByCPF(req.body.cpf);
        if (pacienteComCPF && pacienteComCPF.id !== parseInt(id)) {
          return sendError(res, 'Já existe outro paciente cadastrado com este CPF', null, 409);
        }
      }

      const pacienteAtualizado = PacientesService.update(id, req.body);
      return sendSuccess(res, pacienteAtualizado, 'Paciente atualizado com sucesso');
    } catch (error) {
      return sendError(res, 'Erro ao atualizar paciente', error.message);
    }
  },

  // DELETE /api/pacientes/:id - Inativar paciente
  delete: (req, res) => {
    try {
      const { id } = req.params;
      const pacienteExistente = PacientesService.findById(id);

      if (!pacienteExistente) {
        return sendError(res, 'Paciente não encontrado', null, 404);
      }

      // Verificar se já está inativo
      if (pacienteExistente.status === 'inativo') {
        return sendError(res, 'Paciente já está inativo', null, 400);
      }

      const inativado = PacientesService.delete(id);

      if (inativado) {
        const pacienteInativado = PacientesService.findById(id);
        return sendSuccess(res, pacienteInativado, 'Paciente inativado com sucesso');
      } else {
        return sendError(res, 'Erro ao inativar paciente');
      }
    } catch (error) {
      return sendError(res, 'Erro ao inativar paciente', error.message);
    }
  }
};
