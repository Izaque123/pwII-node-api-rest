import db from '../config/database.js';

export const MensagensService = {
  // Criar nova mensagem
  create: (mensagemData) => {
    try {
      const now = new Date().toISOString();
      
      const stmt = db.prepare(`
        INSERT INTO mensagens (
          remetenteId, remetenteTipo, remetenteNome,
          destinatarioId, destinatarioTipo,
          mensagem, lida, mensagemOriginalId, equipeId, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const result = stmt.run(
        mensagemData.remetenteId,
        mensagemData.remetenteTipo,
        mensagemData.remetenteNome,
        mensagemData.destinatarioId || null,
        mensagemData.destinatarioTipo || null,
        mensagemData.mensagem,
        mensagemData.lida || 0,
        mensagemData.mensagemOriginalId || null,
        mensagemData.equipeId,
        now,
        now
      );

      return MensagensService.findById(result.lastInsertRowid);
    } catch (error) {
      console.error('Erro no serviço ao criar mensagem:', error);
      throw error;
    }
  },

  // Buscar mensagem por ID
  findById: (id) => {
    const stmt = db.prepare('SELECT * FROM mensagens WHERE id = ?');
    const mensagem = stmt.get(id);
    
    if (!mensagem) return null;
    
    return {
      ...mensagem,
      lida: mensagem.lida === 1
    };
  },

  // Buscar mensagens recebidas por usuário de suporte (apenas originais)
  findReceivedBySuporte: (suporteId, equipeId = null) => {
    return MensagensService.findReceivedBySuporteOriginal(suporteId, equipeId);
  },

  // Buscar mensagens não lidas por usuário de suporte (apenas originais)
  findUnreadBySuporte: (suporteId, equipeId = null) => {
    let query = `
      SELECT * FROM mensagens 
      WHERE destinatarioId = ? 
        AND destinatarioTipo = 'suporte'
        AND lida = 0
        AND mensagemOriginalId IS NULL
    `;
    const params = [suporteId];

    if (equipeId) {
      query += ' AND equipeId = ?';
      params.push(equipeId);
    }

    query += ' ORDER BY createdAt DESC';

    const stmt = db.prepare(query);
    const mensagens = stmt.all(...params);
    
    return mensagens.map(m => ({
      ...m,
      lida: m.lida === 1
    }));
  },

  // Buscar mensagens enviadas por um usuário
  findSentByUser: (userId, userTipo, equipeId = null) => {
    let query = `
      SELECT * FROM mensagens 
      WHERE remetenteId = ? AND remetenteTipo = ?
    `;
    const params = [userId, userTipo];

    if (equipeId) {
      query += ' AND equipeId = ?';
      params.push(equipeId);
    }

    query += ' ORDER BY createdAt DESC';

    const stmt = db.prepare(query);
    const mensagens = stmt.all(...params);
    
    return mensagens.map(m => ({
      ...m,
      lida: m.lida === 1
    }));
  },

  // Marcar mensagem como lida
  markAsRead: (id) => {
    const now = new Date().toISOString();
    const stmt = db.prepare('UPDATE mensagens SET lida = 1, updatedAt = ? WHERE id = ?');
    const result = stmt.run(now, id);
    return result.changes > 0;
  },

  // Marcar múltiplas mensagens como lidas
  markMultipleAsRead: (ids) => {
    if (!ids || ids.length === 0) return 0;
    
    const now = new Date().toISOString();
    const placeholders = ids.map(() => '?').join(',');
    const stmt = db.prepare(`
      UPDATE mensagens 
      SET lida = 1, updatedAt = ? 
      WHERE id IN (${placeholders})
    `);
    const result = stmt.run(now, ...ids);
    return result.changes;
  },

  // Contar mensagens não lidas
  countUnread: (suporteId, equipeId = null) => {
    let query = `
      SELECT COUNT(*) as count FROM mensagens 
      WHERE destinatarioId = ? 
        AND destinatarioTipo = 'suporte'
        AND lida = 0
        AND mensagemOriginalId IS NULL
    `;
    const params = [suporteId];

    if (equipeId) {
      query += ' AND equipeId = ?';
      params.push(equipeId);
    }

    const stmt = db.prepare(query);
    const result = stmt.get(...params);
    return result.count || 0;
  },

  // Buscar thread de mensagens (mensagem original + respostas)
  findThread: (mensagemOriginalId) => {
    // Buscar mensagem original
    const mensagemOriginal = MensagensService.findById(mensagemOriginalId);
    if (!mensagemOriginal) return null;

    // Buscar todas as respostas
    const stmt = db.prepare(`
      SELECT * FROM mensagens 
      WHERE mensagemOriginalId = ?
      ORDER BY createdAt ASC
    `);
    const respostas = stmt.all(mensagemOriginalId);

    return {
      original: mensagemOriginal,
      respostas: respostas.map(m => ({
        ...m,
        lida: m.lida === 1
      }))
    };
  },

  // Buscar mensagens recebidas (apenas originais, sem respostas)
  findReceivedBySuporteOriginal: (suporteId, equipeId = null) => {
    let query = `
      SELECT * FROM mensagens 
      WHERE destinatarioId = ? 
        AND destinatarioTipo = 'suporte'
        AND mensagemOriginalId IS NULL
    `;
    const params = [suporteId];

    if (equipeId) {
      query += ' AND equipeId = ?';
      params.push(equipeId);
    }

    query += ' ORDER BY createdAt DESC';

    const stmt = db.prepare(query);
    const mensagens = stmt.all(...params);
    
    return mensagens.map(m => ({
      ...m,
      lida: m.lida === 1
    }));
  }
};

