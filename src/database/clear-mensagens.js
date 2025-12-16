import db from '../config/database.js';

try {
  console.log('Iniciando limpeza de mensagens...');
  
  // Contar mensagens antes de apagar
  const countBefore = db.prepare('SELECT COUNT(*) as count FROM mensagens').get();
  console.log(`Total de mensagens no banco: ${countBefore.count}`);
  
  if (countBefore.count === 0) {
    console.log('Nenhuma mensagem encontrada no banco.');
    db.close();
    process.exit(0);
  }
  
  // Apagar todas as mensagens
  const stmt = db.prepare('DELETE FROM mensagens');
  const result = stmt.run();
  
  console.log(`✓ ${result.changes} mensagem(ns) apagada(s) com sucesso!`);
  console.log('Limpeza concluída.');
  
} catch (error) {
  console.error('Erro ao apagar mensagens:', error);
  process.exit(1);
} finally {
  db.close();
}

