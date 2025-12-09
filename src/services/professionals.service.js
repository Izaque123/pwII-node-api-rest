import db from '../config/database.js';
import bcrypt from 'bcryptjs';

export const ProfessionalsService = {
  // Buscar todos os profissionais (da mesma equipe)
  findAll: (filters = {}, equipeId = null) => {
    let query = 'SELECT * FROM profissionais WHERE 1=1';
    const params = [];

    // Filtrar por equipe se fornecido
    if (equipeId) {
      query += ' AND equipeId = ?';
      params.push(equipeId);
    }

    if (filters.ativo !== undefined) {
      query += ' AND ativo = ?';
      params.push(filters.ativo ? 1 : 0);
    } else {
      // Por padrão, mostrar apenas ativos
      query += ' AND ativo = 1';
    }

    if (filters.tipo) {
      query += ' AND tipo = ?';
      params.push(filters.tipo);
    }

    if (filters.busca) {
      query += ' AND (nome LIKE ? OR email LIKE ?)';
      const searchTerm = `%${filters.busca}%`;
      params.push(searchTerm, searchTerm);
    }

    query += ' ORDER BY nome ASC';

    const stmt = db.prepare(query);
    const profissionais = stmt.all(...params);
    
    // Converter JSON de permissões e valores booleanos
    return profissionais.map(p => {
      let permissoes = {};
      try {
        permissoes = p.permissoes ? JSON.parse(p.permissoes) : {};
      } catch (e) {
        permissoes = {};
      }

      const profissional = {
        ...p,
        ativo: p.ativo === 1,
        permissoes
      };
      
      // Não retornar senha
      delete profissional.senha;
      return profissional;
    });
  },

  // Buscar profissional por ID
  findById: (id) => {
    const stmt = db.prepare('SELECT * FROM profissionais WHERE id = ?');
    const profissional = stmt.get(id);
    
    if (!profissional) return null;
    
    let permissoes = {};
    try {
      permissoes = profissional.permissoes ? JSON.parse(profissional.permissoes) : {};
    } catch (e) {
      permissoes = {};
    }

    const result = {
      ...profissional,
      ativo: profissional.ativo === 1,
      permissoes
    };
    
    // Não retornar senha
    delete result.senha;
    return result;
  },

  // Buscar profissional por email
  findByEmail: (email) => {
    const stmt = db.prepare('SELECT * FROM profissionais WHERE email = ?');
    const profissional = stmt.get(email);
    
    if (!profissional) return null;
    
    let permissoes = {};
    try {
      permissoes = profissional.permissoes ? JSON.parse(profissional.permissoes) : {};
    } catch (e) {
      permissoes = {};
    }

    const result = {
      ...profissional,
      ativo: profissional.ativo === 1,
      permissoes
    };
    
    // Não retornar senha
    delete result.senha;
    return result;
  },

  // Criar novo profissional
  create: async (profissionalData) => {
    try {
      const now = new Date().toISOString();
      
      // Hash da senha se fornecida
      let senhaHash = null;
      if (profissionalData.senha) {
        senhaHash = await bcrypt.hash(profissionalData.senha, 10);
      }
      
      // Converter permissões para JSON
      const permissoesJson = profissionalData.permissoes 
        ? JSON.stringify(profissionalData.permissoes)
        : JSON.stringify({});
      
      // Gerar cor se não fornecida
      const colors = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-pink-500', 'bg-yellow-500', 'bg-indigo-500'];
      const countStmt = db.prepare('SELECT COUNT(*) as count FROM profissionais');
      const count = countStmt.get();
      const color = profissionalData.color || colors[count.count % colors.length];
      
      const stmt = db.prepare(`
        INSERT INTO profissionais (
          nome, email, senha, tipo, especialidade, cro, cpf, telefone, color, permissoes, equipeId, ativo, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const result = stmt.run(
        profissionalData.nome,
        profissionalData.email,
        senhaHash,
        profissionalData.tipo || 'dentista',
        profissionalData.especialidade || null,
        profissionalData.cro || null,
        profissionalData.cpf || null,
        profissionalData.telefone || null,
        color,
        permissoesJson,
        profissionalData.equipeId,
        profissionalData.ativo !== undefined ? (profissionalData.ativo ? 1 : 0) : 1,
        now,
        now
      );

      return ProfessionalsService.findById(result.lastInsertRowid);
    } catch (error) {
      console.error('Erro no serviço ao criar profissional:', error);
      console.error('Dados recebidos:', profissionalData);
      throw error;
    }
  },

  // Atualizar profissional
  update: (id, profissionalData) => {
    const now = new Date().toISOString();
    const profissional = ProfessionalsService.findById(id);
    
    if (!profissional) return null;

    const fields = [];
    const values = [];

    Object.keys(profissionalData).forEach(key => {
      if (key !== 'id' && key !== 'createdAt') {
        if (key === 'permissoes') {
          // Converter permissões para JSON
          fields.push(`${key} = ?`);
          values.push(JSON.stringify(profissionalData[key]));
        } else if (key === 'ativo') {
          fields.push(`${key} = ?`);
          values.push(profissionalData[key] ? 1 : 0);
        } else if (key === 'senha') {
          // Senha já deve vir com hash do controller
          fields.push(`${key} = ?`);
          values.push(profissionalData[key]);
        } else {
          fields.push(`${key} = ?`);
          values.push(profissionalData[key] !== undefined ? profissionalData[key] : profissional[key]);
        }
      }
    });

    fields.push('updatedAt = ?');
    values.push(now);
    values.push(id);

    const query = `UPDATE profissionais SET ${fields.join(', ')} WHERE id = ?`;
    const stmt = db.prepare(query);
    stmt.run(...values);

    return ProfessionalsService.findById(id);
  },

  // Inativar profissional (soft delete)
  delete: (id) => {
    const now = new Date().toISOString();
    const stmt = db.prepare('UPDATE profissionais SET ativo = ?, updatedAt = ? WHERE id = ?');
    const result = stmt.run(0, now, id);
    return result.changes > 0;
  },

  // Corrigir profissionais sem equipe
  fixEquipe: (equipeId) => {
    const profissionaisSemEquipe = db.prepare('SELECT * FROM profissionais WHERE equipeId IS NULL').all();
    
    if (profissionaisSemEquipe.length === 0) {
      return {
        corrigidos: 0,
        profissionais: []
      };
    }

    const now = new Date().toISOString();
    const stmt = db.prepare('UPDATE profissionais SET equipeId = ?, updatedAt = ? WHERE equipeId IS NULL');
    const result = stmt.run(equipeId, now);

    return {
      corrigidos: result.changes,
      profissionais: profissionaisSemEquipe.map(p => ({
        id: p.id,
        nome: p.nome,
        email: p.email
      }))
    };
  }
};
