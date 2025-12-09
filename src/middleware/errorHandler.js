// Middleware para tratamento de erros

export const errorHandler = (err, req, res, next) => {
  console.error('Erro capturado pelo middleware:', err);
  console.error('Stack:', err.stack);
  console.error('Request body:', req.body);
  console.error('Request path:', req.path);

  // Erro de validação do banco de dados
  if (err.code === 'SQLITE_CONSTRAINT') {
    if (err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({
        success: false,
        error: 'Violação de constraint única',
        message: 'Já existe um registro com esses dados'
      });
    }
    return res.status(400).json({
      success: false,
      error: 'Erro de constraint do banco de dados',
      message: err.message
    });
  }

  // Erro genérico
  res.status(500).json({
    success: false,
    error: 'Erro interno do servidor',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Ocorreu um erro inesperado',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};
