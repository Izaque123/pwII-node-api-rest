export const AgendaValidator = {
  // Validar dados para criação
  validateCreate: (data) => {
    const errors = [];

    if (!data.title && !data.patient) {
      errors.push('Título ou paciente é obrigatório');
    }

    if (!data.start) {
      errors.push('Horário de início é obrigatório');
    }

    if (!data.end) {
      errors.push('Horário de fim é obrigatório');
    }

    if (!data.date) {
      errors.push('Data é obrigatória');
    }

    // Validar formato de horário
    if (data.start && !/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/.test(data.start)) {
      errors.push('Horário de início inválido (formato: HH:MM)');
    }

    if (data.end && !/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/.test(data.end)) {
      errors.push('Horário de fim inválido (formato: HH:MM)');
    }

    // Validar se horário de fim é depois do início
    if (data.start && data.end) {
      const [startH, startM] = data.start.split(':').map(Number);
      const [endH, endM] = data.end.split(':').map(Number);
      const startMinutes = startH * 60 + startM;
      const endMinutes = endH * 60 + endM;
      
      if (endMinutes <= startMinutes) {
        errors.push('Horário de fim deve ser posterior ao horário de início');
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

    if (data.start && !/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/.test(data.start)) {
      errors.push('Horário de início inválido (formato: HH:MM)');
    }

    if (data.end && !/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/.test(data.end)) {
      errors.push('Horário de fim inválido (formato: HH:MM)');
    }

    if (data.start && data.end) {
      const [startH, startM] = data.start.split(':').map(Number);
      const [endH, endM] = data.end.split(':').map(Number);
      const startMinutes = startH * 60 + startM;
      const endMinutes = endH * 60 + endM;
      
      if (endMinutes <= startMinutes) {
        errors.push('Horário de fim deve ser posterior ao horário de início');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
};
