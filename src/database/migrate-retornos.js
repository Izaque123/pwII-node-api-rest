import db from '../config/database.js';

console.log('Migrando retornos existentes para tabela separada...');

try {
  // Verificar se a tabela retornos já existe
  const retornosExists = db.prepare(`
    SELECT name FROM sqlite_master 
    WHERE type='table' AND name='retornos'
  `).get();

  if (!retornosExists) {
    console.log('Criando tabela de retornos...');
    db.exec(`
      CREATE TABLE IF NOT EXISTS retornos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        agendaId INTEGER NOT NULL,
        pacienteId INTEGER,
        pacienteNome TEXT NOT NULL,
        dataUltimaConsulta TEXT NOT NULL,
        dataRetorno TEXT NOT NULL,
        dentista TEXT,
        motivo TEXT,
        status TEXT DEFAULT 'pendente',
        agendado INTEGER DEFAULT 0,
        observacoes TEXT,
        equipeId INTEGER,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL,
        FOREIGN KEY (agendaId) REFERENCES agenda(id) ON DELETE CASCADE,
        FOREIGN KEY (pacienteId) REFERENCES pacientes(id),
        FOREIGN KEY (equipeId) REFERENCES equipes(id)
      )
    `);

    // Criar índices
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_retornos_agendaId ON retornos(agendaId);
      CREATE INDEX IF NOT EXISTS idx_retornos_pacienteId ON retornos(pacienteId);
      CREATE INDEX IF NOT EXISTS idx_retornos_dataRetorno ON retornos(dataRetorno);
      CREATE INDEX IF NOT EXISTS idx_retornos_status ON retornos(status);
      CREATE INDEX IF NOT EXISTS idx_retornos_equipeId ON retornos(equipeId);
    `);
  }

  // Buscar eventos da agenda que têm retorno mas não têm registro na tabela retornos
  const eventosComRetorno = db.prepare(`
    SELECT a.*, 
           (SELECT COUNT(*) FROM retornos WHERE agendaId = a.id) as temRetorno
    FROM agenda a
    WHERE a.retornoEm IS NOT NULL 
      AND a.retornoEm != '' 
      AND CAST(a.retornoEm AS INTEGER) > 0
      AND a.motivoRetorno IS NOT NULL
      AND a.motivoRetorno != ''
  `).all();

  console.log(`Encontrados ${eventosComRetorno.length} eventos com retorno`);

  let criados = 0;
  const now = new Date().toISOString();

  for (const evento of eventosComRetorno) {
    // Verificar se já existe retorno para este evento
    if (evento.temRetorno > 0) {
      continue;
    }

    try {
      // Buscar paciente pelo nome
      const pacienteStmt = db.prepare('SELECT id FROM pacientes WHERE nome = ? AND equipeId = ? LIMIT 1');
      const paciente = pacienteStmt.get(evento.patient, evento.equipeId);

      // Calcular data de retorno
      const dataUltimaConsulta = new Date(evento.date);
      const diasParaRetorno = parseInt(evento.retornoEm) || 0;
      const dataRetorno = new Date(dataUltimaConsulta);
      dataRetorno.setDate(dataRetorno.getDate() + diasParaRetorno);

      // Criar registro de retorno
      const stmt = db.prepare(`
        INSERT INTO retornos (
          agendaId, pacienteId, pacienteNome, dataUltimaConsulta, dataRetorno,
          dentista, motivo, status, agendado, equipeId, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      stmt.run(
        evento.id,
        paciente?.id || null,
        evento.patient || evento.title || 'Paciente',
        evento.date,
        dataRetorno.toISOString().split('T')[0],
        evento.dentista || null,
        evento.motivoRetorno,
        'pendente',
        0,
        evento.equipeId,
        now,
        now
      );

      criados++;
    } catch (error) {
      console.error(`Erro ao criar retorno para evento ${evento.id}:`, error.message);
    }
  }

  console.log(`Migração concluída! ${criados} retorno(s) criado(s).`);
} catch (error) {
  console.error('Erro ao executar migração:', error);
  process.exit(1);
}

db.close();
