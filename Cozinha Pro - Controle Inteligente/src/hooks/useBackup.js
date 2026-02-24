import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import * as firestoreService from '../services/firestoreService';
import useFeedback from './useFeedback';

/**
 * Hook personalizado para gerenciar backup de dados
 * @returns {Object} - Métodos e estado para gerenciar backups
 */
const useBackup = () => {
  const { showError, showSuccess } = useFeedback();
  
  // Estados para controle de backup
  const [isCreatingBackup, setIsCreatingBackup] = useState(false);
  const [isRestoringBackup, setIsRestoringBackup] = useState(false);
  const [backupHistory, setBackupHistory] = useState([]);
  const [autoBackupEnabled, setAutoBackupEnabled] = useState(false);
  const [autoBackupFrequency, setAutoBackupFrequency] = useState('weekly'); // daily, weekly, monthly
  const [lastBackupDate, setLastBackupDate] = useState(null);
  
  // Chaves para armazenamento local
  const BACKUP_HISTORY_KEY = 'backup_history';
  const AUTO_BACKUP_ENABLED_KEY = 'auto_backup_enabled';
  const AUTO_BACKUP_FREQUENCY_KEY = 'auto_backup_frequency';
  const LAST_BACKUP_DATE_KEY = 'last_backup_date';
  
  // Coleções a serem incluídas no backup
  const COLLECTIONS_TO_BACKUP = [
    'customers',
    'inventory',
    'orders',
    'sales',
    'products',
    'customer_segments',
    'customer_segment_mappings',
    'customer_feedback'
  ];

  // Carregar configurações salvas
  const loadSavedSettings = useCallback(async () => {
    try {
      // Carregar histórico de backups
      const savedHistory = await AsyncStorage.getItem(BACKUP_HISTORY_KEY);
      if (savedHistory) {
        setBackupHistory(JSON.parse(savedHistory));
      }
      
      // Carregar configuração de backup automático
      const savedAutoBackup = await AsyncStorage.getItem(AUTO_BACKUP_ENABLED_KEY);
      if (savedAutoBackup) {
        setAutoBackupEnabled(JSON.parse(savedAutoBackup));
      }
      
      // Carregar frequência de backup automático
      const savedFrequency = await AsyncStorage.getItem(AUTO_BACKUP_FREQUENCY_KEY);
      if (savedFrequency) {
        setAutoBackupFrequency(savedFrequency);
      }
      
      // Carregar data do último backup
      const savedLastBackup = await AsyncStorage.getItem(LAST_BACKUP_DATE_KEY);
      if (savedLastBackup) {
        setLastBackupDate(new Date(JSON.parse(savedLastBackup)));
      }
    } catch (error) {
      console.error('Erro ao carregar configurações de backup:', error);
    }
  }, []);
  
  // Salvar configurações atualizadas
  const saveSettings = useCallback(async () => {
    try {
      await AsyncStorage.setItem(BACKUP_HISTORY_KEY, JSON.stringify(backupHistory));
      await AsyncStorage.setItem(AUTO_BACKUP_ENABLED_KEY, JSON.stringify(autoBackupEnabled));
      await AsyncStorage.setItem(AUTO_BACKUP_FREQUENCY_KEY, autoBackupFrequency);
      if (lastBackupDate) {
        await AsyncStorage.setItem(LAST_BACKUP_DATE_KEY, JSON.stringify(lastBackupDate.toISOString()));
      }
    } catch (error) {
      console.error('Erro ao salvar configurações de backup:', error);
    }
  }, [backupHistory, autoBackupEnabled, autoBackupFrequency, lastBackupDate]);
  
  // Verificar e realizar backup automático se necessário
  const checkAndRunAutoBackup = useCallback(async () => {
    if (!autoBackupEnabled || !lastBackupDate) return;
    
    const now = new Date();
    const lastBackup = new Date(lastBackupDate);
    let shouldBackup = false;
    
    // Verificar se é hora de fazer backup com base na frequência
    switch (autoBackupFrequency) {
      case 'daily':
        // Backup diário: verificar se passou pelo menos 24 horas
        shouldBackup = (now.getTime() - lastBackup.getTime()) >= (24 * 60 * 60 * 1000);
        break;
      case 'weekly':
        // Backup semanal: verificar se passou pelo menos 7 dias
        shouldBackup = (now.getTime() - lastBackup.getTime()) >= (7 * 24 * 60 * 60 * 1000);
        break;
      case 'monthly':
        // Backup mensal: verificar se o mês mudou desde o último backup
        shouldBackup = now.getMonth() !== lastBackup.getMonth() || 
                       now.getFullYear() !== lastBackup.getFullYear();
        break;
      default:
        shouldBackup = false;
    }
    
    if (shouldBackup) {
      await createBackup(true);
    }
  }, [autoBackupEnabled, autoBackupFrequency, lastBackupDate]);
  
  // Efeito para carregar configurações ao iniciar
  useEffect(() => {
    loadSavedSettings();
  }, [loadSavedSettings]);
  
  // Efeito para salvar configurações quando mudam
  useEffect(() => {
    saveSettings();
  }, [backupHistory, autoBackupEnabled, autoBackupFrequency, lastBackupDate, saveSettings]);
  
  // Efeito para verificar backup automático periodicamente
  useEffect(() => {
    // Verificar no início
    checkAndRunAutoBackup();
    
    // Configurar verificação periódica a cada 6 horas
    const intervalId = setInterval(checkAndRunAutoBackup, 6 * 60 * 60 * 1000);
    
    return () => clearInterval(intervalId);
  }, [checkAndRunAutoBackup]);
  
  // Função para buscar dados de uma coleção
  const fetchCollectionData = useCallback(async (collectionName) => {
    try {
      const result = await firestoreService.getCollection(collectionName, {
        limit: 10000 // Definir um limite alto para obter todos os documentos
      });
      
      return result.documents || [];
    } catch (error) {
      console.error(`Erro ao buscar coleção ${collectionName}:`, error);
      return [];
    }
  }, []);
  
  // Criar um backup completo dos dados
  const createBackup = useCallback(async (isAutomatic = false) => {
    try {
      setIsCreatingBackup(true);
      
      const backupData = {
        timestamp: new Date().toISOString(),
        version: '1.0',
        isAutomatic,
        collections: {}
      };
      
      // Buscar dados de cada coleção
      for (const collection of COLLECTIONS_TO_BACKUP) {
        const documents = await fetchCollectionData(collection);
        backupData.collections[collection] = documents;
      }
      
      // Gerar nome do arquivo de backup
      const backupDate = new Date();
      const dateString = backupDate.toISOString().split('T')[0];
      const timeString = backupDate.toISOString().split('T')[1].substring(0, 8).replace(/:/g, '-');
      const backupFileName = `cozinha_pro_backup_${dateString}_${timeString}.json`;
      
      // Caminho do arquivo temporário
      const backupFilePath = `${FileSystem.documentDirectory}${backupFileName}`;
      
      // Salvar dados como arquivo JSON
      await FileSystem.writeAsStringAsync(
        backupFilePath,
        JSON.stringify(backupData, null, 2),
        { encoding: FileSystem.EncodingType.UTF8 }
      );
      
      // Registrar no histórico
      const newBackupEntry = {
        id: `backup_${Date.now()}`,
        fileName: backupFileName,
        filePath: backupFilePath,
        timestamp: backupDate.toISOString(),
        isAutomatic,
        collectionsCount: Object.keys(backupData.collections).length,
        documentsCount: Object.values(backupData.collections).reduce(
          (total, docs) => total + docs.length, 0
        )
      };
      
      // Atualizar histórico e data do último backup
      setBackupHistory(prev => [newBackupEntry, ...prev].slice(0, 20)); // Manter até 20 backups no histórico
      setLastBackupDate(backupDate);
      
      // Se não for automático, compartilhar o arquivo para download
      if (!isAutomatic) {
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(backupFilePath, {
            mimeType: 'application/json',
            dialogTitle: 'Salvar Backup',
            UTI: 'public.json'
          });
        } else {
          showError('Compartilhamento não disponível neste dispositivo');
        }
      }
      
      showSuccess(isAutomatic ? 'Backup automático realizado com sucesso' : 'Backup criado com sucesso');
      return newBackupEntry;
    } catch (error) {
      console.error('Erro ao criar backup:', error);
      showError('Falha ao criar backup');
      return null;
    } finally {
      setIsCreatingBackup(false);
    }
  }, [fetchCollectionData, backupHistory, showSuccess, showError]);
  
  // Restaurar backup a partir de um arquivo
  const restoreBackup = useCallback(async (filePath = null) => {
    try {
      setIsRestoringBackup(true);
      
      // Se não for fornecido um caminho, abrir seletor de arquivos
      let backupFilePath = filePath;
      if (!backupFilePath) {
        const result = await DocumentPicker.getDocumentAsync({
          type: 'application/json',
          copyToCacheDirectory: true
        });
        
        if (result.type === 'cancel') {
          setIsRestoringBackup(false);
          return false;
        }
        
        backupFilePath = result.uri;
      }
      
      // Ler o arquivo de backup
      const backupContent = await FileSystem.readAsStringAsync(backupFilePath);
      const backupData = JSON.parse(backupContent);
      
      // Verificar a versão e estrutura do backup
      if (!backupData.version || !backupData.collections) {
        showError('Arquivo de backup inválido ou corrompido');
        return false;
      }
      
      // Confirmar a restauração
      // Aqui, em um aplicativo real, você deveria mostrar um diálogo de confirmação
      
      // Restaurar cada coleção
      const collections = Object.keys(backupData.collections);
      let totalRestored = 0;
      
      for (const collection of collections) {
        const documents = backupData.collections[collection];
        
        for (const doc of documents) {
          const { id, ...data } = doc;
          
          try {
            // Tentar atualizar se existir, senão criar novo
            await firestoreService.updateDocument(collection, id, data);
          } catch (error) {
            // Se falhar ao atualizar, criar novo documento
            await firestoreService.createDocument(collection, data);
          }
          
          totalRestored++;
        }
      }
      
      showSuccess(`Backup restaurado com sucesso: ${totalRestored} documentos em ${collections.length} coleções`);
      return true;
    } catch (error) {
      console.error('Erro ao restaurar backup:', error);
      showError('Falha ao restaurar backup');
      return false;
    } finally {
      setIsRestoringBackup(false);
    }
  }, [showSuccess, showError]);
  
  // Restaurar a partir de um backup do histórico
  const restoreFromHistory = useCallback(async (backupId) => {
    const backup = backupHistory.find(b => b.id === backupId);
    if (!backup) {
      showError('Backup não encontrado no histórico');
      return false;
    }
    
    return await restoreBackup(backup.filePath);
  }, [backupHistory, restoreBackup, showError]);
  
  // Excluir um backup do histórico
  const deleteBackup = useCallback(async (backupId) => {
    try {
      const backup = backupHistory.find(b => b.id === backupId);
      if (!backup) {
        showError('Backup não encontrado no histórico');
        return false;
      }
      
      // Tentar excluir o arquivo
      try {
        await FileSystem.deleteAsync(backup.filePath);
      } catch (fileError) {
        console.warn('Não foi possível excluir o arquivo de backup:', fileError);
        // Continuar mesmo se o arquivo não puder ser excluído
      }
      
      // Remover do histórico
      setBackupHistory(prev => prev.filter(b => b.id !== backupId));
      showSuccess('Backup excluído com sucesso');
      return true;
    } catch (error) {
      console.error('Erro ao excluir backup:', error);
      showError('Falha ao excluir backup');
      return false;
    }
  }, [backupHistory, showSuccess, showError]);
  
  // Alternar backup automático
  const toggleAutoBackup = useCallback((enabled = null) => {
    const newValue = enabled !== null ? enabled : !autoBackupEnabled;
    setAutoBackupEnabled(newValue);
    showSuccess(newValue ? 'Backup automático ativado' : 'Backup automático desativado');
  }, [autoBackupEnabled, showSuccess]);
  
  // Definir frequência de backup automático
  const setBackupFrequency = useCallback((frequency) => {
    if (!['daily', 'weekly', 'monthly'].includes(frequency)) {
      showError('Frequência de backup inválida');
      return;
    }
    
    setAutoBackupFrequency(frequency);
    showSuccess(`Frequência de backup definida para ${frequency}`);
  }, [showSuccess, showError]);
  
  // Verificar se é hora de fazer backup com base na frequência
  const isBackupDue = useCallback(() => {
    if (!lastBackupDate) return true;
    
    const now = new Date();
    const lastBackup = new Date(lastBackupDate);
    
    switch (autoBackupFrequency) {
      case 'daily':
        return (now.getTime() - lastBackup.getTime()) >= (24 * 60 * 60 * 1000);
      case 'weekly':
        return (now.getTime() - lastBackup.getTime()) >= (7 * 24 * 60 * 60 * 1000);
      case 'monthly':
        return now.getMonth() !== lastBackup.getMonth() || 
               now.getFullYear() !== lastBackup.getFullYear();
      default:
        return false;
    }
  }, [lastBackupDate, autoBackupFrequency]);
  
  return {
    // Estados
    isCreatingBackup,
    isRestoringBackup,
    backupHistory,
    autoBackupEnabled,
    autoBackupFrequency,
    lastBackupDate,
    isBackupDue: isBackupDue(),
    
    // Ações
    createBackup,
    restoreBackup,
    restoreFromHistory,
    deleteBackup,
    toggleAutoBackup,
    setBackupFrequency
  };
};

export default useBackup; 