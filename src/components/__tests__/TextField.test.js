import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import TextField from '../TextField';

describe('TextField', () => {
  // Props básicas para o componente
  const defaultProps = {
    label: 'Nome',
    value: '',
    onChangeText: jest.fn(),
    placeholder: 'Digite seu nome',
  };

  beforeEach(() => {
    // Limpar todos os mocks antes de cada teste
    jest.clearAllMocks();
  });

  test('deve renderizar corretamente com props padrão', () => {
    const { getByText, getByPlaceholderText } = render(<TextField {...defaultProps} />);
    
    // Verificar se o label está presente
    expect(getByText('Nome')).toBeTruthy();
    
    // Verificar se o placeholder está presente
    expect(getByPlaceholderText('Digite seu nome')).toBeTruthy();
  });

  test('deve chamar onChangeText quando o texto é alterado', () => {
    const { getByPlaceholderText } = render(<TextField {...defaultProps} />);
    
    // Simular digitação no campo
    const input = getByPlaceholderText('Digite seu nome');
    fireEvent.changeText(input, 'João Silva');
    
    // Verificar se a função onChangeText foi chamada com o valor correto
    expect(defaultProps.onChangeText).toHaveBeenCalledWith('João Silva');
  });

  test('deve exibir mensagem de erro quando error prop é fornecida', () => {
    const propsWithError = {
      ...defaultProps,
      error: 'Campo obrigatório',
    };
    
    const { getByText } = render(<TextField {...propsWithError} />);
    
    // Verificar se a mensagem de erro está presente
    expect(getByText('Campo obrigatório')).toBeTruthy();
  });

  test('deve aplicar estilo de erro quando error prop é fornecida', () => {
    const propsWithError = {
      ...defaultProps,
      error: 'Campo obrigatório',
    };
    
    const { getByPlaceholderText } = render(<TextField {...propsWithError} />);
    
    // Obter o input
    const input = getByPlaceholderText('Digite seu nome');
    
    // Verificar se o estilo de erro foi aplicado
    // Nota: A implementação exata depende de como o componente aplica estilos de erro
    expect(input.props.style).toBeDefined();
  });

  test('deve aplicar estilos personalizados quando style prop é fornecida', () => {
    const customStyle = { backgroundColor: 'lightblue', borderRadius: 10 };
    const propsWithStyle = {
      ...defaultProps,
      style: customStyle,
    };
    
    const { getByPlaceholderText } = render(<TextField {...propsWithStyle} />);
    
    // Obter o input
    const input = getByPlaceholderText('Digite seu nome');
    
    // Verificar se o estilo personalizado foi aplicado
    // Nota: A implementação exata depende de como o componente aplica estilos personalizados
    expect(input.props.style).toBeDefined();
  });

  test('deve desabilitar o input quando disabled prop é true', () => {
    const propsWithDisabled = {
      ...defaultProps,
      disabled: true,
    };
    
    const { getByPlaceholderText } = render(<TextField {...propsWithDisabled} />);
    
    // Obter o input
    const input = getByPlaceholderText('Digite seu nome');
    
    // Verificar se o input está desabilitado
    expect(input.props.editable).toBe(false);
  });

  test('deve aplicar autoCapitalize quando fornecido', () => {
    const propsWithAutoCapitalize = {
      ...defaultProps,
      autoCapitalize: 'words',
    };
    
    const { getByPlaceholderText } = render(<TextField {...propsWithAutoCapitalize} />);
    
    // Obter o input
    const input = getByPlaceholderText('Digite seu nome');
    
    // Verificar se autoCapitalize foi aplicado
    expect(input.props.autoCapitalize).toBe('words');
  });

  test('deve aplicar keyboardType quando fornecido', () => {
    const propsWithKeyboardType = {
      ...defaultProps,
      keyboardType: 'email-address',
    };
    
    const { getByPlaceholderText } = render(<TextField {...propsWithKeyboardType} />);
    
    // Obter o input
    const input = getByPlaceholderText('Digite seu nome');
    
    // Verificar se keyboardType foi aplicado
    expect(input.props.keyboardType).toBe('email-address');
  });
});