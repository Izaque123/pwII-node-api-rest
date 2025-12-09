import db from '../config/database.js';

/**
 * Script para recalcular todas as datas de retorno baseadas no campo retornoEm da agenda
 */
try {
  console.log('Iniciando correção de datas de retorno...');

  // Buscar todos os retornos que têm um agendaId associado
  const retornos = db.prepare(`
    SELECT r.id, r.agendaId, r.dataUltimaConsulta, r.dataRetorno, a.date, a.retornoEm
    FROM retornos r
    INNER JOIN agenda a ON r.agendaId = a.id
    WHERE a.retornoEm IS NOT NULL 
      AND a.retornoEm != ''
      AND CAST(a.retornoEm AS INTEGER) > 0
  `).all();

  console.log(`Encontrados ${retornos.length} retornos para verificar...`);

  let atualizados = 0;
  let semMudanca = 0;

  for (const retorno of retornos) {
    try {
      // Parsear data da agenda no formato YYYY-MM-DD
      let dataStr = retorno.date;
      if (typeof dataStr !== 'string') {
        if (dataStr instanceof Date) {
          const year = dataStr.getFullYear();
          const month = String(dataStr.getMonth() + 1).padStart(2, '0');
          const day = String(dataStr.getDate()).padStart(2, '0');
          dataStr = `${year}-${month}-${day}`;
        } else {
          dataStr = String(dataStr).split('T')[0];
        }
      } else if (dataStr.includes('T')) {
        const dateObj = new Date(dataStr);
        const year = dateObj.getFullYear();
        const month = String(dateObj.getMonth() + 1).padStart(2, '0');
        const day = String(dateObj.getDate()).padStart(2, '0');
        dataStr = `${year}-${month}-${day}`;
      } else {
        dataStr = dataStr.split('T')[0].split(' ')[0];
      }

      // Calcular nova data de retorno
      const [year, month, day] = dataStr.split('-').map(Number);
      const dataUltimaConsulta = new Date(year, month - 1, day);
      const diasParaRetorno = parseInt(retorno.retornoEm) || 0;
      const dataRetorno = new Date(dataUltimaConsulta);
      dataRetorno.setDate(dataRetorno.getDate() + diasParaRetorno);

      // Formatar nova data de retorno como YYYY-MM-DD
      const novaDataRetorno = `${dataRetorno.getFullYear()}-${String(dataRetorno.getMonth() + 1).padStart(2, '0')}-${String(dataRetorno.getDate()).padStart(2, '0')}`;

      // Verificar se precisa atualizar
      if (retorno.dataRetorno !== novaDataRetorno || retorno.dataUltimaConsulta !== dataStr) {
        const stmt = db.prepare(`
          UPDATE retornos 
          SET dataUltimaConsulta = ?, 
              dataRetorno = ?,
              updatedAt = ?
          WHERE id = ?
        `);
        
        const now = new Date().toISOString();
        stmt.run(dataStr, novaDataRetorno, now, retorno.id);
        
        console.log(`Retorno ${retorno.id} atualizado:`);
        console.log(`  Data última consulta: ${retorno.dataUltimaConsulta} -> ${dataStr}`);
        console.log(`  Data retorno: ${retorno.dataRetorno} -> ${novaDataRetorno}`);
        console.log(`  Dias para retorno: ${diasParaRetorno}`);
        atualizados++;
      } else {
        semMudanca++;
      }
    } catch (error) {
      console.error(`Erro ao processar retorno ${retorno.id}:`, error.message);
    }
  }

  console.log('\n=== Resumo ===');
  console.log(`Total de retornos verificados: ${retornos.length}`);
  console.log(`Retornos atualizados: ${atualizados}`);
  console.log(`Retornos sem mudança: ${semMudanca}`);
  console.log('Correção concluída!');
} catch (error) {
  console.error('Erro ao executar correção:', error);
  process.exit(1);
}

db.close();
