import db from '../config/database.js';

export const EquipesService = {
  // Criar nova equipe
  create: (nome) => {
    const now = new Date().toISOString();
    const stmt = db.prepare(`
      INSERT INTO equipes (nome, createdAt, updatedAt)
      VALUES (?, ?, ?)
    `);
    const result = stmt.run(nome, now, now);
    return EquipesService.findById(result.lastInsertRowid);
  },

  // Buscar equipe por ID
  findById: (id) => {
    const stmt = db.prepare('SELECT * FROM equipes WHERE id = ?');
    return stmt.get(id) || null;
  },

  // Buscar membros da equipe (usuários e profissionais)
  getMembros: (equipeId) => {
    const usuarios = db.prepare('SELECT id, nome, email, role, ativo, createdAt FROM usuarios WHERE equipeId = ?').all(equipeId);
    const profissionais = db.prepare('SELECT id, nome, email, tipo, ativo, createdAt FROM profissionais WHERE equipeId = ? AND ativo = 1').all(equipeId);
    
    return {
      usuarios: usuarios.map(u => ({ ...u, ativo: u.ativo === 1, tipo: 'usuario' })),
      profissionais: profissionais.map(p => ({ ...p, ativo: p.ativo === 1, tipo: 'profissional' }))
    };
  }
};
