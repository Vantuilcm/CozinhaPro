import { renderHook, act } from '@testing-library/react-hooks';
import { Alert } from 'react-native';
import { useCustomers } from '../useCustomers';
import { firestoreService } from '../../services/firestoreService';

// Mock do serviço Firestore
jest.mock('../../services/firestoreService');

// Mock do Alert do React Native
jest.spyOn(Alert, 'alert').mockImplementation(() => {});

describe('useCustomers', () => {
  // Dados de teste
  const mockCustomers = [
    { 
      id: 'cust1', 
      name: 'João Silva', 
      email: 'joao@example.com', 
      phone: '11999998888',
      loyaltyPoints: 120,
      segment: 'premium',
      totalPurchases: 1500.50
    },
    { 
      id: 'cust2', 
      name: 'Maria Oliveira', 
      email: 'maria@example.com', 
      phone: '11988887777',
      loyaltyPoints: 50,
      segment: 'regular',
      totalPurchases: 750.25
    },
    { 
      id: 'cust3', 
      name: 'Carlos Pereira', 
      email: 'carlos@example.com', 
      phone: '11977776666',
      loyaltyPoints: 200,
      segment: 'vip',
      totalPurchases: 3000.00
    }
  ];

  const newCustomer = {
    name: 'Ana Santos',
    email: 'ana@example.com',
    phone: '11966665555',
    loyaltyPoints: 0,
    segment: 'new',
    totalPurchases: 0
  };

  beforeEach(() => {
    // Limpar todos os mocks antes de cada teste
    jest.clearAllMocks();
    
    // Configurar mock para retornar dados de teste
    firestoreService.getCollection.mockResolvedValue(mockCustomers);
    firestoreService.addDocument.mockResolvedValue({ id: 'new-cust-id', ...newCustomer });
    firestoreService.updateDocument.mockResolvedValue(true);
    firestoreService.deleteDocument.mockResolvedValue(true);
    firestoreService.getDocument.mockImplementation((collection, id) => {
      const customer = mockCustomers.find(c => c.id === id);
      return Promise.resolve(customer || null);
    });
  });

  test('deve carregar todos os clientes corretamente', async () => {
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useCustomers());
    
    // Verificar estado inicial
    expect(result.current.loading).toBe(true);
    expect(result.current.customers).toEqual([]);
    
    // Aguardar atualização assíncrona
    await waitForNextUpdate();
    
    // Verificar se os dados foram carregados
    expect(result.current.loading).toBe(false);
    expect(result.current.customers).toEqual(mockCustomers);
    expect(result.current.error).toBeNull();
    expect(firestoreService.getCollection).toHaveBeenCalledWith('customers');
  });

  test('deve adicionar um novo cliente corretamente', async () => {
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useCustomers());
    
    // Aguardar carregamento inicial
    await waitForNextUpdate();
    
    // Adicionar novo cliente
    await act(async () => {
      await result.current.addCustomer(newCustomer);
    });
    
    // Verificar se o cliente foi adicionado
    expect(firestoreService.addDocument).toHaveBeenCalledWith('customers', newCustomer);
    expect(result.current.customers.length).toBe(mockCustomers.length + 1);
    expect(result.current.customers).toContainEqual(expect.objectContaining({
      id: 'new-cust-id',
      name: 'Ana Santos'
    }));
  });

  test('deve atualizar um cliente existente', async () => {
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useCustomers());
    
    // Aguardar carregamento inicial
    await waitForNextUpdate();
    
    // Cliente atualizado
    const updatedCustomer = {
      ...mockCustomers[0],
      name: 'João Silva Atualizado',
      loyaltyPoints: 150
    };
    
    // Atualizar cliente
    await act(async () => {
      await result.current.updateCustomer(updatedCustomer);
    });
    
    // Verificar se o cliente foi atualizado
    expect(firestoreService.updateDocument).toHaveBeenCalledWith(
      'customers',
      mockCustomers[0].id,
      expect.objectContaining({
        name: 'João Silva Atualizado',
        loyaltyPoints: 150
      })
    );
  });

  test('deve remover um cliente corretamente', async () => {
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useCustomers());
    
    // Aguardar carregamento inicial
    await waitForNextUpdate();
    
    // Remover cliente
    await act(async () => {
      await result.current.removeCustomer(mockCustomers[0].id);
    });
    
    // Verificar se o cliente foi removido
    expect(firestoreService.deleteDocument).toHaveBeenCalledWith('customers', mockCustomers[0].id);
    expect(result.current.customers.length).toBe(mockCustomers.length - 1);
    expect(result.current.customers).not.toContainEqual(expect.objectContaining({
      id: mockCustomers[0].id
    }));
  });

  test('deve buscar um cliente pelo ID', async () => {
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useCustomers());
    
    // Aguardar carregamento inicial
    await waitForNextUpdate();
    
    // Buscar cliente por ID
    let customer;
    await act(async () => {
      customer = await result.current.getCustomerById('cust1');
    });
    
    // Verificar se o cliente foi encontrado
    expect(firestoreService.getDocument).toHaveBeenCalledWith('customers', 'cust1');
    expect(customer).toEqual(mockCustomers[0]);
  });

  test('deve filtrar clientes por segmento', async () => {
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useCustomers());
    
    // Aguardar carregamento inicial
    await waitForNextUpdate();
    
    // Filtrar por segmento
    act(() => {
      result.current.filterBySegment('premium');
    });
    
    // Verificar se o filtro foi aplicado
    expect(result.current.filteredCustomers.length).toBe(1);
    expect(result.current.filteredCustomers[0].id).toBe('cust1');
  });

  test('deve adicionar pontos de fidelidade a um cliente', async () => {
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useCustomers());
    
    // Aguardar carregamento inicial
    await waitForNextUpdate();
    
    // Adicionar pontos de fidelidade
    await act(async () => {
      await result.current.addLoyaltyPoints('cust1', 50);
    });
    
    // Verificar se os pontos foram adicionados
    expect(firestoreService.updateDocument).toHaveBeenCalledWith(
      'customers',
      'cust1',
      expect.objectContaining({
        loyaltyPoints: 170 // 120 + 50
      })
    );
  });

  test('deve lidar com erros ao carregar clientes', async () => {
    // Configurar mock para simular erro
    firestoreService.getCollection.mockRejectedValue(new Error('Erro ao carregar clientes'));
    
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useCustomers());
    
    // Aguardar atualização assíncrona
    await waitForNextUpdate();
    
    // Verificar se o erro foi capturado
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe('Erro ao carregar clientes');
    expect(result.current.customers).toEqual([]);
  });
});