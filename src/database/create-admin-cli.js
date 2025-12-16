import db from '../config/database.js';
import bcrypt from 'bcryptjs';
import { EquipesService } from '../services/equipes.service.js';

const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const createAdmin = async (nome, email, senha) => {
  try {
    // Validações
    if (!nome || !nome.trim()) {
      throw new Error('Nome é obrigatório');
    }

    if (!email || !email.trim()) {
      throw new Error('E-mail é obrigatório');
    }

    if (!validateEmail(email)) {
      throw new Error('E-mail inválido');
    }

    if (!senha || senha.length < 6) {
      throw new Error('Senha deve ter no mínimo 6 caracteres');
    }

    // Verificar se email já existe
    const existingUser = db.prepare('SELECT * FROM usuarios WHERE email = ?').get(email);
    const existingProfissional = db.prepare('SELECT * FROM profissionais WHERE email = ?').get(email);
    
    if (existingUser || existingProfissional) {
      throw new Error('E-mail já cadastrado');
    }

    console.log('⏳ Criando administrador...\n');

    // Hash da senha
    const senhaHash = await bcrypt.hash(senha, 10);
    const now = new Date().toISOString();

    // Criar equipe para o administrador
    const equipe = EquipesService.create(`${nome} - Equipe`);
    const equipeId = equipe.id;

    // Inserir usuário com role 'admin'
    const stmt = db.prepare(`
      INSERT INTO usuarios (nome, email, senha, role, equipeId, ativo, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(nome.trim(), email.trim().toLowerCase(), senhaHash, 'admin', equipeId, 1, now, now);
    const userId = result.lastInsertRowid;

    // Buscar usuário criado
    const newUser = db.prepare('SELECT id, nome, email, role, equipeId, ativo, createdAt FROM usuarios WHERE id = ?').get(userId);

    console.log('✅ Administrador criado com sucesso!\n');
    console.log('📋 Dados do administrador:');
    console.log(`   ID: ${newUser.id}`);
    console.log(`   Nome: ${newUser.nome}`);
    console.log(`   E-mail: ${newUser.email}`);
    console.log(`   Role: ${newUser.role}`);
    console.log(`   Equipe ID: ${newUser.equipeId}`);
    console.log(`   Status: ${newUser.ativo === 1 ? 'Ativo' : 'Inativo'}`);
    console.log(`   Criado em: ${newUser.createdAt}\n`);

    return newUser;
  } catch (error) {
    console.error('❌ Erro ao criar administrador:', error.message);
    throw error;
  }
};

// Verificar argumentos da linha de comando
const args = process.argv.slice(2);

if (args.length === 0) {
  console.log('Uso: node create-admin-cli.js <nome> <email> <senha>');
  console.log('\nExemplo:');
  console.log('  node create-admin-cli.js "João Silva" joao@exemplo.com senha123');
  process.exit(1);
}

if (args.length < 3) {
  console.error('❌ Erro: Todos os parâmetros são obrigatórios (nome, email, senha)');
  process.exit(1);
}

const [nome, email, senha] = args;

createAdmin(nome, email, senha)
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    process.exit(1);
  });

