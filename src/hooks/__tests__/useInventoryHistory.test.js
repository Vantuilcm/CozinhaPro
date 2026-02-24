import { renderHook, act } from '@testing-library/react-hooks';
import { Alert } from 'react-native';
import { useInventoryHistory } from '../useInventoryHistory';
import inventoryMovementService from '../../services/inventoryMovementService';

// Mock do serviço de movimentação de inventário
jest.mock('../../services/inventoryMovementService');

// Mock do Alert do React Native
jest.spyOn(Alert, 'alert').mockImplementation(() => {});

describe('useInventoryHistory', () => {
  // Dados de teste
  const mockMovements = [
    { id: '1', productId: 'prod1', productName: 'Farinha', type: 'in', quantity: 10 },
    { id: '2', productId: 'prod1', productName: 'Farinha', type: 'out', quantity: 5 },
    { id: '3', productId: 'prod2', productName: 'Açúcar', type: 'in', quantity: 8 },
    { id: '4', productId: 'prod2', productName: 'Açúcar', type: 'adjustment', quantity: 7 },
  ];

  beforeEach(() => {
    // Limpar todos os mocks antes de cada teste
    jest.clearAllMocks();
    
    // Configurar mock para retornar dados de teste
    inventoryMovementService.getAllMovements.mockResolvedValue(mockMovements);
    inventoryMovementService.getProductMovements.mockResolvedValue(
      mockMovements.filter(m => m.productId === 'prod1')
    );
    inventoryMovementService.registerMovement.mockResolvedValue(true);
  });

  test('deve carregar todas as movimentações corretamente', async () => {
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useInventoryHistory());
    
    // Verificar estado inicial
    expect(result.current.loading).toBe(true);
    expect(result.current.movements).toEqual([]);
    
    // Aguardar atualização assíncrona
    await waitForNextUpdate();
    
    // Verificar se os dados foram carregados
    expect(result.current.loading).toBe(false);
    expect(result.current.movements).toEqual(mockMovements);
    expect(result.current.error).toBeNull();
    expect(inventoryMovementService.getAllMovements).toHaveBeenCalledTimes(1);
  });

  test('deve carregar movimentações de um produto específico', async () => {
    // Renderizar o hook com ID de produto
    const { result, waitForNextUpdate } = renderHook(() => useInventoryHistory('prod1'));
    
    // Aguardar atualização assíncrona
    await waitForNextUpdate();
    
    // Verificar se os dados foram filtrados corretamente
    expect(result.current.movements.length).toBe(2);
    expect(result.current.movements.every(m => m.productId === 'prod1')).toBe(true);
    expect(inventoryMovementService.getProductMovements).toHaveBeenCalledWith('prod1', 50);
  });

  test('deve filtrar movimentações por tipo', async () => {
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useInventoryHistory());
    
    // Aguardar carregamento inicial
    await waitForNextUpdate();
    
    // Aplicar filtro por tipo
    act(() => {
      result.current.filterByType('in');
    });
    
    // Aguardar nova atualização após filtro
    await waitForNextUpdate();
    
    // Verificar se o filtro foi aplicado
    expect(result.current.filter).toBe('in');
    expect(inventoryMovementService.getAllMovements).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'in' })
    );
  });

  test('deve definir filtro de datas corretamente', async () => {
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useInventoryHistory());
    
    // Aguardar carregamento inicial
    await waitForNextUpdate();
    
    // Definir intervalo de datas
    const startDate = '2023-01-01';
    const endDate = '2023-01-31';
    
    act(() => {
      result.current.setDateFilter(startDate, endDate);
    });
    
    // Aguardar nova atualização após filtro
    await waitForNextUpdate();
    
    // Verificar se o filtro foi aplicado
    expect(result.current.dateRange).toEqual({ startDate, endDate });
    expect(inventoryMovementService.getAllMovements).toHaveBeenCalledWith(
      expect.objectContaining({ startDate, endDate })
    );
  });

  test('deve registrar uma nova movimentação', async () => {
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useInventoryHistory());
    
    // Aguardar carregamento inicial
    await waitForNextUpdate();
    
    // Dados da nova movimentação
    const newMovement = {
      productId: 'prod3',
      type: 'in',
      quantity: 15,
      reason: 'Compra',
    };
    
    // Registrar movimentação
    let success;
    await act(async () => {
      success = await result.current.registerMovement(newMovement);
    });
    
    // Verificar se a movimentação foi registrada
    expect(success).toBe(true);
    expect(inventoryMovementService.registerMovement).toHaveBeenCalledWith(newMovement);
  });

  test('deve lidar com erro ao registrar movimentação', async () => {
    // Configurar mock para simular erro
    inventoryMovementService.registerMovement.mockRejectedValue(new Error('Erro ao registrar'));
    
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useInventoryHistory());
    
    // Aguardar carregamento inicial
    await waitForNextUpdate();
    
    // Tentar registrar movimentação
    let success;
    await act(async () => {
      success = await result.current.registerMovement({ productId: 'prod1', type: 'in', quantity: 5 });
    });
    
    // Verificar se o erro foi tratado
    expect(success).toBe(false);
    expect(Alert.alert).toHaveBeenCalled();
  });

  test('deve calcular estatísticas de movimentações corretamente', async () => {
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useInventoryHistory());
    
    // Aguardar carregamento inicial
    await waitForNextUpdate();
    
    // Calcular estatísticas
    const stats = result.current.getMovementStats();
    
    // Verificar cálculos
    expect(stats.totalIn).toBe(18); // 10 + 8
    expect(stats.totalOut).toBe(5);
    expect(stats.totalAdjustments).toBe(1);
    expect(stats.mostMovedProducts.length).toBeGreaterThan(0);
  });

  test('deve retornar estatísticas vazias quando não há movimentações', async () => {
    // Configurar mock para retornar array vazio
    inventoryMovementService.getAllMovements.mockResolvedValue([]);
    
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useInventoryHistory());
    
    // Aguardar carregamento inicial
    await waitForNextUpdate();
    
    // Calcular estatísticas
    const stats = result.current.getMovementStats();
    
    // Verificar valores padrão
    expect(stats.totalIn).toBe(0);
    expect(stats.totalOut).toBe(0);
    expect(stats.totalAdjustments).toBe(0);
    expect(stats.mostMovedProducts).toEqual([]);
  });
});