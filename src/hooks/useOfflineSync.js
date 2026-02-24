import { useState, useEffect, useCallback } from 'react';
import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as firestoreService from '../services/firestoreService';
import useFeedback from './useFeedback';
import useCache from './useCache';

/**
 * Hook personalizado para gerenciar sincronização offline
 * @returns {Object} - Métodos e estado para gerenciar sincronização offline
 */
const useOfflineSync = () => {
  const { showError, showSuccess } = useFeedback();
  const { clearCache } = useCache();
  
  // Estado da conexão e sincronização
  const [isOnline, setIsOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingOperations, setPendingOperations] = useState([]);
  const [lastSyncTimestamp, setLastSyncTimestamp] = useState(null);
  const [offlineMode, setOfflineMode] = useState(false);
  const [syncStats, setSyncStats] = useState({
    pendingChanges: 0,
    lastSync: null,
    syncSuccess: 0,
    syncErrors: 0
  });
  
  // Chaves AsyncStorage para armazenamento persistente
  const PENDING_OPERATIONS_KEY = 'offline_pending_operations';
  const LAST_SYNC_KEY = 'offline_last_sync';
  const OFFLINE_MODE_KEY = 'offline_mode_enabled';
  
  // Carregar dados salvos do AsyncStorage
  const loadPersistedData = useCallback(async () => {
    try {
      // Carregar operações pendentes
      const savedOperations = await AsyncStorage.getItem(PENDING_OPERATIONS_KEY);
      if (savedOperations) {
        const operations = JSON.parse(savedOperations);
        setPendingOperations(operations);
        
        // Atualizar estatísticas
        setSyncStats(prev => ({
          ...prev,
          pendingChanges: operations.length
        }));
      }
      
      // Carregar timestamp da última sincronização
      const savedTimestamp = await AsyncStorage.getItem(LAST_SYNC_KEY);
      if (savedTimestamp) {
        const timestamp = JSON.parse(savedTimestamp);
        setLastSyncTimestamp(timestamp);
        
        // Atualizar estatísticas
        setSyncStats(prev => ({
          ...prev,
          lastSync: new Date(timestamp)
        }));
      }
      
      // Carregar configuração do modo offline
      const savedOfflineMode = await AsyncStorage.getItem(OFFLINE_MODE_KEY);
      if (savedOfflineMode) {
        setOfflineMode(JSON.parse(savedOfflineMode));
      }
      
    } catch (error) {
      console.error('Erro ao carregar dados offline:', error);
    }
  }, []);
  
  // Monitorar conectividade de rede
  useEffect(() => {
    // Função para lidar com mudanças no estado da conexão
    const handleConnectivityChange = (state) => {
      const online = state.isConnected && state.isInternetReachable;
      setIsOnline(online);
      
      // Se ficou online e não está em modo offline forçado, sincronizar
      if (online && !offlineMode && pendingOperations.length > 0) {
        syncPendingOperations();
      }
    };
    
    // Assinar às mudanças de conectividade
    const unsubscribe = NetInfo.addEventListener(handleConnectivityChange);
    
    // Verificar estado inicial
    NetInfo.fetch().then(state => {
      setIsOnline(state.isConnected && state.isInternetReachable);
    });
    
    // Carregar dados persistidos
    loadPersistedData();
    
    // Cancelar inscrição ao desmontar
    return () => {
      unsubscribe();
    };
  }, [offlineMode, pendingOperations, loadPersistedData]);
  
  // Salvar operações pendentes no AsyncStorage
  const savePendingOperations = useCallback(async (operations) => {
    try {
      await AsyncStorage.setItem(PENDING_OPERATIONS_KEY, JSON.stringify(operations));
      
      // Atualizar estatísticas
      setSyncStats(prev => ({
        ...prev,
        pendingChanges: operations.length
      }));
    } catch (error) {
      console.error('Erro ao salvar operações pendentes:', error);
    }
  }, []);
  
  // Salvar timestamp da última sincronização
  const saveLastSyncTimestamp = useCallback(async (timestamp) => {
    try {
      const syncTime = timestamp || new Date().getTime();
      await AsyncStorage.setItem(LAST_SYNC_KEY, JSON.stringify(syncTime));
      setLastSyncTimestamp(syncTime);
      
      // Atualizar estatísticas
      setSyncStats(prev => ({
        ...prev,
        lastSync: new Date(syncTime)
      }));
    } catch (error) {
      console.error('Erro ao salvar timestamp de sincronização:', error);
    }
  }, []);
  
  // Salvar configuração do modo offline
  const saveOfflineMode = useCallback(async (enabled) => {
    try {
      await AsyncStorage.setItem(OFFLINE_MODE_KEY, JSON.stringify(enabled));
    } catch (error) {
      console.error('Erro ao salvar configuração do modo offline:', error);
    }
  }, []);
  
  // Adicionar uma operação pendente
  const addPendingOperation = useCallback(async (operation) => {
    try {
      // Gerar ID único para a operação
      const operationId = `op_${new Date().getTime()}_${Math.floor(Math.random() * 1000)}`;
      
      // Criar objeto de operação com timestamp
      const newOperation = {
        id: operationId,
        ...operation,
        timestamp: new Date().getTime(),
        status: 'pending'
      };
      
      // Adicionar à lista de operações pendentes
      const updatedOperations = [...pendingOperations, newOperation];
      setPendingOperations(updatedOperations);
      
      // Persistir operações atualizadas
      await savePendingOperations(updatedOperations);
      
      return operationId;
    } catch (error) {
      console.error('Erro ao adicionar operação pendente:', error);
      return null;
    }
  }, [pendingOperations, savePendingOperations]);
  
  // Executar uma operação no Firestore
  const executeOperation = useCallback(async (operation) => {
    try {
      const { type, collection, data, docId } = operation;
      
      switch (type) {
        case 'create': {
          const result = await firestoreService.createDocument(collection, data);
          return result;
        }
        case 'update': {
          await firestoreService.updateDocument(collection, docId, data);
          return { success: true, docId };
        }
        case 'delete': {
          await firestoreService.deleteDocument(collection, docId);
          return { success: true, docId };
        }
        case 'batch': {
          // Processar lote de operações
          const batchOperations = operation.operations || [];
          const results = [];
          
          for (const op of batchOperations) {
            const result = await executeOperation(op);
            results.push(result);
          }
          
          return { success: true, results };
        }
        default:
          throw new Error(`Tipo de operação não suportado: ${type}`);
      }
    } catch (error) {
      console.error('Erro ao executar operação:', error);
      throw error;
    }
  }, []);
  
  // Sincronizar operações pendentes
  const syncPendingOperations = useCallback(async () => {
    // Verificar se está online
    if (!isOnline || offlineMode) {
      showError('Sincronização não é possível: dispositivo offline ou modo offline ativado');
      return false;
    }
    
    // Verificar se há operações pendentes
    if (pendingOperations.length === 0) {
      saveLastSyncTimestamp();
      return true;
    }
    
    setIsSyncing(true);
    let successCount = 0;
    let errorCount = 0;
    
    try {
      // Ordenar operações por timestamp para manter ordem de operações
      const sortedOperations = [...pendingOperations].sort((a, b) => a.timestamp - b.timestamp);
      const remainingOperations = [];
      
      // Processar cada operação pendente
      for (const operation of sortedOperations) {
        try {
          // Tentar executar a operação
          await executeOperation(operation);
          
          // Operação bem-sucedida
          successCount++;
        } catch (error) {
          // Operação falhou, manter na lista para tentar novamente
          remainingOperations.push({
            ...operation,
            lastAttempt: new Date().getTime(),
            error: error.message
          });
          
          errorCount++;
        }
      }
      
      // Atualizar lista de operações pendentes
      setPendingOperations(remainingOperations);
      await savePendingOperations(remainingOperations);
      
      // Atualizar timestamp da última sincronização
      saveLastSyncTimestamp();
      
      // Atualizar estatísticas
      setSyncStats(prev => ({
        ...prev,
        syncSuccess: prev.syncSuccess + successCount,
        syncErrors: prev.syncErrors + errorCount,
      }));
      
      // Limpar cache após sincronização bem-sucedida para garantir dados atualizados
      if (successCount > 0) {
        await clearCache();
      }
      
      // Feedback para o usuário
      if (remainingOperations.length === 0) {
        showSuccess('Sincronização concluída com sucesso!');
      } else {
        showError(`Sincronização parcial: ${successCount} operações concluídas, ${errorCount} com erro`);
      }
      
      return remainingOperations.length === 0;
    } catch (error) {
      console.error('Erro durante a sincronização:', error);
      showError('Falha na sincronização');
      return false;
    } finally {
      setIsSyncing(false);
    }
  }, [isOnline, offlineMode, pendingOperations, savePendingOperations, saveLastSyncTimestamp, executeOperation, clearCache, showSuccess, showError]);
  
  // Criar documento com suporte offline
  const createDocument = useCallback(async (collection, data) => {
    // Se estiver online e não em modo offline forçado, tentar criar diretamente
    if (isOnline && !offlineMode) {
      try {
        const result = await firestoreService.createDocument(collection, data);
        return { success: true, online: true, data: result };
      } catch (error) {
        console.error('Erro ao criar documento online:', error);
        
        // Em caso de falha, salvar como operação pendente
        const operationId = await addPendingOperation({
          type: 'create',
          collection,
          data
        });
        
        showError('Documento salvo offline e será sincronizado quando houver conexão');
        return { success: true, online: false, operationId };
      }
    } else {
      // Salvar como operação pendente para sincronização posterior
      const operationId = await addPendingOperation({
        type: 'create',
        collection,
        data
      });
      
      return { success: true, online: false, operationId };
    }
  }, [isOnline, offlineMode, addPendingOperation, showError]);
  
  // Atualizar documento com suporte offline
  const updateDocument = useCallback(async (collection, docId, data) => {
    // Se estiver online e não em modo offline forçado, tentar atualizar diretamente
    if (isOnline && !offlineMode) {
      try {
        await firestoreService.updateDocument(collection, docId, data);
        return { success: true, online: true };
      } catch (error) {
        console.error('Erro ao atualizar documento online:', error);
        
        // Em caso de falha, salvar como operação pendente
        const operationId = await addPendingOperation({
          type: 'update',
          collection,
          docId,
          data
        });
        
        showError('Atualização salva offline e será sincronizada quando houver conexão');
        return { success: true, online: false, operationId };
      }
    } else {
      // Salvar como operação pendente para sincronização posterior
      const operationId = await addPendingOperation({
        type: 'update',
        collection,
        docId,
        data
      });
      
      return { success: true, online: false, operationId };
    }
  }, [isOnline, offlineMode, addPendingOperation, showError]);
  
  // Excluir documento com suporte offline
  const deleteDocument = useCallback(async (collection, docId) => {
    // Se estiver online e não em modo offline forçado, tentar excluir diretamente
    if (isOnline && !offlineMode) {
      try {
        await firestoreService.deleteDocument(collection, docId);
        return { success: true, online: true };
      } catch (error) {
        console.error('Erro ao excluir documento online:', error);
        
        // Em caso de falha, salvar como operação pendente
        const operationId = await addPendingOperation({
          type: 'delete',
          collection,
          docId
        });
        
        showError('Exclusão salva offline e será sincronizada quando houver conexão');
        return { success: true, online: false, operationId };
      }
    } else {
      // Salvar como operação pendente para sincronização posterior
      const operationId = await addPendingOperation({
        type: 'delete',
        collection,
        docId
      });
      
      return { success: true, online: false, operationId };
    }
  }, [isOnline, offlineMode, addPendingOperation, showError]);
  
  // Limpar todas as operações pendentes
  const clearPendingOperations = useCallback(async () => {
    setPendingOperations([]);
    await savePendingOperations([]);
    showSuccess('Operações pendentes removidas');
    
    return true;
  }, [savePendingOperations, showSuccess]);
  
  // Alternar modo offline
  const toggleOfflineMode = useCallback(async (enabled) => {
    const newValue = typeof enabled === 'boolean' ? enabled : !offlineMode;
    setOfflineMode(newValue);
    await saveOfflineMode(newValue);
    
    // Feedback para o usuário
    if (newValue) {
      showSuccess('Modo offline ativado');
    } else {
      showSuccess('Modo offline desativado');
      
      // Se voltou ao modo online e tem operações pendentes, sincronizar
      if (isOnline && pendingOperations.length > 0) {
        await syncPendingOperations();
      }
    }
    
    return newValue;
  }, [offlineMode, saveOfflineMode, isOnline, pendingOperations, syncPendingOperations, showSuccess]);
  
  // Forçar sincronização manual
  const forceSync = useCallback(async () => {
    // Verificar se está online
    if (!isOnline) {
      showError('Não é possível sincronizar: sem conexão com a internet');
      return false;
    }
    
    // Verificar se o modo offline está ativado
    if (offlineMode) {
      showError('Sincronização desativada: modo offline está ativo');
      return false;
    }
    
    // Iniciar sincronização
    return await syncPendingOperations();
  }, [isOnline, offlineMode, syncPendingOperations, showError]);
  
  return {
    // Estado
    isOnline,
    isSyncing,
    offlineMode,
    pendingOperations,
    lastSyncTimestamp,
    syncStats,
    
    // Métodos de controle
    toggleOfflineMode,
    forceSync,
    clearPendingOperations,
    
    // Métodos para operações com suporte offline
    createDocument,
    updateDocument,
    deleteDocument
  };
};

export default useOfflineSync; 