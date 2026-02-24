// Função para validar email
export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email) return { valid: false, message: 'Email é obrigatório' };
  if (!emailRegex.test(email)) return { valid: false, message: 'Email inválido' };
  return { valid: true, message: '' };
};

// Função para validar senha
export const validatePassword = (password) => {
  if (!password) return { valid: false, message: 'Senha é obrigatória' };
  if (password.length < 6) return { valid: false, message: 'A senha deve ter pelo menos 6 caracteres' };
  return { valid: true, message: '' };
};

// Função para validar confirmação de senha
export const validateConfirmPassword = (password, confirmPassword) => {
  if (!confirmPassword) return { valid: false, message: 'Confirmação de senha é obrigatória' };
  if (password !== confirmPassword) return { valid: false, message: 'As senhas não coincidem' };
  return { valid: true, message: '' };
};

// Função para validar nome
export const validateName = (name) => {
  if (!name) return { valid: false, message: 'Nome é obrigatório' };
  if (name.length < 2) return { valid: false, message: 'O nome deve ter pelo menos 2 caracteres' };
  return { valid: true, message: '' };
};

// Função para validar número de telefone
export const validatePhone = (phone) => {
  const phoneRegex = /^\(\d{2}\) \d{4,5}-\d{4}$/;
  if (!phone) return { valid: false, message: 'Telefone é obrigatório' };
  if (!phoneRegex.test(phone)) return { valid: false, message: 'Telefone inválido. Use o formato (XX) XXXXX-XXXX' };
  return { valid: true, message: '' };
};

// Função para validar CPF/CNPJ
export const validateDocument = (document, type = 'cpf') => {
  if (!document) return { valid: false, message: `${type.toUpperCase()} é obrigatório` };
  
  if (type === 'cpf') {
    const cpfRegex = /^\d{3}\.\d{3}\.\d{3}-\d{2}$/;
    if (!cpfRegex.test(document)) return { valid: false, message: 'CPF inválido. Use o formato XXX.XXX.XXX-XX' };
  } else if (type === 'cnpj') {
    const cnpjRegex = /^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/;
    if (!cnpjRegex.test(document)) return { valid: false, message: 'CNPJ inválido. Use o formato XX.XXX.XXX/XXXX-XX' };
  }
  
  return { valid: true, message: '' };
};

// Função para validar CEP
export const validateZipCode = (zipCode) => {
  const zipCodeRegex = /^\d{5}-\d{3}$/;
  if (!zipCode) return { valid: false, message: 'CEP é obrigatório' };
  if (!zipCodeRegex.test(zipCode)) return { valid: false, message: 'CEP inválido. Use o formato XXXXX-XXX' };
  return { valid: true, message: '' };
};

// Função para validar número
export const validateNumber = (number, { min, max, required = true } = {}) => {
  if (!number && required) return { valid: false, message: 'Número é obrigatório' };
  if (!number && !required) return { valid: true, message: '' };
  
  const parsedNumber = parseFloat(number);
  
  if (isNaN(parsedNumber)) return { valid: false, message: 'Valor precisa ser um número' };
  if (min !== undefined && parsedNumber < min) return { valid: false, message: `Valor mínimo é ${min}` };
  if (max !== undefined && parsedNumber > max) return { valid: false, message: `Valor máximo é ${max}` };
  
  return { valid: true, message: '' };
};

// Função para validar data
export const validateDate = (date, { min, max, required = true } = {}) => {
  if (!date && required) return { valid: false, message: 'Data é obrigatória' };
  if (!date && !required) return { valid: true, message: '' };
  
  const dateObj = new Date(date);
  
  if (isNaN(dateObj.getTime())) return { valid: false, message: 'Data inválida' };
  
  if (min && dateObj < new Date(min)) return { valid: false, message: `Data mínima é ${min}` };
  if (max && dateObj > new Date(max)) return { valid: false, message: `Data máxima é ${max}` };
  
  return { valid: true, message: '' };
};

// Função para validar texto em geral
export const validateText = (text, { minLength, maxLength, required = true } = {}) => {
  if (!text && required) return { valid: false, message: 'Campo é obrigatório' };
  if (!text && !required) return { valid: true, message: '' };
  
  if (minLength !== undefined && text.length < minLength) return { valid: false, message: `Mínimo de ${minLength} caracteres` };
  if (maxLength !== undefined && text.length > maxLength) return { valid: false, message: `Máximo de ${maxLength} caracteres` };
  
  return { valid: true, message: '' };
};

// Função para validar seleção (dropdown, radio, etc)
export const validateSelection = (value, { required = true } = {}) => {
  if (!value && required) return { valid: false, message: 'Seleção obrigatória' };
  return { valid: true, message: '' };
};

// Função para formatar e validar telefone durante digitação
export const formatPhone = (value) => {
  if (!value) return '';
  
  // Remove qualquer caractere que não seja número
  const numbers = value.replace(/\D/g, '');
  
  // Aplica a máscara de telefone
  if (numbers.length <= 2) {
    return `(${numbers}`;
  } else if (numbers.length <= 6) {
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`;
  } else if (numbers.length <= 10) {
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 6)}-${numbers.slice(6)}`;
  } else {
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7, 11)}`;
  }
};

// Função para formatar e validar CPF durante digitação
export const formatCPF = (value) => {
  if (!value) return '';
  
  // Remove qualquer caractere que não seja número
  const numbers = value.replace(/\D/g, '');
  
  // Aplica a máscara de CPF
  if (numbers.length <= 3) {
    return numbers;
  } else if (numbers.length <= 6) {
    return `${numbers.slice(0, 3)}.${numbers.slice(3)}`;
  } else if (numbers.length <= 9) {
    return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6)}`;
  } else {
    return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6, 9)}-${numbers.slice(9, 11)}`;
  }
};

// Função para formatar e validar CNPJ durante digitação
export const formatCNPJ = (value) => {
  if (!value) return '';
  
  // Remove qualquer caractere que não seja número
  const numbers = value.replace(/\D/g, '');
  
  // Aplica a máscara de CNPJ
  if (numbers.length <= 2) {
    return numbers;
  } else if (numbers.length <= 5) {
    return `${numbers.slice(0, 2)}.${numbers.slice(2)}`;
  } else if (numbers.length <= 8) {
    return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5)}`;
  } else if (numbers.length <= 12) {
    return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5, 8)}/${numbers.slice(8)}`;
  } else {
    return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5, 8)}/${numbers.slice(8, 12)}-${numbers.slice(12, 14)}`;
  }
};

// Função para formatar e validar CEP durante digitação
export const formatZipCode = (value) => {
  if (!value) return '';
  
  // Remove qualquer caractere que não seja número
  const numbers = value.replace(/\D/g, '');
  
  // Aplica a máscara de CEP
  if (numbers.length <= 5) {
    return numbers;
  } else {
    return `${numbers.slice(0, 5)}-${numbers.slice(5, 8)}`;
  }
};

// Função para formatar dinheiro durante digitação
export const formatCurrency = (value) => {
  if (!value) return '';
  
  // Remove qualquer caractere que não seja número
  const numbers = value.replace(/\D/g, '');
  
  // Converte para centavos
  const valueInCents = parseInt(numbers, 10);
  
  // Formata como moeda em reais
  return (valueInCents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
};

// Validação de formulário completo
export const validateForm = (formData, validationSchema) => {
  const errors = {};
  let isValid = true;
  
  Object.keys(validationSchema).forEach(field => {
    const { validate, params = {} } = validationSchema[field];
    const validation = validate(formData[field], params);
    
    if (!validation.valid) {
      errors[field] = validation.message;
      isValid = false;
    }
  });
  
  return { isValid, errors };
}; 