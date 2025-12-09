import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Caminho do banco de dados
const dbPath = path.join(__dirname, '../../database.sqlite');
const db = new Database(dbPath);

console.log('Corrigindo profissionais sem equipe...');
console.log(`Banco de dados: ${dbPath}`);

try {
  // Buscar profissionais sem equipe
  const profissionaisSemEquipe = db.prepare('SELECT * FROM profissionais WHERE equipeId IS NULL').all();
  
  console.log(`Total de profissionais sem equipe: ${profissionaisSemEquipe.length}`);
  
  if (profissionaisSemEquipe.length === 0) {
    console.log('Nenhum profissional sem equipe encontrado.');
    db.close();
    process.exit(0);
  }

  console.log(`\nEncontrados ${profissionaisSemEquipe.length} profissional(is) sem equipe:`);
  profissionaisSemEquipe.forEach(p => {
    console.log(`  - ${p.nome} (ID: ${p.id}, Email: ${p.email})`);
  });

  // Buscar a primeira equipe disponível (ou criar uma se não existir)
  let primeiraEquipe = db.prepare('SELECT id, nome FROM equipes ORDER BY id ASC LIMIT 1').get();
  
  if (!primeiraEquipe) {
    console.log('\nNenhuma equipe encontrada. Criando equipe padrão...');
    const now = new Date().toISOString();
    const equipeStmt = db.prepare(`
      INSERT INTO equipes (nome, createdAt, updatedAt)
      VALUES (?, ?, ?)
    `);
    const result = equipeStmt.run('Equipe Padrão', now, now);
    primeiraEquipe = { id: result.lastInsertRowid, nome: 'Equipe Padrão' };
    console.log(`Equipe padrão criada com ID: ${primeiraEquipe.id}`);
  } else {
    console.log(`\nUsando equipe existente: "${primeiraEquipe.nome}" (ID: ${primeiraEquipe.id})`);
  }

  // Associar profissionais à equipe
  const updateStmt = db.prepare('UPDATE profissionais SET equipeId = ? WHERE equipeId IS NULL');
  const result = updateStmt.run(primeiraEquipe.id);
  
  console.log(`\n✓ ${result.changes} profissional(is) associado(s) à equipe "${primeiraEquipe.nome}" (ID: ${primeiraEquipe.id})`);
  console.log('Correção concluída com sucesso!');
  
} catch (error) {
  console.error('Erro ao corrigir profissionais:', error);
  console.error(error.stack);
  process.exit(1);
} finally {
  db.close();
}
