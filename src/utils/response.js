// Utilitário para padronizar respostas da API

export const sendSuccess = (res, data, message = 'Operação realizada com sucesso', statusCode = 200) => {
  const response = {
    success: true,
    message
  };

  if (Array.isArray(data)) {
    response.count = data.length;
    response.data = data;
  } else {
    response.data = data;
  }

  return res.status(statusCode).json(response);
};

export const sendError = (res, error, message = null, statusCode = 500) => {
  return res.status(statusCode).json({
    success: false,
    error: error || 'Erro interno do servidor',
    message: message || error
  });
};

export const sendValidationError = (res, errors) => {
  return res.status(400).json({
    success: false,
    error: 'Erro de validação',
    errors
  });
};
