import { useState, useEffect, useCallback } from 'react';
import PerformanceOptimizer from '../utils/PerformanceOptimizer';
import { useFeedback } from './useFeedback';

/**
 * Hook para utilizar o otimizador de performance nos componentes
 * @returns {Object} Métodos e estado do otimizador de performance
 */
export const usePerformanceOptimizer = () => {
  const [isEnabled, setIsEnabled] = useState(PerformanceOptimizer.optimizationEnabled);
  const [config, setConfig] = useState(PerformanceOptimizer.config);
  const [analyzing, setAnalyzing] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const { showSuccess, showError } = useFeedback();

  // Sincronizar estado com o otimizador
  useEffect(() => {
    setIsEnabled(PerformanceOptimizer.optimizationEnabled);
    setConfig(PerformanceOptimizer.config);
  }, []);

  /**
   * Atualiza a configuração do otimizador
   * @param {Object} newConfig Nova configuração
   */
  const updateConfig = useCallback(async (newConfig) => {
    try {
      await PerformanceOptimizer.updateConfig(newConfig);
      setConfig({ ...PerformanceOptimizer.config });
      return true;
    } catch (error) {
      console.error('Erro ao atualizar configuração:', error);
      return false;
    }
  }, []);

  /**
   * Habilita ou desabilita a otimização de performance
   * @param {boolean} enabled Status de habilitação
   */
  const toggleOptimization = useCallback(async (enabled = !isEnabled) => {
    try {
      await PerformanceOptimizer.setOptimizationEnabled(enabled);
      setIsEnabled(enabled);
      showSuccess(enabled ? 'Otimização de performance habilitada' : 'Otimização de performance desabilitada');
      return true;
    } catch (error) {
      console.error('Erro ao alterar status de otimização:', error);
      showError('Erro ao alterar configuração de otimização');
      return false;
    }
  }, [isEnabled, showSuccess, showError]);

  /**
   * Executa análise de performance do aplicativo
   */
  const analyzePerformance = useCallback(async () => {
    if (analyzing) return null;
    
    try {
      setAnalyzing(true);
      const result = await PerformanceOptimizer.analyzePerformance();
      setAnalysisResult(result);
      return result;
    } catch (error) {
      console.error('Erro na análise de performance:', error);
      showError('Erro ao analisar performance');
      return null;
    } finally {
      setAnalyzing(false);
    }
  }, [analyzing, showError]);

  /**
   * Aplica as otimizações recomendadas automaticamente
   */
  const applyRecommendedOptimizations = useCallback(async () => {
    if (optimizing) return false;
    
    try {
      setOptimizing(true);
      const result = await PerformanceOptimizer.applyRecommendedOptimizations();
      
      if (result.applied) {
        setConfig({ ...PerformanceOptimizer.config });
        showSuccess('Otimizações aplicadas com sucesso');
        return true;
      } else {
        showError(`Não foi possível aplicar otimizações: ${result.reason}`);
        return false;
      }
    } catch (error) {
      console.error('Erro ao aplicar otimizações:', error);
      showError('Erro ao aplicar otimizações');
      return false;
    } finally {
      setOptimizing(false);
    }
  }, [optimizing, showSuccess, showError]);

  /**
   * Exporta as funções utilitárias do otimizador para uso direto nos componentes
   */
  const optimizerUtils = {
    debounce: PerformanceOptimizer.debounce.bind(PerformanceOptimizer),
    throttle: PerformanceOptimizer.throttle.bind(PerformanceOptimizer),
    runAfterInteractions: PerformanceOptimizer.runAfterInteractions.bind(PerformanceOptimizer),
    optimizeListRendering: PerformanceOptimizer.optimizeListRendering.bind(PerformanceOptimizer),
    memoizationCondition: PerformanceOptimizer.memoizationCondition.bind(PerformanceOptimizer),
    optimizeImageLoading: PerformanceOptimizer.optimizeImageLoading.bind(PerformanceOptimizer)
  };

  return {
    isEnabled,
    config,
    analyzing,
    optimizing,
    analysisResult,
    updateConfig,
    toggleOptimization,
    analyzePerformance,
    applyRecommendedOptimizations,
    ...optimizerUtils
  };
};

export default usePerformanceOptimizer; 