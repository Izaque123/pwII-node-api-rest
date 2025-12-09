import db from '../config/database.js';

// Função auxiliar para obter a data de hoje no formato YYYY-MM-DD (timezone local)
const getHojeLocal = () => {
  const agora = new Date();
  // Usar métodos que retornam valores no timezone local
  const year = agora.getFullYear();
  const month = agora.getMonth();
  const day = agora.getDate();
  // Criar data no timezone local às 00:00:00
  return new Date(year, month, day, 0, 0, 0, 0);
};

// Função auxiliar para parsear data YYYY-MM-DD para Date (timezone local)
const parseDataLocal = (dataStr) => {
  if (typeof dataStr === 'string' && dataStr.match(/^\d{4}-\d{2}-\d{2}/)) {
    const [year, month, day] = dataStr.split('-').map(Number);
    return new Date(year, month - 1, day, 0, 0, 0, 0);
  }
  // Fallback: tentar parsear e normalizar
  const data = new Date(dataStr);
  const year = data.getFullYear();
  const month = data.getMonth();
  const day = data.getDate();
  return new Date(year, month, day, 0, 0, 0, 0);
};

export const RetornosService = {
  // Buscar todos os retornos (da mesma equipe)
  findAll: (filters = {}, equipeId = null) => {
    let query = `
      SELECT 
        r.id,
        r.agendaId,
        r.pacienteId,
        r.pacienteNome as paciente,
        r.dataUltimaConsulta,
        r.dataRetorno,
        r.dentista,
        r.motivo,
        r.status,
        r.agendado,
        r.observacoes,
        r.createdAt,
        r.updatedAt,
        p.foto,
        p.celular,
        p.telefone
      FROM retornos r
      LEFT JOIN pacientes p ON r.pacienteId = p.id
      WHERE 1=1
    `;
    const params = [];

    // Filtrar por equipe se fornecido
    if (equipeId) {
      query += ' AND r.equipeId = ?';
      params.push(equipeId);
    }

    // Filtrar por data mínima (retornos a partir de uma data)
    if (filters.dataMinima) {
      query += ' AND date(r.dataRetorno) >= date(?)';
      params.push(filters.dataMinima);
    }

    // Filtrar por paciente
    if (filters.paciente) {
      query += ' AND (r.pacienteNome LIKE ? OR p.nome LIKE ?)';
      const searchTerm = `%${filters.paciente}%`;
      params.push(searchTerm, searchTerm);
    }

    // Filtrar por status
    if (filters.status) {
      query += ' AND r.status = ?';
      params.push(filters.status);
    }

    // Ordenar por data de retorno
    query += ' ORDER BY date(r.dataRetorno) ASC, r.pacienteNome ASC';

    const stmt = db.prepare(query);
    const retornos = stmt.all(...params);
    
    // Formatar retornos
    const hojeLocal = getHojeLocal();
    
    return retornos.map(retorno => {
      // Calcular dias até o retorno (evitar problemas de timezone)
      const dataRetorno = parseDataLocal(retorno.dataRetorno);
      
      // Calcular diferença em milissegundos
      const diffTime = dataRetorno.getTime() - hojeLocal.getTime();
      // Converter para dias (arredondar para o inteiro mais próximo)
      const diasParaRetorno = Math.round(diffTime / (1000 * 60 * 60 * 24));

      return {
        id: retorno.id,
        agendaId: retorno.agendaId,
        paciente: retorno.paciente,
        foto: retorno.foto,
        dataUltimaConsulta: retorno.dataUltimaConsulta,
        dentista: retorno.dentista,
        motivo: retorno.motivo,
        dataRetorno: retorno.dataRetorno,
        diasParaRetorno: diasParaRetorno,
        status: retorno.status,
        agendado: retorno.agendado === 1,
        celular: retorno.celular,
        telefone: retorno.telefone
      };
    });
  },

  // Buscar retorno por ID
  findById: (id) => {
    const query = `
      SELECT 
        r.id,
        r.agendaId,
        r.pacienteId,
        r.pacienteNome as paciente,
        r.dataUltimaConsulta,
        r.dataRetorno,
        r.dentista,
        r.motivo,
        r.status,
        r.agendado,
        r.observacoes,
        r.createdAt,
        r.updatedAt,
        p.foto,
        p.celular,
        p.telefone
      FROM retornos r
      LEFT JOIN pacientes p ON r.pacienteId = p.id
      WHERE r.id = ?
    `;
    
    const stmt = db.prepare(query);
    const retorno = stmt.get(id);
    
    if (!retorno) return null;

    // Calcular dias até o retorno (evitar problemas de timezone)
    const hojeLocal = getHojeLocal();
    const dataRetorno = parseDataLocal(retorno.dataRetorno);
    
    // Calcular diferença em milissegundos
    const diffTime = dataRetorno.getTime() - hojeLocal.getTime();
    // Converter para dias (arredondar para o inteiro mais próximo)
    const diasParaRetorno = Math.round(diffTime / (1000 * 60 * 60 * 24));

    return {
      id: retorno.id,
      agendaId: retorno.agendaId,
      paciente: retorno.paciente,
      foto: retorno.foto,
      dataUltimaConsulta: retorno.dataUltimaConsulta,
      dentista: retorno.dentista,
      motivo: retorno.motivo,
      dataRetorno: retorno.dataRetorno,
      diasParaRetorno: diasParaRetorno,
      status: retorno.status,
      agendado: retorno.agendado === 1,
      celular: retorno.celular,
      telefone: retorno.telefone
    };
  },

  // Criar retorno
  create: (retornoData) => {
    try {
      const now = new Date().toISOString();
      
      const stmt = db.prepare(`
        INSERT INTO retornos (
          agendaId, pacienteId, pacienteNome, dataUltimaConsulta, dataRetorno,
          dentista, motivo, status, agendado, observacoes, equipeId, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const result = stmt.run(
        retornoData.agendaId,
        retornoData.pacienteId || null,
        retornoData.pacienteNome,
        retornoData.dataUltimaConsulta,
        retornoData.dataRetorno,
        retornoData.dentista || null,
        retornoData.motivo || null,
        retornoData.status || 'pendente',
        retornoData.agendado ? 1 : 0,
        retornoData.observacoes || null,
        retornoData.equipeId,
        now,
        now
      );

      return RetornosService.findById(result.lastInsertRowid);
    } catch (error) {
      console.error('Erro ao criar retorno:', error);
      throw error;
    }
  },

  // Atualizar retorno
  update: (id, retornoData) => {
    const now = new Date().toISOString();
    const retorno = RetornosService.findById(id);
    
    if (!retorno) return null;

    const fields = [];
    const values = [];

    Object.keys(retornoData).forEach(key => {
      if (key !== 'id' && key !== 'createdAt' && key !== 'agendaId') {
        if (key === 'agendado') {
          fields.push(`${key} = ?`);
          values.push(retornoData[key] ? 1 : 0);
        } else {
          fields.push(`${key} = ?`);
          values.push(retornoData[key] !== undefined ? retornoData[key] : retorno[key]);
        }
      }
    });

    fields.push('updatedAt = ?');
    values.push(now);
    values.push(id);

    const query = `UPDATE retornos SET ${fields.join(', ')} WHERE id = ?`;
    const stmt = db.prepare(query);
    stmt.run(...values);

    return RetornosService.findById(id);
  },

  // Deletar retorno
  delete: (id) => {
    const stmt = db.prepare('DELETE FROM retornos WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  },

  // Buscar retorno por agendaId
  findByAgendaId: (agendaId) => {
    const stmt = db.prepare('SELECT * FROM retornos WHERE agendaId = ?');
    return stmt.get(agendaId) || null;
  }
};
