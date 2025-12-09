import db from '../config/database.js';

console.log('Iniciando migração para sistema de equipes...');

try {
  // Verificar se a tabela de equipes já existe
  const equipesExists = db.prepare(`
    SELECT name FROM sqlite_master 
    WHERE type='table' AND name='equipes'
  `).get();

  if (!equipesExists) {
    console.log('Criando tabela de equipes...');
    // Criar tabela de equipes
    db.exec(`
      CREATE TABLE IF NOT EXISTS equipes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      )
    `);
  }

  // Verificar se a coluna equipeId já existe nas tabelas
  const usuariosColumns = db.prepare("PRAGMA table_info(usuarios)").all();
  const usuariosHasEquipeId = usuariosColumns.some(col => col.name === 'equipeId');

  if (!usuariosHasEquipeId) {
    console.log('Adicionando coluna equipeId na tabela usuarios...');
    db.exec('ALTER TABLE usuarios ADD COLUMN equipeId INTEGER');
  }

  const profissionaisColumns = db.prepare("PRAGMA table_info(profissionais)").all();
  const profissionaisHasEquipeId = profissionaisColumns.some(col => col.name === 'equipeId');
  const profissionaisHasSenha = profissionaisColumns.some(col => col.name === 'senha');

  if (!profissionaisHasEquipeId) {
    console.log('Adicionando coluna equipeId na tabela profissionais...');
    db.exec('ALTER TABLE profissionais ADD COLUMN equipeId INTEGER');
  }

  if (!profissionaisHasSenha) {
    console.log('Adicionando coluna senha na tabela profissionais...');
    db.exec('ALTER TABLE profissionais ADD COLUMN senha TEXT');
  }

  const pacientesColumns = db.prepare("PRAGMA table_info(pacientes)").all();
  const pacientesHasEquipeId = pacientesColumns.some(col => col.name === 'equipeId');

  if (!pacientesHasEquipeId) {
    console.log('Adicionando coluna equipeId na tabela pacientes...');
    db.exec('ALTER TABLE pacientes ADD COLUMN equipeId INTEGER');
  }

  const agendaColumns = db.prepare("PRAGMA table_info(agenda)").all();
  const agendaHasEquipeId = agendaColumns.some(col => col.name === 'equipeId');

  if (!agendaHasEquipeId) {
    console.log('Adicionando coluna equipeId na tabela agenda...');
    db.exec('ALTER TABLE agenda ADD COLUMN equipeId INTEGER');
  }

  // Criar equipes para usuários existentes que não têm equipe
  console.log('Criando equipes para usuários existentes...');
  const usuariosSemEquipe = db.prepare('SELECT * FROM usuarios WHERE equipeId IS NULL').all();
  
  for (const usuario of usuariosSemEquipe) {
    const now = new Date().toISOString();
    const equipeNome = `${usuario.nome} - Equipe`;
    
    // Criar equipe
    const equipeStmt = db.prepare(`
      INSERT INTO equipes (nome, createdAt, updatedAt)
      VALUES (?, ?, ?)
    `);
    const equipeResult = equipeStmt.run(equipeNome, now, now);
    const equipeId = equipeResult.lastInsertRowid;

    // Atualizar usuário
    db.prepare('UPDATE usuarios SET equipeId = ? WHERE id = ?').run(equipeId, usuario.id);

    // Atualizar pacientes do usuário (assumindo que pacientes sem equipe pertencem ao primeiro usuário)
    db.prepare('UPDATE pacientes SET equipeId = ? WHERE equipeId IS NULL').run(equipeId);

    // Atualizar eventos da agenda
    db.prepare('UPDATE agenda SET equipeId = ? WHERE equipeId IS NULL').run(equipeId);

    // Atualizar profissionais sem equipe (associar à equipe do primeiro usuário)
    db.prepare('UPDATE profissionais SET equipeId = ? WHERE equipeId IS NULL').run(equipeId);

    console.log(`Equipe criada para usuário: ${usuario.nome} (ID: ${usuario.id})`);
  }

  // Associar profissionais sem equipe à primeira equipe disponível
  console.log('Associando profissionais sem equipe...');
  const profissionaisSemEquipe = db.prepare('SELECT * FROM profissionais WHERE equipeId IS NULL').all();
  const primeiraEquipe = db.prepare('SELECT id FROM equipes ORDER BY id ASC LIMIT 1').get();
  
  if (primeiraEquipe && profissionaisSemEquipe.length > 0) {
    db.prepare('UPDATE profissionais SET equipeId = ? WHERE equipeId IS NULL').run(primeiraEquipe.id);
    console.log(`${profissionaisSemEquipe.length} profissional(is) associado(s) à equipe ID: ${primeiraEquipe.id}`);
  }

  // Criar índices se não existirem
  console.log('Criando índices...');
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_equipes_nome ON equipes(nome);
    CREATE INDEX IF NOT EXISTS idx_usuarios_equipeId ON usuarios(equipeId);
    CREATE INDEX IF NOT EXISTS idx_profissionais_equipeId ON profissionais(equipeId);
    CREATE INDEX IF NOT EXISTS idx_pacientes_equipeId ON pacientes(equipeId);
    CREATE INDEX IF NOT EXISTS idx_agenda_equipeId ON agenda(equipeId);
  `);

  console.log('Migração concluída com sucesso!');
} catch (error) {
  console.error('Erro ao executar migração:', error);
  process.exit(1);
}

db.close();
