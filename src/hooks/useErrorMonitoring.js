import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import NetInfo from '@react-native-community/netinfo';
import useFeedback from './useFeedback';

/**
 * Hook personalizado para monitoramento de erros
 * @returns {Object} - Métodos e estado para monitorar erros
 */
const useErrorMonitoring = () => {
  const { showError } = useFeedback();
  
  // Estados para monitoramento de erros
  const [errors, setErrors] = useState([]);
  const [isExportingLogs, setIsExportingLogs] = useState(false);
  const [isEnabled, setIsEnabled] = useState(true);
  const [severityFilter, setSeverityFilter] = useState('all'); // all, warning, error, critical
  const [maxErrorsStored, setMaxErrorsStored] = useState(100);
  
  // Chaves para armazenamento local
  const ERRORS_KEY = 'error_logs';
  const ERROR_MONITORING_ENABLED_KEY = 'error_monitoring_enabled';
  const MAX_ERRORS_STORED_KEY = 'max_errors_stored';
  
  // Carregar configurações e erros salvos
  const loadSavedData = useCallback(async () => {
    try {
      // Carregar erros
      const savedErrors = await AsyncStorage.getItem(ERRORS_KEY);
      if (savedErrors) {
        setErrors(JSON.parse(savedErrors));
      }
      
      // Carregar configuração de monitoramento
      const savedEnabled = await AsyncStorage.getItem(ERROR_MONITORING_ENABLED_KEY);
      if (savedEnabled !== null) {
        setIsEnabled(JSON.parse(savedEnabled));
      }
      
      // Carregar configuração de máximo de erros armazenados
      const savedMaxErrors = await AsyncStorage.getItem(MAX_ERRORS_STORED_KEY);
      if (savedMaxErrors !== null) {
        setMaxErrorsStored(parseInt(savedMaxErrors, 10));
      }
    } catch (error) {
      console.error('Erro ao carregar dados de monitoramento:', error);
    }
  }, []);
  
  // Salvar erros e configurações
  const saveData = useCallback(async () => {
    try {
      await AsyncStorage.setItem(ERRORS_KEY, JSON.stringify(errors));
      await AsyncStorage.setItem(ERROR_MONITORING_ENABLED_KEY, JSON.stringify(isEnabled));
      await AsyncStorage.setItem(MAX_ERRORS_STORED_KEY, maxErrorsStored.toString());
    } catch (error) {
      console.error('Erro ao salvar dados de monitoramento:', error);
    }
  }, [errors, isEnabled, maxErrorsStored]);
  
  // Efeito para carregar dados ao iniciar
  useEffect(() => {
    loadSavedData();
  }, [loadSavedData]);
  
  // Efeito para salvar dados quando mudam
  useEffect(() => {
    saveData();
  }, [errors, isEnabled, maxErrorsStored, saveData]);
  
  // Capturar um erro
  const captureError = useCallback((error, options = {}) => {
    if (!isEnabled) return;
    
    try {
      const {
        context = 'app',
        severity = 'error',
        metadata = {},
        component = null,
        userId = null,
      } = options;
      
      // Criar objeto de erro
      const errorObj = {
        id: `error_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        message: error.message || String(error),
        stack: error.stack,
        timestamp: new Date().toISOString(),
        context,
        severity,
        component,
        userId,
        metadata: {
          ...metadata,
          platform: 'react-native',
          appVersion: '1.0.0', // Idealmente buscado dinamicamente
          deviceInfo: 'Informações do dispositivo', // Idealmente buscado dinamicamente
        }
      };
      
      // Adicionar erro à lista e limitar o número máximo de erros armazenados
      setErrors(prev => [errorObj, ...prev].slice(0, maxErrorsStored));
      
      // Se for um erro crítico, mostrar feedback ao usuário
      if (severity === 'critical') {
        showError('Ocorreu um erro crítico. Nossa equipe foi notificada.');
      }
      
      // Aqui seria feito o envio para um serviço de rastreamento de erros
      // como Sentry, Bugsnag, Firebase Crashlytics, etc.
      
      return errorObj.id;
    } catch (e) {
      console.error('Erro ao capturar erro:', e);
      return null;
    }
  }, [isEnabled, maxErrorsStored, showError]);
  
  // Capturar erro com informações do usuário
  const captureErrorWithUser = useCallback((error, userId, options = {}) => {
    return captureError(error, { ...options, userId });
  }, [captureError]);
  
  // Capturar e registrar exceções não tratadas
  const setupGlobalErrorHandler = useCallback(() => {
    if (!isEnabled) return () => {};
    
    // Manipulador para erros não tratados
    const errorHandler = (error, isFatal) => {
      captureError(error, {
        context: 'global',
        severity: isFatal ? 'critical' : 'error',
        metadata: { isFatal }
      });
    };
    
    // Registrar manipulador global
    const originalHandler = ErrorUtils.getGlobalHandler();
    
    ErrorUtils.setGlobalHandler((error, isFatal) => {
      errorHandler(error, isFatal);
      originalHandler(error, isFatal);
    });
    
    // Retornar função para restaurar o manipulador original
    return () => {
      ErrorUtils.setGlobalHandler(originalHandler);
    };
  }, [isEnabled, captureError]);
  
  // Registrar manipulador global ao montar
  useEffect(() => {
    const cleanup = setupGlobalErrorHandler();
    return cleanup;
  }, [setupGlobalErrorHandler]);
  
  // Limpar todos os erros
  const clearErrors = useCallback(() => {
    setErrors([]);
  }, []);
  
  // Exportar logs de erro para arquivo
  const exportErrorLogs = useCallback(async () => {
    try {
      setIsExportingLogs(true);
      
      const connectionState = await NetInfo.fetch();
      const isConnected = connectionState.isConnected && connectionState.isInternetReachable;
      
      // Preparar os dados do log
      const logData = {
        timestamp: new Date().toISOString(),
        appVersion: '1.0.0',
        errors,
        deviceInfo: {
          isConnected,
          connectionType: connectionState.type,
          // Adicionar mais informações do dispositivo aqui
        }
      };
      
      // Gerar nome do arquivo
      const dateStr = new Date().toISOString().split('T')[0];
      const timeStr = new Date().toISOString().split('T')[1].substring(0, 8).replace(/:/g, '-');
      const filename = `cozinha_pro_error_logs_${dateStr}_${timeStr}.json`;
      
      // Caminho do arquivo
      const filePath = `${FileSystem.documentDirectory}${filename}`;
      
      // Escrever arquivo
      await FileSystem.writeAsStringAsync(
        filePath, 
        JSON.stringify(logData, null, 2),
        { encoding: FileSystem.EncodingType.UTF8 }
      );
      
      // Compartilhar arquivo
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(filePath, {
          mimeType: 'application/json',
          dialogTitle: 'Exportar Logs de Erro',
          UTI: 'public.json'
        });
      } else {
        throw new Error('Compartilhamento não disponível neste dispositivo');
      }
      
      return { success: true, filePath };
    } catch (error) {
      console.error('Erro ao exportar logs de erro:', error);
      showError('Falha ao exportar logs de erro');
      return { success: false, error };
    } finally {
      setIsExportingLogs(false);
    }
  }, [errors, showError]);
  
  // Alternar o estado de monitoramento de erros
  const toggleErrorMonitoring = useCallback((newState) => {
    if (newState !== undefined) {
      setIsEnabled(newState);
    } else {
      setIsEnabled(prev => !prev);
    }
    
    // Salvar a configuração
    try {
      AsyncStorage.setItem(ERROR_MONITORING_ENABLED_KEY, JSON.stringify(newState !== undefined ? newState : !isEnabled));
    } catch (error) {
      console.error('Erro ao salvar configuração de monitoramento:', error);
    }
    
    return newState !== undefined ? newState : !isEnabled;
  }, [isEnabled]);
  
  // Configurar máximo de erros armazenados
  const setMaxErrors = useCallback((max) => {
    if (typeof max === 'number' && max > 0) {
      setMaxErrorsStored(max);
      
      // Se o novo limite for menor que o número atual de erros, truncar a lista
      if (errors.length > max) {
        setErrors(prev => prev.slice(0, max));
      }
    }
  }, [errors.length]);
  
  // Filtrar erros por severidade
  const getFilteredErrors = useCallback(() => {
    if (severityFilter === 'all') {
      return errors;
    }
    
    return errors.filter(error => error.severity === severityFilter);
  }, [errors, severityFilter]);
  
  // Obter estatísticas de erros
  const getErrorStats = useCallback(() => {
    const totalErrors = errors.length;
    const lastError = errors[0] || null;
    
    // Contar por severidade
    const countBySeverity = errors.reduce((counts, error) => {
      const severity = error.severity || 'unknown';
      counts[severity] = (counts[severity] || 0) + 1;
      return counts;
    }, {});
    
    // Contar por contexto
    const countByContext = errors.reduce((counts, error) => {
      const context = error.context || 'unknown';
      counts[context] = (counts[context] || 0) + 1;
      return counts;
    }, {});
    
    // Calcular erros hoje
    const today = new Date().toISOString().split('T')[0];
    const errorsToday = errors.filter(error => 
      error.timestamp && error.timestamp.split('T')[0] === today
    ).length;
    
    return {
      totalErrors,
      lastError,
      countBySeverity,
      countByContext,
      errorsToday
    };
  }, [errors]);
  
  return {
    errors,
    isExportingLogs,
    isEnabled,
    severityFilter,
    maxErrorsStored,
    getFilteredErrors,
    getErrorStats,
    captureError,
    captureErrorWithUser,
    clearErrors,
    exportErrorLogs,
    toggleErrorMonitoring,
    setMaxErrors,
    setSeverityFilter,
    setupGlobalErrorHandler,
    diagnosticsEnabled: isEnabled
  };
};

export default useErrorMonitoring; 