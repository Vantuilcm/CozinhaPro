import { renderHook } from '@testing-library/react-hooks';
import useLogger from '../useLogger';
import loggerService from '../../utils/loggerService';

// Mock do serviço de logger
jest.mock('../../utils/loggerService', () => ({
  info: jest.fn().mockResolvedValue('info-log-id'),
  warning: jest.fn().mockResolvedValue('warning-log-id'),
  error: jest.fn().mockResolvedValue('error-log-id'),
  debug: jest.fn().mockResolvedValue('debug-log-id'),
  getLogs: jest.fn().mockResolvedValue([
    { id: '1', level: 'info', category: 'inventory', message: 'Test log' }
  ]),
  syncOfflineLogs: jest.fn().mockResolvedValue(5),
  categories: {
    INVENTORY: 'inventory',
    ORDER: 'order',
    USER: 'user',
    SYSTEM: 'system',
    PAYMENT: 'payment',
    SYNC: 'sync'
  },
  levels: {
    INFO: 'info',
    WARNING: 'warning',
    ERROR: 'error',
    DEBUG: 'debug'
  }
}));

describe('useLogger', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('deve registrar log de informação', async () => {
    // Renderizar o hook
    const { result } = renderHook(() => useLogger());
    
    // Registrar log de informação
    const logId = await result.current.logInfo('inventory', 'Produto adicionado', { productId: '123' });
    
    // Verificar se o serviço foi chamado corretamente
    expect(loggerService.info).toHaveBeenCalledWith('inventory', 'Produto adicionado', { productId: '123' });
    expect(logId).toBe('info-log-id');
  });

  test('deve registrar log de aviso', async () => {
    // Renderizar o hook
    const { result } = renderHook(() => useLogger());
    
    // Registrar log de aviso
    const logId = await result.current.logWarning('inventory', 'Estoque baixo', { productId: '123' });
    
    // Verificar se o serviço foi chamado corretamente
    expect(loggerService.warning).toHaveBeenCalledWith('inventory', 'Estoque baixo', { productId: '123' });
    expect(logId).toBe('warning-log-id');
  });

  test('deve registrar log de erro', async () => {
    // Renderizar o hook
    const { result } = renderHook(() => useLogger());
    
    // Registrar log de erro
    const logId = await result.current.logError('system', 'Falha na sincronização', { error: 'Network error' });
    
    // Verificar se o serviço foi chamado corretamente
    expect(loggerService.error).toHaveBeenCalledWith('system', 'Falha na sincronização', { error: 'Network error' });
    expect(logId).toBe('error-log-id');
  });

  test('deve registrar log de depuração', async () => {
    // Renderizar o hook
    const { result } = renderHook(() => useLogger());
    
    // Registrar log de depuração
    const logId = await result.current.logDebug('system', 'Teste de depuração', { test: true });
    
    // Verificar se o serviço foi chamado corretamente
    expect(loggerService.debug).toHaveBeenCalledWith('system', 'Teste de depuração', { test: true });
    expect(logId).toBe('debug-log-id');
  });

  test('deve buscar logs com filtros', async () => {
    // Renderizar o hook
    const { result } = renderHook(() => useLogger());
    
    // Buscar logs
    const options = { level: 'error', limit: 10 };
    const logs = await result.current.getLogs(options);
    
    // Verificar se o serviço foi chamado corretamente
    expect(loggerService.getLogs).toHaveBeenCalledWith(options);
    expect(logs).toHaveLength(1);
  });

  test('deve sincronizar logs offline', async () => {
    // Renderizar o hook
    const { result } = renderHook(() => useLogger());
    
    // Sincronizar logs
    const syncCount = await result.current.syncOfflineLogs();
    
    // Verificar se o serviço foi chamado corretamente
    expect(loggerService.syncOfflineLogs).toHaveBeenCalled();
    expect(syncCount).toBe(5);
  });

  test('deve expor categorias e níveis de log', () => {
    // Renderizar o hook
    const { result } = renderHook(() => useLogger());
    
    // Verificar se as categorias e níveis estão disponíveis
    expect(result.current.categories).toEqual(loggerService.categories);
    expect(result.current.levels).toEqual(loggerService.levels);
  });
});