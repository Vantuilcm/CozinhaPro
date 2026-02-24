import { firebase } from '../firebase/config';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Serviço de logs para rastreamento de ações e erros no sistema
 * Permite registrar logs no Firestore e localmente para análise e depuração
 */
const loggerService = {
  // Níveis de log
  levels: {
    INFO: 'info',
    WARNING: 'warning',
    ERROR: 'error',
    DEBUG: 'debug'
  },
  
  // Categorias de log
  categories: {
    INVENTORY: 'inventory',
    ORDER: 'order',
    USER: 'user',
    SYSTEM: 'system',
    PAYMENT: 'payment',
    SYNC: 'sync'
  },
  
  /**
   * Registra um log no sistema
   * @param {string} level - Nível do log (info, warning, error, debug)
   * @param {string} category - Categoria do log
   * @param {string} message - Mensagem descritiva
   * @param {Object} data - Dados adicionais relacionados ao log
   * @returns {Promise<string>} - ID do log criado
   */
  log: async (level, category, message, data = {}) => {
    try {
      // Criar objeto de log
      const logEntry = {
        level: level || loggerService.levels.INFO,
        category: category || loggerService.categories.SYSTEM,
        message,
        timestamp: new Date(),
        data,
        userId: firebase.auth().currentUser?.uid || 'anonymous'
      };
      
      // Salvar no Firestore se estiver online
      let logId = null;
      try {
        const logRef = await firebase.firestore().collection('system_logs').add(logEntry);
        logId = logRef.id;
      } catch (firestoreError) {
        // Se falhar ao salvar no Firestore, salvar apenas localmente
        console.warn('Não foi possível salvar log no Firestore:', firestoreError);
      }
      
      // Salvar localmente para persistência offline
      await loggerService.saveLogLocally(logEntry);
      
      // Se for erro, também registrar no console para facilitar depuração
      if (level === loggerService.levels.ERROR) {
        console.error(`[${category}] ${message}`, data);
      } else if (level === loggerService.levels.DEBUG) {
        console.debug(`[${category}] ${message}`, data);
      }
      
      return logId;
    } catch (error) {
      console.error('Erro ao registrar log:', error);
      return null;
    }
  },
  
  /**
   * Salva um log localmente usando AsyncStorage
   * @param {Object} logEntry - Entrada de log a ser salva
   */
  saveLogLocally: async (logEntry) => {
    try {
      // Obter logs existentes
      const logsJson = await AsyncStorage.getItem('offline_logs');
      let logs = logsJson ? JSON.parse(logsJson) : [];
      
      // Adicionar novo log
      logs.push({
        ...logEntry,
        timestamp: logEntry.timestamp.toISOString(), // Converter data para string
        localId: Date.now().toString() // ID local para referência
      });
      
      // Limitar quantidade de logs armazenados localmente (manter últimos 1000)
      if (logs.length > 1000) {
        logs = logs.slice(logs.length - 1000);
      }
      
      // Salvar logs atualizados
      await AsyncStorage.setItem('offline_logs', JSON.stringify(logs));
    } catch (error) {
      console.error('Erro ao salvar log localmente:', error);
    }
  },
  
  /**
   * Sincroniza logs locais com o Firestore quando a conexão é restaurada
   * @returns {Promise<number>} - Número de logs sincronizados
   */
  syncOfflineLogs: async () => {
    try {
      // Obter logs locais
      const logsJson = await AsyncStorage.getItem('offline_logs');
      if (!logsJson) return 0;
      
      const logs = JSON.parse(logsJson);
      const unsyncedLogs = logs.filter(log => !log.synced);
      
      if (unsyncedLogs.length === 0) return 0;
      
      // Criar batch para operações em lote
      const batch = firebase.firestore().batch();
      let syncCount = 0;
      
      // Adicionar cada log não sincronizado ao batch
      for (const log of unsyncedLogs) {
        // Remover propriedades locais
        const { localId, synced, ...logData } = log;
        
        // Converter string de data de volta para timestamp do Firestore
        logData.timestamp = firebase.firestore.Timestamp.fromDate(new Date(logData.timestamp));
        
        // Adicionar ao batch
        const logRef = firebase.firestore().collection('system_logs').doc();
        batch.set(logRef, logData);
        
        // Marcar como sincronizado
        log.synced = true;
        syncCount++;
      }
      
      // Executar batch
      await batch.commit();
      
      // Atualizar logs locais
      await AsyncStorage.setItem('offline_logs', JSON.stringify(logs));
      
      return syncCount;
    } catch (error) {
      console.error('Erro ao sincronizar logs offline:', error);
      return 0;
    }
  },
  
  /**
   * Registra um log de informação
   * @param {string} category - Categoria do log
   * @param {string} message - Mensagem descritiva
   * @param {Object} data - Dados adicionais
   */
  info: (category, message, data = {}) => {
    return loggerService.log(loggerService.levels.INFO, category, message, data);
  },
  
  /**
   * Registra um log de aviso
   * @param {string} category - Categoria do log
   * @param {string} message - Mensagem descritiva
   * @param {Object} data - Dados adicionais
   */
  warning: (category, message, data = {}) => {
    return loggerService.log(loggerService.levels.WARNING, category, message, data);
  },
  
  /**
   * Registra um log de erro
   * @param {string} category - Categoria do log
   * @param {string} message - Mensagem descritiva
   * @param {Object} data - Dados adicionais
   */
  error: (category, message, data = {}) => {
    return loggerService.log(loggerService.levels.ERROR, category, message, data);
  },
  
  /**
   * Registra um log de depuração (apenas em ambiente de desenvolvimento)
   * @param {string} category - Categoria do log
   * @param {string} message - Mensagem descritiva
   * @param {Object} data - Dados adicionais
   */
  debug: (category, message, data = {}) => {
    // Verificar se está em ambiente de desenvolvimento
    if (__DEV__) {
      return loggerService.log(loggerService.levels.DEBUG, category, message, data);
    }
    return null;
  },
  
  /**
   * Obtém logs do sistema com filtros
   * @param {Object} options - Opções de filtro
   * @returns {Promise<Array>} - Lista de logs
   */
  getLogs: async (options = {}) => {
    try {
      let query = firebase.firestore().collection('system_logs');
      
      // Aplicar filtros
      if (options.level) {
        query = query.where('level', '==', options.level);
      }
      
      if (options.category) {
        query = query.where('category', '==', options.category);
      }
      
      if (options.startDate) {
        query = query.where('timestamp', '>=', new Date(options.startDate));
      }
      
      if (options.endDate) {
        query = query.where('timestamp', '<=', new Date(options.endDate));
      }
      
      // Ordenar por timestamp decrescente
      query = query.orderBy('timestamp', 'desc');
      
      // Limitar quantidade
      if (options.limit) {
        query = query.limit(options.limit);
      }
      
      // Executar consulta
      const snapshot = await query.get();
      const logs = [];
      
      snapshot.forEach(doc => {
        const log = doc.data();
        log.id = doc.id;
        logs.push(log);
      });
      
      return logs;
    } catch (error) {
      console.error('Erro ao buscar logs:', error);
      return [];
    }
  }
};

export default loggerService;