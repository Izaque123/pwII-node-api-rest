import { execSync } from 'child_process';

console.log('Instalando dependências...');

try {
  console.log('Instalando bcryptjs...');
  execSync('npm install bcryptjs@^2.4.3 --save', { stdio: 'inherit' });
  
  console.log('Instalando jsonwebtoken...');
  execSync('npm install jsonwebtoken@^9.0.2 --save', { stdio: 'inherit' });
  
  console.log('✅ Dependências instaladas com sucesso!');
} catch (error) {
  console.error('❌ Erro ao instalar dependências:', error.message);
  process.exit(1);
}
