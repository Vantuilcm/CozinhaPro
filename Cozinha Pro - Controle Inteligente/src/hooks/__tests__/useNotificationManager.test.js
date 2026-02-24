import { renderHook, act } from '@testing-library/react-hooks';
import { useNotificationManager } from '../useNotificationManager';
import { firebase } from '../../firebase/config';

// Mock do Firebase
jest.mock('../../firebase/config', () => {
  const mockFirestore = {
    collection: jest.fn().mockReturnThis(),
    doc: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    add: jest.fn().mockResolvedValue({}),
    update: jest.fn().mockResolvedValue({}),
    delete: jest.fn().mockResolvedValue({}),
    get: jest.fn().mockResolvedValue({
      forEach: jest.fn(),
      docs: [],
    }),
    onSnapshot: jest.fn((onNext) => {
      // Simular dados de notificações
      const mockQuerySnapshot = {
        forEach: (callback) => {
          const mockNotifications = [
            {
              id: '1',
              title: 'Estoque Baixo',
              message: 'O produto Farinha está com estoque baixo',
              type: 'inventory',
              priority: 'high',
              read: false,
              createdAt: new Date(),
              data: { productId: 'prod1' }
            },
            {
              id: '2',
              title: 'Novo Pedido',
              message: 'Novo pedido recebido de Cliente A',
              type: 'order',
              priority: 'medium',
              read: true,
              createdAt: new Date(),
              data: { orderId: 'order1' }
            },
          ];
          
          mockNotifications.forEach(notification => {
            callback({
              data: () => notification,
              id: notification.id
            });
          });
        }
      };
      
      onNext(mockQuerySnapshot);
      return jest.fn(); // Retornar função de unsubscribe
    }),
    batch: jest.fn().mockReturnValue({
      update: jest.fn(),
      delete: jest.fn(),
      commit: jest.fn().mockResolvedValue({})
    })
  };
  
  return {
    firestore: jest.fn().mockReturnValue(mockFirestore),
    auth: jest.fn().mockReturnValue({
      currentUser: { uid: 'user123' }
    }),
    FieldValue: {
      serverTimestamp: jest.fn().mockReturnValue(new Date())
    }
  };
});

describe('useNotificationManager', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('deve inicializar com valores padrão', async () => {
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useNotificationManager());
    
    // Verificar estado inicial
    expect(result.current.loading).toBe(true);
    expect(result.current.notifications).toEqual([]);
    
    // Aguardar atualização assíncrona
    await waitForNextUpdate();
    
    // Verificar se os dados foram carregados
    expect(result.current.loading).toBe(false);
    expect(result.current.notifications.length).toBe(2);
    expect(result.current.unreadCount).toBe(1); // Uma notificação não lida
  });

  test('deve criar uma nova notificação', async () => {
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useNotificationManager());
    
    // Aguardar carregamento inicial
    await waitForNextUpdate();
    
    // Dados da nova notificação
    const newNotification = {
      title: 'Teste de Notificação',
      message: 'Esta é uma notificação de teste',
      type: 'system',
      priority: 'low'
    };
    
    // Criar notificação
    let success;
    await act(async () => {
      success = await result.current.createNotification(newNotification);
    });
    
    // Verificar se a notificação foi criada
    expect(success).toBe(true);
    expect(firebase.firestore().collection).toHaveBeenCalledWith('notifications');
    expect(firebase.firestore().add).toHaveBeenCalledWith(
      expect.objectContaining({
        userID: 'user123',
        title: newNotification.title,
        message: newNotification.message,
        type: newNotification.type,
        priority: newNotification.priority,
        read: false
      })
    );
  });

  test('deve marcar notificação como lida', async () => {
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useNotificationManager());
    
    // Aguardar carregamento inicial
    await waitForNextUpdate();
    
    // Marcar notificação como lida
    let success;
    await act(async () => {
      success = await result.current.markAsRead('1');
    });
    
    // Verificar se a notificação foi atualizada
    expect(success).toBe(true);
    expect(firebase.firestore().collection).toHaveBeenCalledWith('notifications');
    expect(firebase.firestore().doc).toHaveBeenCalledWith('1');
    expect(firebase.firestore().update).toHaveBeenCalledWith({ read: true });
  });

  test('deve marcar todas as notificações como lidas', async () => {
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useNotificationManager());
    
    // Aguardar carregamento inicial
    await waitForNextUpdate();
    
    // Marcar todas como lidas
    let success;
    await act(async () => {
      success = await result.current.markAllAsRead();
    });
    
    // Verificar se as notificações foram atualizadas
    expect(success).toBe(true);
    expect(firebase.firestore().batch).toHaveBeenCalled();
    expect(firebase.firestore().where).toHaveBeenCalledWith('userID', '==', 'user123');
    expect(firebase.firestore().where).toHaveBeenCalledWith('read', '==', false);
  });

  test('deve excluir uma notificação', async () => {
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useNotificationManager());
    
    // Aguardar carregamento inicial
    await waitForNextUpdate();
    
    // Excluir notificação
    let success;
    await act(async () => {
      success = await result.current.deleteNotification('1');
    });
    
    // Verificar se a notificação foi excluída
    expect(success).toBe(true);
    expect(firebase.firestore().collection).toHaveBeenCalledWith('notifications');
    expect(firebase.firestore().doc).toHaveBeenCalledWith('1');
    expect(firebase.firestore().delete).toHaveBeenCalled();
  });

  test('deve filtrar notificações por tipo', async () => {
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useNotificationManager());
    
    // Aguardar carregamento inicial
    await waitForNextUpdate();
    
    // Filtrar por tipo
    const inventoryNotifications = result.current.filterByType('inventory');
    
    // Verificar filtro
    expect(inventoryNotifications.length).toBe(1);
    expect(inventoryNotifications[0].type).toBe('inventory');
  });

  test('deve filtrar notificações por prioridade', async () => {
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useNotificationManager());
    
    // Aguardar carregamento inicial
    await waitForNextUpdate();
    
    // Filtrar por prioridade
    const highPriorityNotifications = result.current.filterByPriority('high');
    
    // Verificar filtro
    expect(highPriorityNotifications.length).toBe(1);
    expect(highPriorityNotifications[0].priority).toBe('high');
  });

  test('deve obter notificações não lidas', async () => {
    // Renderizar o hook
    const { result, waitForNextUpdate } = renderHook(() => useNotificationManager());
    
    // Aguardar carregamento inicial
    await waitForNextUpdate();
    
    // Obter não lidas
    const unreadNotifications = result.current.getUnreadNotifications();
    
    // Verificar filtro
    expect(unreadNotifications.length).toBe(1);
    expect(unreadNotifications[0].read).toBe(false);
  });
});