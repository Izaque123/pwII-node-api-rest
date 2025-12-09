import { AgendaService } from '../services/agenda.service.js';
import { AgendaValidator } from '../validators/agenda.validator.js';
import { sendSuccess, sendError, sendValidationError } from '../utils/response.js';
import db from '../config/database.js';

export const AgendaController = {
  // GET /api/agenda - Listar todos os eventos
  getAll: (req, res) => {
    try {
      const filters = {
        data: req.query.data,
        dentista: req.query.dentista,
        type: req.query.type,
        status: req.query.status
      };

      // Filtrar por equipe do usuário logado
      const equipeId = req.equipeId || req.user?.equipeId;
      const eventos = AgendaService.findAll(filters, equipeId);
      return sendSuccess(res, eventos);
    } catch (error) {
      return sendError(res, 'Erro ao buscar eventos', error.message);
    }
  },

  // GET /api/agenda/:id - Buscar evento por ID
  getById: (req, res) => {
    try {
      const { id } = req.params;
      const evento = AgendaService.findById(id);

      if (!evento) {
        return sendError(res, 'Evento não encontrado', null, 404);
      }

      return sendSuccess(res, evento);
    } catch (error) {
      return sendError(res, 'Erro ao buscar evento', error.message);
    }
  },

  // POST /api/agenda - Criar novo evento
  create: (req, res) => {
    try {
      const validation = AgendaValidator.validateCreate(req.body);
      
      if (!validation.isValid) {
        return sendValidationError(res, validation.errors);
      }

      // Obter equipeId do usuário logado
      const equipeId = req.equipeId || req.user?.equipeId;
      if (!equipeId) {
        return sendError(res, 'Usuário não possui equipe associada', null, 400);
      }

      // Normalizar data para string YYYY-MM-DD
      let dateStr = req.body.date;
      
      // Se for string ISO (vindo do JSON.stringify de um Date), converter para YYYY-MM-DD no timezone local
      if (typeof dateStr === 'string' && dateStr.includes('T')) {
        // Parse da data ISO e converter para timezone local
        const dateObj = new Date(dateStr);
        const year = dateObj.getFullYear();
        const month = String(dateObj.getMonth() + 1).padStart(2, '0');
        const day = String(dateObj.getDate()).padStart(2, '0');
        dateStr = `${year}-${month}-${day}`;
      } else if (dateStr instanceof Date) {
        // Se for Date object, converter para YYYY-MM-DD no timezone local
        const year = dateStr.getFullYear();
        const month = String(dateStr.getMonth() + 1).padStart(2, '0');
        const day = String(dateStr.getDate()).padStart(2, '0');
        dateStr = `${year}-${month}-${day}`;
      } else if (typeof dateStr === 'string' && !dateStr.includes('T') && dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
        // Já está no formato YYYY-MM-DD, usar como está
        dateStr = dateStr;
      }

      // Se for profissional, forçar o dentista a ser ele mesmo
      // Se for usuário (admin), permitir criar para qualquer profissional da equipe
      let dentista = req.body.dentista && typeof req.body.dentista === 'string' && req.body.dentista.trim() 
        ? req.body.dentista.trim() 
        : null;

      // Verificar se o usuário logado é um profissional
      const userTipo = req.user?.tipo;
      if (userTipo === 'profissional') {
        // Profissional só pode criar eventos para si mesmo
        // Usar o nome do profissional do req.user (já vem do middleware)
        if (req.user?.nome) {
          dentista = req.user.nome;
        } else {
          // Fallback: buscar do banco se não vier no req.user
          const profissionalId = req.user?.id;
          if (profissionalId) {
            const profissionalStmt = db.prepare('SELECT nome FROM profissionais WHERE id = ?');
            const profissional = profissionalStmt.get(profissionalId);
            if (profissional) {
              dentista = profissional.nome;
            }
          }
        }
      } else if (userTipo === 'usuario' && dentista) {
        // Usuário (admin) pode criar eventos para qualquer profissional da equipe
        // Validar se o profissional selecionado pertence à equipe do usuário
        const profissionalStmt = db.prepare(`
          SELECT id, nome, equipeId 
          FROM profissionais 
          WHERE nome = ? AND equipeId = ? AND ativo = 1
        `);
        const profissional = profissionalStmt.get(dentista, equipeId);
        
        if (!profissional) {
          return sendError(res, 'Profissional não encontrado ou não pertence à sua equipe', null, 403);
        }
      }

      const eventoData = {
        title: req.body.title || req.body.patient || 'Evento',
        patient: req.body.patient || req.body.title || null,
        start: req.body.start,
        end: req.body.end,
        date: dateStr,
        type: req.body.type || 'consulta',
        color: req.body.color || null,
        etiqueta: req.body.etiqueta || req.body.status || 'agendado',
        status: req.body.status || req.body.etiqueta || 'agendado',
        dentista: dentista,
        observacoes: req.body.observacoes || null,
        enviarConfirmacao: req.body.enviarConfirmacao !== undefined ? req.body.enviarConfirmacao : true,
        retornoEm: req.body.retornoEm || null,
        motivoRetorno: req.body.motivoRetorno || null,
        equipeId: equipeId
      };



      const novoEvento = AgendaService.create(eventoData);
      return sendSuccess(res, novoEvento, 'Evento criado com sucesso', 201);
    } catch (error) {
      console.error('Erro ao criar evento:', error);
      console.error('Stack:', error.stack);
      console.error('Dados recebidos:', req.body);
      return sendError(res, 'Erro ao criar evento', error.message);
    }
  },

  // PUT /api/agenda/:id - Atualizar evento
  update: (req, res) => {
    try {
      const { id } = req.params;
      const eventoExistente = AgendaService.findById(id);

      if (!eventoExistente) {
        return sendError(res, 'Evento não encontrado', null, 404);
      }

      // Verificar se o usuário logado é um profissional
      const userTipo = req.user?.tipo;
      if (userTipo === 'profissional') {
        // Usar o nome do profissional do req.user (já vem do middleware)
        const profissionalNome = req.user?.nome;
        if (profissionalNome) {
          // Verificar se o evento pertence a este profissional
          if (eventoExistente.dentista !== profissionalNome) {
            return sendError(res, 'Você só pode editar seus próprios eventos', null, 403);
          }
        } else {
          // Fallback: buscar do banco se não vier no req.user
          const profissionalId = req.user?.id;
          if (profissionalId) {
            const profissionalStmt = db.prepare('SELECT nome FROM profissionais WHERE id = ?');
            const profissional = profissionalStmt.get(profissionalId);
            if (profissional && eventoExistente.dentista !== profissional.nome) {
              return sendError(res, 'Você só pode editar seus próprios eventos', null, 403);
            }
          }
        }
      }

      const validation = AgendaValidator.validateUpdate(req.body);
      
      if (!validation.isValid) {
        return sendValidationError(res, validation.errors);
      }

      // Normalizar data para string YYYY-MM-DD
      let dateStr = req.body.date;
      if (dateStr) {
        if (dateStr instanceof Date) {
          const year = dateStr.getFullYear();
          const month = String(dateStr.getMonth() + 1).padStart(2, '0');
          const day = String(dateStr.getDate()).padStart(2, '0');
          dateStr = `${year}-${month}-${day}`;
        } else if (typeof dateStr === 'string' && dateStr.includes('T')) {
          dateStr = dateStr.split('T')[0];
        }
      }

      // Se for profissional, forçar o dentista a ser ele mesmo
      // Se for usuário (admin), permitir editar para qualquer profissional da equipe
      let dentista = req.body.dentista && typeof req.body.dentista === 'string' && req.body.dentista.trim() 
        ? req.body.dentista.trim() 
        : eventoExistente.dentista; // Se não fornecido, manter o original

      if (userTipo === 'profissional') {
        // Profissional só pode editar eventos para si mesmo
        // Usar o nome do profissional do req.user (já vem do middleware)
        if (req.user?.nome) {
          dentista = req.user.nome;
        } else {
          // Fallback: buscar do banco se não vier no req.user
          const profissionalId = req.user?.id;
          if (profissionalId) {
            const profissionalStmt = db.prepare('SELECT nome FROM profissionais WHERE id = ?');
            const profissional = profissionalStmt.get(profissionalId);
            if (profissional) {
              dentista = profissional.nome;
            }
          }
        }
      } else if (userTipo === 'usuario' && dentista && dentista !== eventoExistente.dentista) {
        // Usuário (admin) pode editar eventos para qualquer profissional da equipe
        // Validar se o profissional selecionado pertence à equipe do usuário
        const equipeId = req.equipeId || req.user?.equipeId;
        const profissionalStmt = db.prepare(`
          SELECT id, nome, equipeId 
          FROM profissionais 
          WHERE nome = ? AND equipeId = ? AND ativo = 1
        `);
        const profissional = profissionalStmt.get(dentista, equipeId);
        
        if (!profissional) {
          return sendError(res, 'Profissional não encontrado ou não pertence à sua equipe', null, 403);
        }
      }

      const eventoData = {
        ...req.body,
        date: dateStr || req.body.date,
        dentista: dentista
      };


      const eventoAtualizado = AgendaService.update(id, eventoData);
      return sendSuccess(res, eventoAtualizado, 'Evento atualizado com sucesso');
    } catch (error) {
      return sendError(res, 'Erro ao atualizar evento', error.message);
    }
  },

  // DELETE /api/agenda/:id - Deletar evento
  delete: (req, res) => {
    try {
      const { id } = req.params;
      const eventoExistente = AgendaService.findById(id);

      if (!eventoExistente) {
        return sendError(res, 'Evento não encontrado', null, 404);
      }

      // Verificar se o usuário logado é um profissional
      const userTipo = req.user?.tipo;
      if (userTipo === 'profissional') {
        // Usar o nome do profissional do req.user (já vem do middleware)
        const profissionalNome = req.user?.nome;
        if (profissionalNome) {
          // Verificar se o evento pertence a este profissional
          if (eventoExistente.dentista !== profissionalNome) {
            return sendError(res, 'Você só pode deletar seus próprios eventos', null, 403);
          }
        } else {
          // Fallback: buscar do banco se não vier no req.user
          const profissionalId = req.user?.id;
          if (profissionalId) {
            const profissionalStmt = db.prepare('SELECT nome FROM profissionais WHERE id = ?');
            const profissional = profissionalStmt.get(profissionalId);
            if (profissional && eventoExistente.dentista !== profissional.nome) {
              return sendError(res, 'Você só pode deletar seus próprios eventos', null, 403);
            }
          }
        }
      }

      const deletado = AgendaService.delete(id);

      if (deletado) {
        return sendSuccess(res, null, 'Evento deletado com sucesso');
      } else {
        return sendError(res, 'Erro ao deletar evento');
      }
    } catch (error) {
      return sendError(res, 'Erro ao deletar evento', error.message);
    }
  }
};
