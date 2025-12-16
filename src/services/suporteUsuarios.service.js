import db from '../config/database.js';

export const SuporteUsuariosService = {
  // Atribuir usuário a um suporte
  atribuirUsuario: (suporteId, usuarioId) => {
    const now = new Date().toISOString();
    
    // Verificar se o suporte existe e é realmente um suporte
    const suporte = db.prepare('SELECT id, role FROM usuarios WHERE id = ? AND role = ?').get(suporteId, 'suporte');
    if (!suporte) {
      throw new Error('Suporte não encontrado');
    }

    // Verificar se o usuário existe
    const usuario = db.prepare('SELECT id FROM usuarios WHERE id = ?').get(usuarioId);
    if (!usuario) {
      throw new Error('Usuário não encontrado');
    }

    // Verificar se já existe a atribuição
    const existing = db.prepare('SELECT * FROM suporte_usuarios WHERE suporteId = ? AND usuarioId = ?').get(suporteId, usuarioId);
    if (existing) {
      throw new Error('Usuário já está atribuído a este suporte');
    }

    const stmt = db.prepare(`
      INSERT INTO suporte_usuarios (suporteId, usuarioId, createdAt, updatedAt)
      VALUES (?, ?, ?, ?)
    `);

    const result = stmt.run(suporteId, usuarioId, now, now);
    return SuporteUsuariosService.findById(result.lastInsertRowid);
  },

  // Remover atribuição de usuário a um suporte
  removerAtribuicao: (suporteId, usuarioId) => {
    const stmt = db.prepare('DELETE FROM suporte_usuarios WHERE suporteId = ? AND usuarioId = ?');
    const result = stmt.run(suporteId, usuarioId);
    return result.changes > 0;
  },

  // Buscar atribuição por ID
  findById: (id) => {
    const stmt = db.prepare('SELECT * FROM suporte_usuarios WHERE id = ?');
    return stmt.get(id) || null;
  },

  // Buscar todos os usuários atribuídos a um suporte
  getUsuariosPorSuporte: (suporteId) => {
    const stmt = db.prepare(`
      SELECT u.id, u.nome, u.email, u.role, u.ativo, su.createdAt as atribuidoEm
      FROM suporte_usuarios su
      INNER JOIN usuarios u ON su.usuarioId = u.id
      WHERE su.suporteId = ?
      ORDER BY u.nome ASC
    `);
    const usuarios = stmt.all(suporteId);
    return usuarios.map(u => ({
      ...u,
      ativo: u.ativo === 1
    }));
  },

  // Buscar todos os suportes atribuídos a um usuário
  getSuportesPorUsuario: (usuarioId) => {
    const stmt = db.prepare(`
      SELECT u.id, u.nome, u.email, u.role, u.ativo, su.createdAt as atribuidoEm
      FROM suporte_usuarios su
      INNER JOIN usuarios u ON su.suporteId = u.id
      WHERE su.usuarioId = ?
      ORDER BY u.nome ASC
    `);
    const suportes = stmt.all(usuarioId);
    return suportes.map(s => ({
      ...s,
      ativo: s.ativo === 1
    }));
  },

  // Buscar suporte atribuído a um usuário (retorna o primeiro ou null)
  getSuporteDoUsuario: (usuarioId) => {
    const stmt = db.prepare(`
      SELECT u.id, u.nome, u.email, u.role, u.ativo, su.createdAt as atribuidoEm
      FROM suporte_usuarios su
      INNER JOIN usuarios u ON su.suporteId = u.id
      WHERE su.usuarioId = ? AND u.ativo = 1
      ORDER BY su.createdAt ASC
      LIMIT 1
    `);
    const suporte = stmt.get(usuarioId);
    return suporte ? {
      ...suporte,
      ativo: suporte.ativo === 1
    } : null;
  },

  // Listar todas as atribuições
  getAll: () => {
    const stmt = db.prepare(`
      SELECT 
        su.id,
        su.suporteId,
        su.usuarioId,
        s.nome as suporteNome,
        s.email as suporteEmail,
        u.nome as usuarioNome,
        u.email as usuarioEmail,
        su.createdAt,
        su.updatedAt
      FROM suporte_usuarios su
      INNER JOIN usuarios s ON su.suporteId = s.id
      INNER JOIN usuarios u ON su.usuarioId = u.id
      ORDER BY s.nome ASC, u.nome ASC
    `);
    return stmt.all();
  }
};

