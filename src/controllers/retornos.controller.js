import { RetornosService } from '../services/retornos.service.js';
import { sendSuccess, sendError } from '../utils/response.js';
import db from '../config/database.js';

export const RetornosController = {
  // GET /api/retornos - Listar todos os retornos
  getAll: (req, res) => {
    try {
      const filters = {
        dataMinima: req.query.dataMinima,
        paciente: req.query.paciente
      };

      // Filtrar por equipe do usuário logado
      const equipeId = req.equipeId || req.user?.equipeId;
      const retornos = RetornosService.findAll(filters, equipeId);
      
      return sendSuccess(res, retornos);
    } catch (error) {
      return sendError(res, 'Erro ao buscar retornos', error.message);
    }
  },

  // GET /api/retornos/:id - Buscar retorno por ID
  getById: (req, res) => {
    try {
      const { id } = req.params;
      const retorno = RetornosService.findById(id);

      if (!retorno) {
        return sendError(res, 'Retorno não encontrado', null, 404);
      }

      return sendSuccess(res, retorno);
    } catch (error) {
      return sendError(res, 'Erro ao buscar retorno', error.message);
    }
  },

  // DELETE /api/retornos/:id - Remover retorno
  delete: (req, res) => {
    try {
      const { id } = req.params;
      const deletado = RetornosService.delete(id);

      if (deletado) {
        return sendSuccess(res, null, 'Retorno removido com sucesso');
      } else {
        return sendError(res, 'Retorno não encontrado', null, 404);
      }
    } catch (error) {
      return sendError(res, 'Erro ao remover retorno', error.message);
    }
  },

  // POST /api/retornos/fix-datas - Recalcular todas as datas de retorno
  fixDatas: (req, res) => {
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
      const detalhes = [];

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
            
            detalhes.push({
              id: retorno.id,
              agendaId: retorno.agendaId,
              dataUltimaConsultaAntiga: retorno.dataUltimaConsulta,
              dataUltimaConsultaNova: dataStr,
              dataRetornoAntiga: retorno.dataRetorno,
              dataRetornoNova: novaDataRetorno,
              diasParaRetorno: diasParaRetorno
            });
            
            atualizados++;
          } else {
            semMudanca++;
          }
        } catch (error) {
          console.error(`Erro ao processar retorno ${retorno.id}:`, error.message);
        }
      }

      const resultado = {
        totalVerificados: retornos.length,
        atualizados: atualizados,
        semMudanca: semMudanca,
        detalhes: detalhes
      };

      console.log('Correção concluída!', resultado);
      return sendSuccess(res, resultado, 'Datas de retorno recalculadas com sucesso');
    } catch (error) {
      console.error('Erro ao executar correção:', error);
      return sendError(res, 'Erro ao recalcular datas de retorno', error.message);
    }
  }
};
