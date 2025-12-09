import db from '../config/database.js';

export const PacientesService = {
  // Buscar todos os pacientes (da mesma equipe)
  findAll: (filters = {}, equipeId = null) => {
    let query = 'SELECT * FROM pacientes WHERE 1=1';
    const params = [];

    // Filtrar por equipe se fornecido
    if (equipeId) {
      query += ' AND equipeId = ?';
      params.push(equipeId);
    }

    if (filters.busca) {
      query += ' AND (nome LIKE ? OR cpf LIKE ? OR telefone LIKE ? OR celular LIKE ?)';
      const searchTerm = `%${filters.busca}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    if (filters.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }

    query += ' ORDER BY nome ASC';

    const stmt = db.prepare(query);
    const pacientes = stmt.all(...params);
    
    // Converter valores booleanos do SQLite
    return pacientes.map(p => ({
      ...p,
      pacienteEstrangeiro: p.pacienteEstrangeiro === 1
    }));
  },

  // Buscar paciente por ID
  findById: (id) => {
    const stmt = db.prepare('SELECT * FROM pacientes WHERE id = ?');
    const paciente = stmt.get(id);
    
    if (!paciente) return null;
    
    // Converter valores booleanos do SQLite
    return {
      ...paciente,
      pacienteEstrangeiro: paciente.pacienteEstrangeiro === 1
    };
  },

  // Buscar paciente por CPF
  findByCPF: (cpf) => {
    if (!cpf) return null;
    const cpfLimpo = cpf.replace(/\D/g, '');
    if (!cpfLimpo || cpfLimpo.length === 0) return null;
    
    // Usar REPLACE com aspas simples para strings vazias
    const stmt = db.prepare(`
      SELECT * FROM pacientes 
      WHERE REPLACE(REPLACE(REPLACE(COALESCE(cpf, ''), '.', ''), '-', ''), ' ', '') = ?
    `);
    const paciente = stmt.get(cpfLimpo);
    
    if (!paciente) return null;
    
    // Converter valores booleanos do SQLite
    return {
      ...paciente,
      pacienteEstrangeiro: paciente.pacienteEstrangeiro === 1
    };
  },

  // Criar novo paciente
  create: (pacienteData) => {
    try {
      const now = new Date().toISOString();
      
      const stmt = db.prepare(`
        INSERT INTO pacientes (
          nome, celular, telefone, lembretesAutomaticos, email, telefoneFixo,
          comoConheceu, profissao, genero, pacienteEstrangeiro, dataNascimento,
          cpf, rg, observacoes, foto, status, dataCadastro, equipeId, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const result = stmt.run(
        pacienteData.nome,
        pacienteData.celular,
        pacienteData.telefone,
        pacienteData.lembretesAutomaticos || 'whatsapp',
        pacienteData.email,
        pacienteData.telefoneFixo,
        pacienteData.comoConheceu,
        pacienteData.profissao,
        pacienteData.genero,
        pacienteData.pacienteEstrangeiro ? 1 : 0,
        pacienteData.dataNascimento,
        pacienteData.cpf,
        pacienteData.rg,
        pacienteData.observacoes,
        pacienteData.foto,
        pacienteData.status || 'ativo',
        pacienteData.dataCadastro || now,
        pacienteData.equipeId,
        now,
        now
      );

      return PacientesService.findById(result.lastInsertRowid);
    } catch (error) {
      console.error('Erro no serviço ao criar paciente:', error);
      console.error('Dados recebidos:', pacienteData);
      throw error;
    }
  },

  // Atualizar paciente
  update: (id, pacienteData) => {
    const now = new Date().toISOString();
    const paciente = PacientesService.findById(id);
    
    if (!paciente) return null;

    const fields = [];
    const values = [];

    Object.keys(pacienteData).forEach(key => {
      if (key !== 'id' && key !== 'createdAt') {
        fields.push(`${key} = ?`);
        if (key === 'pacienteEstrangeiro') {
          values.push(pacienteData[key] ? 1 : 0);
        } else {
          values.push(pacienteData[key] !== undefined ? pacienteData[key] : paciente[key]);
        }
      }
    });

    fields.push('updatedAt = ?');
    values.push(now);
    values.push(id);

    const query = `UPDATE pacientes SET ${fields.join(', ')} WHERE id = ?`;
    const stmt = db.prepare(query);
    stmt.run(...values);

    return PacientesService.findById(id);
  },

  // Inativar paciente (soft delete)
  delete: (id) => {
    const now = new Date().toISOString();
    const stmt = db.prepare('UPDATE pacientes SET status = ?, updatedAt = ? WHERE id = ?');
    const result = stmt.run('inativo', now, id);
    return result.changes > 0;
  }
};
