import db from '../config/database.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { EquipesService } from './equipes.service.js';

const JWT_SECRET = process.env.JWT_SECRET || 'sua-chave-secreta-super-segura-aqui';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export const AuthService = {
  // Registrar novo usuário
  register: async (userData) => {
    const { nome, email, senha, role = 'user' } = userData;

    // Verificar se email já existe (em usuários ou profissionais)
    const existingUser = db.prepare('SELECT * FROM usuarios WHERE email = ?').get(email);
    const existingProfissional = db.prepare('SELECT * FROM profissionais WHERE email = ?').get(email);
    
    if (existingUser || existingProfissional) {
      throw new Error('Email já cadastrado');
    }

    // Hash da senha
    const senhaHash = await bcrypt.hash(senha, 10);
    const now = new Date().toISOString();

    // Criar equipe para o usuário
    const equipe = EquipesService.create(`${nome} - Equipe`);
    const equipeId = equipe.id;

    // Inserir usuário
    const stmt = db.prepare(`
      INSERT INTO usuarios (nome, email, senha, role, equipeId, ativo, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(nome, email, senhaHash, role, equipeId, 1, now, now);
    const userId = result.lastInsertRowid;

    // Buscar usuário criado (sem senha)
    const newUser = db.prepare('SELECT id, nome, email, role, equipeId, ativo, createdAt FROM usuarios WHERE id = ?').get(userId);

    // Gerar token
    const token = jwt.sign(
      { id: newUser.id, email: newUser.email, role: newUser.role, equipeId: newUser.equipeId, tipo: 'usuario' },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return {
      user: newUser,
      token
    };
  },

  // Login
  login: async (email, senha) => {
    // Primeiro, tentar buscar como usuário
    let user = db.prepare('SELECT * FROM usuarios WHERE email = ?').get(email);
    let tipo = 'usuario';
    
    // Se não encontrou como usuário, tentar como profissional
    if (!user) {
      user = db.prepare('SELECT * FROM profissionais WHERE email = ?').get(email);
      tipo = 'profissional';
    }
    
    if (!user) {
      throw new Error('Email ou senha inválidos');
    }

    if (user.ativo === 0) {
      throw new Error('Usuário inativo');
    }

    // Verificar senha
    let senhaValida = false;
    if (tipo === 'usuario') {
      senhaValida = await bcrypt.compare(senha, user.senha);
    } else {
      // Para profissionais, verificar se tem senha cadastrada
      if (!user.senha) {
        // Retornar erro especial indicando que precisa definir senha
        const error = new Error('Profissional não possui senha cadastrada. Por favor, defina uma senha para continuar.');
        error.code = 'SENHA_NAO_DEFINIDA';
        error.email = email;
        throw error;
      }
      senhaValida = await bcrypt.compare(senha, user.senha);
    }

    if (!senhaValida) {
      throw new Error('Email ou senha inválidos');
    }

    // Atualizar updatedAt
    const now = new Date().toISOString();
    if (tipo === 'usuario') {
      db.prepare('UPDATE usuarios SET updatedAt = ? WHERE id = ?').run(now, user.id);
    } else {
      db.prepare('UPDATE profissionais SET updatedAt = ? WHERE id = ?').run(now, user.id);
    }

    // Preparar dados do usuário para o token
    const userData = tipo === 'usuario' 
      ? { id: user.id, email: user.email, role: user.role, equipeId: user.equipeId, tipo: 'usuario', nome: user.nome }
      : { id: user.id, email: user.email, role: 'profissional', equipeId: user.equipeId, tipo: 'profissional', nome: user.nome };

    // Gerar token
    const token = jwt.sign(userData, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    // Retornar usuário (sem senha)
    const { senha: _, ...userWithoutPassword } = user;
    const userResponse = tipo === 'usuario'
      ? { ...userWithoutPassword, tipo: 'usuario' }
      : { ...userWithoutPassword, tipo: 'profissional', role: 'profissional' };

    return {
      user: userResponse,
      token
    };
  },

  // Verificar token
  verifyToken: (token) => {
    try {
      return jwt.verify(token, JWT_SECRET);
    } catch (error) {
      throw new Error('Token inválido ou expirado');
    }
  },

  // Buscar usuário por ID (pode ser usuário ou profissional)
  findById: (id, tipo = 'usuario') => {
    if (tipo === 'profissional') {
      const profissional = db.prepare('SELECT id, nome, email, tipo, equipeId, ativo, createdAt FROM profissionais WHERE id = ?').get(id);
      return profissional ? { ...profissional, role: 'profissional', tipo: 'profissional' } : null;
    }
    const user = db.prepare('SELECT id, nome, email, role, equipeId, ativo, createdAt FROM usuarios WHERE id = ?').get(id);
    return user ? { ...user, tipo: 'usuario' } : null;
  },
  
  // Buscar profissional por ID (para obter nome)
  findProfissionalById: (id) => {
    const profissional = db.prepare('SELECT id, nome, email, equipeId FROM profissionais WHERE id = ?').get(id);
    return profissional || null;
  },

  // Buscar usuário por email (pode ser usuário ou profissional)
  findByEmail: (email) => {
    const user = db.prepare('SELECT id, nome, email, role, equipeId, ativo, createdAt FROM usuarios WHERE email = ?').get(email);
    if (user) {
      return { ...user, tipo: 'usuario' };
    }
    const profissional = db.prepare('SELECT id, nome, email, tipo, equipeId, ativo, createdAt FROM profissionais WHERE email = ?').get(email);
    if (profissional) {
      return { ...profissional, role: 'profissional', tipo: 'profissional' };
    }
    return null;
  },

  // Verificar se profissional precisa definir senha
  verificarSenhaProfissional: async (email) => {
    const profissional = db.prepare('SELECT id, nome, email, senha, equipeId, ativo FROM profissionais WHERE email = ?').get(email);
    if (!profissional) {
      throw new Error('Profissional não encontrado');
    }
    return {
      precisaDefinirSenha: !profissional.senha,
      profissional: {
        id: profissional.id,
        nome: profissional.nome,
        email: profissional.email,
        equipeId: profissional.equipeId,
        ativo: profissional.ativo
      }
    };
  },

  // Definir senha para profissional
  definirSenhaProfissional: async (email, senha) => {
    const profissional = db.prepare('SELECT id, senha, ativo FROM profissionais WHERE email = ?').get(email);
    
    if (!profissional) {
      throw new Error('Profissional não encontrado');
    }

    if (profissional.ativo === 0) {
      throw new Error('Profissional inativo');
    }

    // Hash da senha
    const senhaHash = await bcrypt.hash(senha, 10);
    const now = new Date().toISOString();

    // Atualizar senha
    db.prepare('UPDATE profissionais SET senha = ?, updatedAt = ? WHERE email = ?').run(senhaHash, now, email);

    // Buscar profissional atualizado
    const profissionalAtualizado = db.prepare('SELECT id, nome, email, tipo, equipeId, ativo, createdAt FROM profissionais WHERE email = ?').get(email);
    
    return {
      ...profissionalAtualizado,
      role: 'profissional',
      tipo: 'profissional'
    };
  },

  // Listar todos os usuários (apenas para admin)
  findAllUsers: (filters = {}) => {
    let query = 'SELECT id, nome, email, role, equipeId, ativo, createdAt, updatedAt FROM usuarios WHERE 1=1';
    const params = [];

    if (filters.role) {
      query += ' AND role = ?';
      params.push(filters.role);
    }

    if (filters.ativo !== undefined) {
      query += ' AND ativo = ?';
      params.push(filters.ativo ? 1 : 0);
    }

    if (filters.busca) {
      query += ' AND (nome LIKE ? OR email LIKE ?)';
      const searchTerm = `%${filters.busca}%`;
      params.push(searchTerm, searchTerm);
    }

    query += ' ORDER BY createdAt DESC';

    const stmt = db.prepare(query);
    const usuarios = stmt.all(...params);
    
    return usuarios.map(u => ({
      ...u,
      ativo: u.ativo === 1,
      tipo: 'usuario'
    }));
  },

  // Atualizar usuário
  updateUser: async (id, userData) => {
    const now = new Date().toISOString();
    const user = AuthService.findById(id, 'usuario');
    
    if (!user) {
      throw new Error('Usuário não encontrado');
    }

    // Verificar se email está sendo alterado e se já existe
    if (userData.email && userData.email !== user.email) {
      const existingUser = db.prepare('SELECT * FROM usuarios WHERE email = ? AND id != ?').get(userData.email, id);
      const existingProfissional = db.prepare('SELECT * FROM profissionais WHERE email = ?').get(userData.email);
      
      if (existingUser || existingProfissional) {
        throw new Error('E-mail já cadastrado');
      }
    }

    const fields = [];
    const values = [];

    if (userData.nome !== undefined) {
      fields.push('nome = ?');
      values.push(userData.nome.trim());
    }

    if (userData.email !== undefined) {
      fields.push('email = ?');
      values.push(userData.email.trim().toLowerCase());
    }

    if (userData.role !== undefined) {
      fields.push('role = ?');
      values.push(userData.role);
    }

    if (userData.ativo !== undefined) {
      fields.push('ativo = ?');
      values.push(userData.ativo ? 1 : 0);
    }

    if (userData.senha) {
      const senhaHash = await bcrypt.hash(userData.senha, 10);
      fields.push('senha = ?');
      values.push(senhaHash);
    }

    fields.push('updatedAt = ?');
    values.push(now);
    values.push(id);

    const query = `UPDATE usuarios SET ${fields.join(', ')} WHERE id = ?`;
    const stmt = db.prepare(query);
    stmt.run(...values);

    return AuthService.findById(id, 'usuario');
  },

  // Deletar/Inativar usuário
  deleteUser: (id) => {
    const now = new Date().toISOString();
    const user = AuthService.findById(id, 'usuario');
    
    if (!user) {
      throw new Error('Usuário não encontrado');
    }

    // Soft delete - apenas inativar
    const stmt = db.prepare('UPDATE usuarios SET ativo = 0, updatedAt = ? WHERE id = ?');
    const result = stmt.run(now, id);
    
    return result.changes > 0;
  }
};
