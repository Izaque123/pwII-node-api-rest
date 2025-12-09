import db from '../config/database.js';
import { RetornosService } from './retornos.service.js';

export const AgendaService = {
  // Buscar todos os eventos (da mesma equipe)
  findAll: (filters = {}, equipeId = null) => {
    let query = 'SELECT * FROM agenda WHERE 1=1';
    const params = [];

    // Filtrar por equipe se fornecido
    if (equipeId) {
      query += ' AND equipeId = ?';
      params.push(equipeId);
    }

    if (filters.data) {
      query += ' AND date(date) = date(?)';
      params.push(filters.data);
    }

    if (filters.dentista) {
      query += ' AND dentista LIKE ?';
      params.push(`%${filters.dentista}%`);
    }

    if (filters.type) {
      query += ' AND type = ?';
      params.push(filters.type);
    }

    if (filters.status) {
      query += ' AND (status = ? OR etiqueta = ?)';
      params.push(filters.status, filters.status);
    }

    query += ' ORDER BY date ASC, start ASC';

    const stmt = db.prepare(query);
    const eventos = stmt.all(...params);
    
    // Converter valores booleanos do SQLite
    return eventos.map(e => ({
      ...e,
      enviarConfirmacao: e.enviarConfirmacao === 1
    }));
  },

  // Buscar evento por ID
  findById: (id) => {
    const stmt = db.prepare('SELECT * FROM agenda WHERE id = ?');
    const evento = stmt.get(id);
    
    if (!evento) return null;
    
    // Converter valores booleanos do SQLite
    return {
      ...evento,
      enviarConfirmacao: evento.enviarConfirmacao === 1
    };
  },

  // Criar novo evento
  create: (eventoData) => {
    try {
      const now = new Date().toISOString();
      
      const stmt = db.prepare(`
        INSERT INTO agenda (
          title, patient, start, end, date, type, color, etiqueta, status,
          dentista, observacoes, enviarConfirmacao, retornoEm, motivoRetorno,
          equipeId, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      // Garantir que dentista não seja string vazia
      const dentistaParaSalvar = (eventoData.dentista && typeof eventoData.dentista === 'string' && eventoData.dentista.trim()) 
        ? eventoData.dentista.trim() 
        : null;


      const result = stmt.run(
        eventoData.title || eventoData.patient || 'Evento',
        eventoData.patient || eventoData.title || null,
        eventoData.start,
        eventoData.end,
        eventoData.date,
        eventoData.type || 'consulta',
        eventoData.color || null,
        eventoData.etiqueta || eventoData.status || 'agendado',
        eventoData.status || eventoData.etiqueta || 'agendado',
        dentistaParaSalvar,
        eventoData.observacoes || null,
        eventoData.enviarConfirmacao !== undefined ? (eventoData.enviarConfirmacao ? 1 : 0) : 1,
        eventoData.retornoEm || null,
        eventoData.motivoRetorno || null,
        eventoData.equipeId,
        now,
        now
      );

      const eventoId = result.lastInsertRowid;
      const novoEvento = AgendaService.findById(eventoId);


      // Se o evento tem retorno, criar registro na tabela retornos
      if (eventoData.retornoEm && eventoData.motivoRetorno && eventoData.equipeId) {
        try {
          // Buscar paciente pelo nome
          const pacienteStmt = db.prepare('SELECT id FROM pacientes WHERE nome = ? AND equipeId = ? LIMIT 1');
          const paciente = pacienteStmt.get(eventoData.patient, eventoData.equipeId);

          // Calcular data de retorno (evitar problemas de fuso horário)
          // A data já deve vir normalizada do controller como YYYY-MM-DD
          let dataStr = eventoData.date;
          
          // Garantir que seja string no formato YYYY-MM-DD
          if (typeof dataStr !== 'string') {
            if (dataStr instanceof Date) {
              const year = dataStr.getFullYear();
              const month = String(dataStr.getMonth() + 1).padStart(2, '0');
              const day = String(dataStr.getDate()).padStart(2, '0');
              dataStr = `${year}-${month}-${day}`;
            } else {
              dataStr = String(dataStr).split('T')[0];
            }
          } else if (dataStr.includes('T')) {
            // Se for string ISO, converter para timezone local
            const dateObj = new Date(dataStr);
            const year = dateObj.getFullYear();
            const month = String(dateObj.getMonth() + 1).padStart(2, '0');
            const day = String(dateObj.getDate()).padStart(2, '0');
            dataStr = `${year}-${month}-${day}`;
          } else {
            // Já está no formato YYYY-MM-DD, garantir que não tenha mais nada
            dataStr = dataStr.split('T')[0].split(' ')[0];
          }
          
          const [year, month, day] = dataStr.split('-').map(Number);
          const dataUltimaConsulta = new Date(year, month - 1, day);
          
          const diasParaRetorno = parseInt(eventoData.retornoEm) || 0;
          const dataRetorno = new Date(dataUltimaConsulta);
          dataRetorno.setDate(dataRetorno.getDate() + diasParaRetorno);

          // Formatar data de retorno como YYYY-MM-DD
          const dataRetornoStr = `${dataRetorno.getFullYear()}-${String(dataRetorno.getMonth() + 1).padStart(2, '0')}-${String(dataRetorno.getDate()).padStart(2, '0')}`;

          // IMPORTANTE: Usar o dentista que foi salvo no banco (dentistaParaSalvar)
          const dentista = dentistaParaSalvar;
          
          
          RetornosService.create({
            agendaId: eventoId,
            pacienteId: paciente?.id || null,
            pacienteNome: eventoData.patient || eventoData.title || 'Paciente',
            dataUltimaConsulta: dataStr, // Usar a data original sem timezone
            dataRetorno: dataRetornoStr,
            dentista: dentista,
            motivo: eventoData.motivoRetorno,
            equipeId: eventoData.equipeId
          });
        } catch (error) {
          console.error('Erro ao criar retorno:', error);
          console.error('Stack:', error.stack);
          // Não falhar a criação do evento se o retorno falhar
        }
      }

      return novoEvento;
    } catch (error) {
      console.error('Erro no serviço ao criar evento:', error);
      console.error('Dados recebidos:', eventoData);
      throw error;
    }
  },

  // Atualizar evento
  update: (id, eventoData) => {
    const now = new Date().toISOString();
    const evento = AgendaService.findById(id);
    
    if (!evento) return null;

    const fields = [];
    const values = [];

    Object.keys(eventoData).forEach(key => {
      if (key !== 'id' && key !== 'createdAt') {
        fields.push(`${key} = ?`);
        if (key === 'enviarConfirmacao') {
          values.push(eventoData[key] ? 1 : 0);
        } else {
          values.push(eventoData[key] !== undefined ? eventoData[key] : evento[key]);
        }
      }
    });

    fields.push('updatedAt = ?');
    values.push(now);
    values.push(id);

    const query = `UPDATE agenda SET ${fields.join(', ')} WHERE id = ?`;
    const stmt = db.prepare(query);
    stmt.run(...values);

    const eventoAtualizado = AgendaService.findById(id);

    // Atualizar ou criar retorno se necessário
    const retornoExistente = RetornosService.findByAgendaId(id);
    // Usar retornoEm do evento atualizado, se não vier, usar do evento original
    const retornoEm = eventoData.retornoEm !== undefined ? eventoData.retornoEm : evento.retornoEm;
    const motivoRetorno = eventoData.motivoRetorno !== undefined ? eventoData.motivoRetorno : evento.motivoRetorno;
    const temRetorno = retornoEm && motivoRetorno;
    const equipeId = eventoData.equipeId || evento.equipeId;

    if (temRetorno && equipeId) {
      try {
        // Buscar paciente pelo nome
        const pacienteNome = eventoData.patient || evento.patient || eventoData.title || evento.title;
        const pacienteStmt = db.prepare('SELECT id FROM pacientes WHERE nome = ? AND equipeId = ? LIMIT 1');
        const paciente = pacienteStmt.get(pacienteNome, equipeId);

        // Calcular data de retorno (evitar problemas de fuso horário)
        // Usar a data do evento atualizado, se não vier, usar do evento original
        let dataStr = eventoData.date || evento.date;
        if (typeof dataStr !== 'string') {
          if (dataStr instanceof Date) {
            const year = dataStr.getFullYear();
            const month = String(dataStr.getMonth() + 1).padStart(2, '0');
            const day = String(dataStr.getDate()).padStart(2, '0');
            dataStr = `${year}-${month}-${day}`;
          } else {
            dataStr = dataStr.toISOString().split('T')[0];
          }
        }
        // Garantir formato YYYY-MM-DD
        if (dataStr.includes('T')) {
          const dateObj = new Date(dataStr);
          const year = dateObj.getFullYear();
          const month = String(dateObj.getMonth() + 1).padStart(2, '0');
          const day = String(dateObj.getDate()).padStart(2, '0');
          dataStr = `${year}-${month}-${day}`;
        } else {
          dataStr = dataStr.split('T')[0].split(' ')[0];
        }
        
        const [year, month, day] = dataStr.split('-').map(Number);
        const dataUltimaConsulta = new Date(year, month - 1, day);
        
        // Usar retornoEm do evento atualizado ou original
        const diasParaRetorno = parseInt(retornoEm) || 0;
        const dataRetorno = new Date(dataUltimaConsulta);
        dataRetorno.setDate(dataRetorno.getDate() + diasParaRetorno);

        // Formatar data de retorno como YYYY-MM-DD
        const dataRetornoStr = `${dataRetorno.getFullYear()}-${String(dataRetorno.getMonth() + 1).padStart(2, '0')}-${String(dataRetorno.getDate()).padStart(2, '0')}`;

        // Obter dentista do evento atualizado (priorizar eventoData.dentista)
        const dentista = (eventoData.dentista !== undefined && eventoData.dentista !== null && eventoData.dentista.trim())
          ? eventoData.dentista.trim()
          : (evento.dentista && evento.dentista.trim() ? evento.dentista.trim() : null);

        if (retornoExistente) {
          // Atualizar retorno existente
          RetornosService.update(retornoExistente.id, {
            pacienteNome: pacienteNome,
            dataUltimaConsulta: dataStr,
            dataRetorno: dataRetornoStr,
            dentista: dentista,
            motivo: motivoRetorno
          });
        } else {
          // Criar novo retorno
          RetornosService.create({
            agendaId: id,
            pacienteId: paciente?.id || null,
            pacienteNome: pacienteNome,
            dataUltimaConsulta: dataStr,
            dataRetorno: dataRetornoStr,
            dentista: dentista,
            motivo: motivoRetorno,
            equipeId: equipeId
          });
        }
      } catch (error) {
        console.error('Erro ao atualizar/criar retorno:', error);
      }
    } else if (retornoExistente && !temRetorno) {
      // Se tinha retorno mas agora não tem mais, deletar
      try {
        RetornosService.delete(retornoExistente.id);
      } catch (error) {
        console.error('Erro ao deletar retorno:', error);
      }
    }

    return eventoAtualizado;
  },

  // Deletar evento
  delete: (id) => {
    const stmt = db.prepare('DELETE FROM agenda WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }
};
