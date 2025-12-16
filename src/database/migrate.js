import db from '../config/database.js';

console.log('Iniciando migrações...');

try {
  db.exec(`
    CREATE TABLE IF NOT EXISTS equipes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      senha TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      equipeId INTEGER,
      ativo INTEGER DEFAULT 1,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (equipeId) REFERENCES equipes(id)
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS profissionais (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      senha TEXT,
      tipo TEXT NOT NULL DEFAULT 'dentista',
      especialidade TEXT,
      cro TEXT,
      cpf TEXT,
      telefone TEXT,
      color TEXT DEFAULT 'bg-blue-500',
      permissoes TEXT,
      equipeId INTEGER,
      ativo INTEGER DEFAULT 1,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (equipeId) REFERENCES equipes(id)
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS pacientes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      celular TEXT,
      telefone TEXT,
      lembretesAutomaticos TEXT DEFAULT 'whatsapp',
      email TEXT,
      telefoneFixo TEXT,
      comoConheceu TEXT,
      profissao TEXT,
      genero TEXT,
      pacienteEstrangeiro INTEGER DEFAULT 0,
      dataNascimento TEXT,
      cpf TEXT UNIQUE,
      rg TEXT,
      observacoes TEXT,
      foto TEXT,
      status TEXT DEFAULT 'ativo',
      dataCadastro TEXT NOT NULL,
      equipeId INTEGER,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (equipeId) REFERENCES equipes(id)
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS agenda (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      patient TEXT,
      start TEXT NOT NULL,
      end TEXT NOT NULL,
      date TEXT NOT NULL,
      type TEXT DEFAULT 'consulta',
      color TEXT,
      etiqueta TEXT,
      status TEXT DEFAULT 'agendado',
      dentista TEXT,
      observacoes TEXT,
      enviarConfirmacao INTEGER DEFAULT 1,
      retornoEm TEXT,
      motivoRetorno TEXT,
      equipeId INTEGER,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (equipeId) REFERENCES equipes(id)
    )
  `);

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

  db.exec(`
    CREATE TABLE IF NOT EXISTS mensagens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      remetenteId INTEGER NOT NULL,
      remetenteTipo TEXT NOT NULL,
      remetenteNome TEXT NOT NULL,
      destinatarioId INTEGER,
      destinatarioTipo TEXT,
      mensagem TEXT NOT NULL,
      lida INTEGER DEFAULT 0,
      mensagemOriginalId INTEGER,
      equipeId INTEGER,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (equipeId) REFERENCES equipes(id),
      FOREIGN KEY (mensagemOriginalId) REFERENCES mensagens(id) ON DELETE CASCADE
    )
  `);

  // Adicionar coluna mensagemOriginalId se não existir (para migrações antigas)
  try {
    db.exec(`ALTER TABLE mensagens ADD COLUMN mensagemOriginalId INTEGER REFERENCES mensagens(id) ON DELETE CASCADE`);
  } catch (error) {
    // Coluna já existe, ignorar erro
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS suporte_usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      suporteId INTEGER NOT NULL,
      usuarioId INTEGER NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (suporteId) REFERENCES usuarios(id) ON DELETE CASCADE,
      FOREIGN KEY (usuarioId) REFERENCES usuarios(id) ON DELETE CASCADE,
      UNIQUE(suporteId, usuarioId)
    )
  `);

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_equipes_nome ON equipes(nome);
    CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios(email);
    CREATE INDEX IF NOT EXISTS idx_usuarios_equipeId ON usuarios(equipeId);
    CREATE INDEX IF NOT EXISTS idx_profissionais_email ON profissionais(email);
    CREATE INDEX IF NOT EXISTS idx_profissionais_tipo ON profissionais(tipo);
    CREATE INDEX IF NOT EXISTS idx_profissionais_ativo ON profissionais(ativo);
    CREATE INDEX IF NOT EXISTS idx_profissionais_equipeId ON profissionais(equipeId);
    CREATE INDEX IF NOT EXISTS idx_pacientes_nome ON pacientes(nome);
    CREATE INDEX IF NOT EXISTS idx_pacientes_cpf ON pacientes(cpf);
    CREATE INDEX IF NOT EXISTS idx_pacientes_status ON pacientes(status);
    CREATE INDEX IF NOT EXISTS idx_pacientes_equipeId ON pacientes(equipeId);
    CREATE INDEX IF NOT EXISTS idx_agenda_date ON agenda(date);
    CREATE INDEX IF NOT EXISTS idx_agenda_dentista ON agenda(dentista);
    CREATE INDEX IF NOT EXISTS idx_agenda_type ON agenda(type);
    CREATE INDEX IF NOT EXISTS idx_agenda_status ON agenda(status);
    CREATE INDEX IF NOT EXISTS idx_agenda_equipeId ON agenda(equipeId);
    CREATE INDEX IF NOT EXISTS idx_retornos_agendaId ON retornos(agendaId);
    CREATE INDEX IF NOT EXISTS idx_retornos_pacienteId ON retornos(pacienteId);
    CREATE INDEX IF NOT EXISTS idx_retornos_dataRetorno ON retornos(dataRetorno);
    CREATE INDEX IF NOT EXISTS idx_retornos_status ON retornos(status);
    CREATE INDEX IF NOT EXISTS idx_retornos_equipeId ON retornos(equipeId);
    CREATE INDEX IF NOT EXISTS idx_mensagens_remetenteId ON mensagens(remetenteId);
    CREATE INDEX IF NOT EXISTS idx_mensagens_destinatarioId ON mensagens(destinatarioId);
    CREATE INDEX IF NOT EXISTS idx_mensagens_lida ON mensagens(lida);
    CREATE INDEX IF NOT EXISTS idx_mensagens_equipeId ON mensagens(equipeId);
    CREATE INDEX IF NOT EXISTS idx_mensagens_createdAt ON mensagens(createdAt);
    CREATE INDEX IF NOT EXISTS idx_mensagens_mensagemOriginalId ON mensagens(mensagemOriginalId);
    CREATE INDEX IF NOT EXISTS idx_suporte_usuarios_suporteId ON suporte_usuarios(suporteId);
    CREATE INDEX IF NOT EXISTS idx_suporte_usuarios_usuarioId ON suporte_usuarios(usuarioId);
  `);

  console.log('Migrações executadas com sucesso!');
  console.log('Tabelas criadas: equipes, usuarios, profissionais, pacientes, agenda, retornos, mensagens, suporte_usuarios');
} catch (error) {
  console.error('Erro ao executar migrações:', error);
  process.exit(1);
}

db.close();