import { renderHook, act } from '@testing-library/react-hooks';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCache } from '../useCache';

// Mock do AsyncStorage
jest.mock('@react-native-async-storage/async-storage');

describe('useCache', () => {
  // Dados de teste
  const testKey = 'test-cache-key';
  const testData = { id: 1, name: 'Produto Teste', price: 10.5 };
  const testTTL = 3600; // 1 hora em segundos

  beforeEach(() => {
    // Limpar todos os mocks antes de cada teste
    jest.clearAllMocks();
    
    // Configurar mock do AsyncStorage
    AsyncStorage.getItem.mockImplementation((key) => {
      if (key === testKey) {
        return Promise.resolve(JSON.stringify({
          data: testData,
          timestamp: Date.now() - 1000, // 1 segundo atrás
          ttl: testTTL
        }));
      }
      return Promise.resolve(null);
    });
    
    AsyncStorage.setItem.mockResolvedValue(undefined);
    AsyncStorage.removeItem.mockResolvedValue(undefined);
    AsyncStorage.getAllKeys.mockResolvedValue([testKey, 'other-key']);
    AsyncStorage.multiRemove.mockResolvedValue(undefined);
  });

  test('deve armazenar dados em cache corretamente', async () => {
    // Renderizar o hook
    const { result } = renderHook(() => useCache());
    
    // Armazenar dados em cache
    await act(async () => {
      await result.current.setCache(testKey, testData, testTTL);
    });
    
    // Verificar se o AsyncStorage.setItem foi chamado com os parâmetros corretos
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      testKey,
      expect.stringContaining('"data":{"id":1,"name":"Produto Teste","price":10.5}')
    );
  });

  test('deve recuperar dados do cache corretamente quando válidos', async () => {
    // Renderizar o hook
    const { result } = renderHook(() => useCache());
    
    // Recuperar dados do cache
    let cachedData;
    await act(async () => {
      cachedData = await result.current.getCache(testKey);
    });
    
    // Verificar se os dados foram recuperados corretamente
    expect(cachedData).toEqual(testData);
    expect(AsyncStorage.getItem).toHaveBeenCalledWith(testKey);
  });

  test('deve retornar null para dados expirados', async () => {
    // Configurar mock para retornar dados expirados
    AsyncStorage.getItem.mockImplementation((key) => {
      if (key === testKey) {
        return Promise.resolve(JSON.stringify({
          data: testData,
          timestamp: Date.now() - (testTTL * 1000 + 1000), // TTL + 1 segundo atrás
          ttl: testTTL
        }));
      }
      return Promise.resolve(null);
    });
    
    // Renderizar o hook
    const { result } = renderHook(() => useCache());
    
    // Recuperar dados do cache
    let cachedData;
    await act(async () => {
      cachedData = await result.current.getCache(testKey);
    });
    
    // Verificar se retornou null para dados expirados
    expect(cachedData).toBeNull();
  });

  test('deve limpar um item específico do cache', async () => {
    // Renderizar o hook
    const { result } = renderHook(() => useCache());
    
    // Limpar item do cache
    await act(async () => {
      await result.current.clearCache(testKey);
    });
    
    // Verificar se o AsyncStorage.removeItem foi chamado com a chave correta
    expect(AsyncStorage.removeItem).toHaveBeenCalledWith(testKey);
  });

  test('deve limpar todo o cache', async () => {
    // Renderizar o hook
    const { result } = renderHook(() => useCache());
    
    // Limpar todo o cache
    await act(async () => {
      await result.current.clearAllCache();
    });
    
    // Verificar se o AsyncStorage.getAllKeys e multiRemove foram chamados
    expect(AsyncStorage.getAllKeys).toHaveBeenCalled();
    expect(AsyncStorage.multiRemove).toHaveBeenCalledWith(['test-cache-key', 'other-key']);
  });

  test('deve verificar corretamente se um item está em cache', async () => {
    // Renderizar o hook
    const { result } = renderHook(() => useCache());
    
    // Verificar se item está em cache
    let isCached;
    await act(async () => {
      isCached = await result.current.isCached(testKey);
    });
    
    // Verificar se retornou true para item em cache
    expect(isCached).toBe(true);
    
    // Configurar mock para retornar null
    AsyncStorage.getItem.mockResolvedValue(null);
    
    // Verificar novamente
    await act(async () => {
      isCached = await result.current.isCached('non-existent-key');
    });
    
    // Verificar se retornou false para item não existente
    expect(isCached).toBe(false);
  });

  test('deve atualizar o TTL de um item em cache', async () => {
    // Renderizar o hook
    const { result } = renderHook(() => useCache());
    
    // Atualizar TTL
    const newTTL = 7200; // 2 horas
    await act(async () => {
      await result.current.updateCacheTTL(testKey, newTTL);
    });
    
    // Verificar se o AsyncStorage.getItem e setItem foram chamados
    expect(AsyncStorage.getItem).toHaveBeenCalledWith(testKey);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      testKey,
      expect.stringContaining(`"ttl":${newTTL}`)
    );
  });
});