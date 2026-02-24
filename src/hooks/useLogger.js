import { useCallback } from 'react';
import loggerService from '../utils/loggerService';

/**
 * Hook para utilizar o serviço de logs na aplicação
 * Fornece funções simplificadas para registrar logs de diferentes níveis
 */
export const useLogger = () => {
  // Registrar log de informação
  const logInfo = useCallback((category, message, data = {}) => {
    return loggerService.info(category, message, data);
  }, []);

  // Registrar log de aviso
  const logWarning = useCallback((category, message, data = {}) => {
    return loggerService.warning(category, message, data);
  }, []);

  // Registrar log de erro
  const logError = useCallback((category, message, data = {}) => {
    return loggerService.error(category, message, data);
  }, []);

  // Registrar log de depuração (apenas em ambiente de desenvolvimento)
  const logDebug = useCallback((category, message, data = {}) => {
    return loggerService.debug(category, message, data);
  }, []);

  // Buscar logs com filtros
  const getLogs = useCallback((options = {}) => {
    return loggerService.getLogs(options);
  }, []);

  // Sincronizar logs offline
  const syncOfflineLogs = useCallback(() => {
    return loggerService.syncOfflineLogs();
  }, []);

  return {
    logInfo,
    logWarning,
    logError,
    logDebug,
    getLogs,
    syncOfflineLogs,
    // Expor categorias e níveis para facilitar o uso
    categories: loggerService.categories,
    levels: loggerService.levels
  };
};

export default useLogger;