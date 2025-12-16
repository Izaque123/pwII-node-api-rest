import db from '../config/database.js';
import bcrypt from 'bcryptjs';
import { EquipesService } from '../services/equipes.service.js';
import readline from 'readline';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const question = (query) => new Promise((resolve) => rl.question(query, resolve));

const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const createAdmin = async () => {
  try {
    console.log('\n=== Cadastro de Administrador ===\n');

    // Solicitar dados
    const nome = await question('Nome completo: ');
    if (!nome || !nome.trim()) {
      console.error('❌ Nome é obrigatório!');
      rl.close();
      process.exit(1);
    }

    const email = await question('E-mail: ');
    if (!email || !email.trim()) {
      console.error('❌ E-mail é obrigatório!');
      rl.close();
      process.exit(1);
    }

    if (!validateEmail(email)) {
      console.error('❌ E-mail inválido!');
      rl.close();
      process.exit(1);
    }

    // Verificar se email já existe
    const existingUser = db.prepare('SELECT * FROM usuarios WHERE email = ?').get(email);
    const existingProfissional = db.prepare('SELECT * FROM profissionais WHERE email = ?').get(email);
    
    if (existingUser || existingProfissional) {
      console.error('❌ E-mail já cadastrado!');
      rl.close();
      process.exit(1);
    }

    const senha = await question('Senha (mínimo 6 caracteres): ');
    if (!senha || senha.length < 6) {
      console.error('❌ Senha deve ter no mínimo 6 caracteres!');
      rl.close();
      process.exit(1);
    }

    const confirmarSenha = await question('Confirmar senha: ');
    if (senha !== confirmarSenha) {
      console.error('❌ As senhas não coincidem!');
      rl.close();
      process.exit(1);
    }

    console.log('\n⏳ Criando administrador...\n');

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

    rl.close();
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Erro ao criar administrador:', error.message);
    console.error(error.stack);
    rl.close();
    process.exit(1);
  }
};

// Executar
createAdmin();

