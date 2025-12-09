export const ProfessionalsValidator = {
  // Validar dados para criação
  validateCreate: (data) => {
    const errors = [];

    if (!data.nome || !data.nome.trim()) {
      errors.push('Nome é obrigatório');
    }

    if (!data.email || !data.email.trim()) {
      errors.push('Email é obrigatório');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      errors.push('Email inválido');
    }

    if (data.cpf) {
      const cpfLimpo = data.cpf.replace(/\D/g, '');
      if (cpfLimpo.length !== 11) {
        errors.push('CPF deve conter 11 dígitos');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  },

  // Validar dados para atualização
  validateUpdate: (data) => {
    const errors = [];

    if (data.nome !== undefined && !data.nome.trim()) {
      errors.push('Nome não pode ser vazio');
    }

    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      errors.push('Email inválido');
    }

    if (data.cpf) {
      const cpfLimpo = data.cpf.replace(/\D/g, '');
      if (cpfLimpo.length !== 11) {
        errors.push('CPF deve conter 11 dígitos');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
};
