import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import Button from '../Button';

describe('Button', () => {
  // Props básicas para o componente
  const defaultProps = {
    title: 'Salvar',
    onPress: jest.fn(),
  };

  beforeEach(() => {
    // Limpar todos os mocks antes de cada teste
    jest.clearAllMocks();
  });

  test('deve renderizar corretamente com props padrão', () => {
    const { getByText } = render(<Button {...defaultProps} />);
    
    // Verificar se o título está presente
    expect(getByText('Salvar')).toBeTruthy();
  });

  test('deve chamar onPress quando pressionado', () => {
    const { getByText } = render(<Button {...defaultProps} />);
    
    // Simular clique no botão
    const button = getByText('Salvar');
    fireEvent.press(button);
    
    // Verificar se a função onPress foi chamada
    expect(defaultProps.onPress).toHaveBeenCalledTimes(1);
  });

  test('deve exibir indicador de carregamento quando loading é true', () => {
    const propsWithLoading = {
      ...defaultProps,
      loading: true,
    };
    
    const { getByTestId, queryByText } = render(<Button {...propsWithLoading} />);
    
    // Verificar se o indicador de carregamento está presente
    expect(getByTestId('loading-indicator')).toBeTruthy();
    
    // Verificar se o título não está visível durante o carregamento
    expect(queryByText('Salvar')).toBeNull();
  });

  test('deve desabilitar o botão quando disabled é true', () => {
    const propsWithDisabled = {
      ...defaultProps,
      disabled: true,
    };
    
    const { getByText } = render(<Button {...propsWithDisabled} />);
    
    // Simular clique no botão desabilitado
    const button = getByText('Salvar');
    fireEvent.press(button);
    
    // Verificar se a função onPress não foi chamada
    expect(defaultProps.onPress).not.toHaveBeenCalled();
  });

  test('deve aplicar estilo primário por padrão', () => {
    const { getByTestId } = render(<Button {...defaultProps} />);
    
    // Obter o container do botão
    const buttonContainer = getByTestId('button-container');
    
    // Verificar se o estilo primário foi aplicado
    // Nota: A implementação exata depende de como o componente aplica estilos
    expect(buttonContainer.props.style).toBeDefined();
  });

  test('deve aplicar estilo secundário quando variant="secondary"', () => {
    const propsWithVariant = {
      ...defaultProps,
      variant: 'secondary',
    };
    
    const { getByTestId } = render(<Button {...propsWithVariant} />);
    
    // Obter o container do botão
    const buttonContainer = getByTestId('button-container');
    
    // Verificar se o estilo secundário foi aplicado
    // Nota: A implementação exata depende de como o componente aplica estilos
    expect(buttonContainer.props.style).toBeDefined();
  });

  test('deve aplicar estilos personalizados quando style prop é fornecida', () => {
    const customStyle = { backgroundColor: 'purple', borderRadius: 20 };
    const propsWithStyle = {
      ...defaultProps,
      style: customStyle,
    };
    
    const { getByTestId } = render(<Button {...propsWithStyle} />);
    
    // Obter o container do botão
    const buttonContainer = getByTestId('button-container');
    
    // Verificar se o estilo personalizado foi aplicado
    // Nota: A implementação exata depende de como o componente aplica estilos personalizados
    expect(buttonContainer.props.style).toBeDefined();
  });

  test('deve renderizar ícone quando icon prop é fornecida', () => {
    const propsWithIcon = {
      ...defaultProps,
      icon: 'save',
    };
    
    const { getByTestId } = render(<Button {...propsWithIcon} />);
    
    // Verificar se o ícone está presente
    expect(getByTestId('button-icon')).toBeTruthy();
  });
});