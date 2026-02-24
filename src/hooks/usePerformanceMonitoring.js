import { useState, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { InteractionManager } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import useFeedback from './useFeedback';

/**
 * Hook personalizado para monitoramento e diagnóstico de performance
 * @returns {Object} - Métodos e estado para monitorar performance
 */
const usePerformanceMonitoring = () => {
  const { showSuccess, showError } = useFeedback();
  
  // Estados para monitoramento de performance
  const [metrics, setMetrics] = useState([]);
  const [currentTests, setCurrentTests] = useState([]);
  const [isRunningTest, setIsRunningTest] = useState(false);
  const [isEnabled, setIsEnabled] = useState(true);
  const [maxMetricsStored, setMaxMetricsStored] = useState(500);
  
  // Referências para controlar timers e medições
  const timers = useRef({});
  const memoryUsage = useRef([]);
  const frameDrops = useRef(0);
  const networkRequests = useRef([]);
  
  // Chaves para armazenamento local
  const METRICS_KEY = 'performance_metrics';
  const PERF_MONITORING_ENABLED_KEY = 'performance_monitoring_enabled';
  const MAX_METRICS_STORED_KEY = 'max_metrics_stored';
  
  // Carregar configurações e métricas salvas
  const loadSavedData = useCallback(async () => {
    try {
      // Carregar métricas
      const savedMetrics = await AsyncStorage.getItem(METRICS_KEY);
      if (savedMetrics) {
        setMetrics(JSON.parse(savedMetrics));
      }
      
      // Carregar configuração de monitoramento
      const savedEnabled = await AsyncStorage.getItem(PERF_MONITORING_ENABLED_KEY);
      if (savedEnabled !== null) {
        setIsEnabled(JSON.parse(savedEnabled));
      }
      
      // Carregar configuração de máximo de métricas armazenadas
      const savedMaxMetrics = await AsyncStorage.getItem(MAX_METRICS_STORED_KEY);
      if (savedMaxMetrics !== null) {
        setMaxMetricsStored(parseInt(savedMaxMetrics, 10));
      }
    } catch (error) {
      console.error('Erro ao carregar dados de performance:', error);
    }
  }, []);
  
  // Salvar métricas e configurações
  const saveData = useCallback(async () => {
    try {
      await AsyncStorage.setItem(METRICS_KEY, JSON.stringify(metrics));
      await AsyncStorage.setItem(PERF_MONITORING_ENABLED_KEY, JSON.stringify(isEnabled));
      await AsyncStorage.setItem(MAX_METRICS_STORED_KEY, maxMetricsStored.toString());
    } catch (error) {
      console.error('Erro ao salvar dados de performance:', error);
    }
  }, [metrics, isEnabled, maxMetricsStored]);
  
  // Efeito para carregar dados ao iniciar
  useEffect(() => {
    loadSavedData();
  }, [loadSavedData]);
  
  // Efeito para salvar dados quando mudam
  useEffect(() => {
    saveData();
  }, [metrics, isEnabled, maxMetricsStored, saveData]);
  
  // Iniciar um timer para medir tempo de execução
  const startTimer = useCallback((name, metadata = {}) => {
    if (!isEnabled) return null;
    
    const timerId = `${name}_${Date.now()}`;
    timers.current[timerId] = {
      name,
      startTime: performance.now(),
      metadata
    };
    
    return timerId;
  }, [isEnabled]);
  
  // Parar um timer e registrar o tempo de execução
  const stopTimer = useCallback((timerId) => {
    if (!isEnabled || !timerId || !timers.current[timerId]) return null;
    
    const endTime = performance.now();
    const { name, startTime, metadata } = timers.current[timerId];
    const duration = endTime - startTime;
    
    // Criar objeto de métrica
    const metricObj = {
      id: `metric_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      type: 'timer',
      name,
      duration,
      timestamp: new Date().toISOString(),
      metadata
    };
    
    // Adicionar à lista de métricas
    setMetrics(prev => [metricObj, ...prev].slice(0, maxMetricsStored));
    
    // Limpar o timer
    delete timers.current[timerId];
    
    return metricObj;
  }, [isEnabled, maxMetricsStored]);
  
  // Medir o tempo de execução de uma função
  const measureFunction = useCallback(async (name, func, metadata = {}) => {
    if (!isEnabled) return await func();
    
    const timerId = startTimer(name, metadata);
    try {
      const result = await func();
      return result;
    } finally {
      stopTimer(timerId);
    }
  }, [isEnabled, startTimer, stopTimer]);
  
  // Registrar uma métrica manual
  const trackMetric = useCallback((name, value, type = 'custom', metadata = {}) => {
    if (!isEnabled) return null;
    
    // Criar objeto de métrica
    const metricObj = {
      id: `metric_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      type,
      name,
      value,
      timestamp: new Date().toISOString(),
      metadata
    };
    
    // Adicionar à lista de métricas
    setMetrics(prev => [metricObj, ...prev].slice(0, maxMetricsStored));
    
    return metricObj.id;
  }, [isEnabled, maxMetricsStored]);
  
  // Registrar uso de memória
  const trackMemoryUsage = useCallback(() => {
    if (!isEnabled) return;
    
    // Em um ambiente real, usaríamos APIs específicas para medir uso de memória
    // Como exemplo, vamos usar um valor simulado
    const currentMemoryUsage = Math.floor(Math.random() * 100) + 50; // 50-150MB simulados
    
    memoryUsage.current.push({
      timestamp: Date.now(),
      value: currentMemoryUsage
    });
    
    // Manter apenas as últimas 60 medições (1 hora se medido a cada minuto)
    if (memoryUsage.current.length > 60) {
      memoryUsage.current.shift();
    }
    
    trackMetric('memory_usage', currentMemoryUsage, 'memory', {
      unit: 'MB'
    });
  }, [isEnabled, trackMetric]);
  
  // Registrar requisição de rede
  const trackNetworkRequest = useCallback((url, method, duration, status, size) => {
    if (!isEnabled) return;
    
    const requestInfo = {
      url,
      method,
      duration,
      status,
      size,
      timestamp: Date.now()
    };
    
    networkRequests.current.push(requestInfo);
    
    // Manter apenas os últimos 100 requests
    if (networkRequests.current.length > 100) {
      networkRequests.current.shift();
    }
    
    trackMetric('network_request', duration, 'network', {
      url,
      method,
      status,
      size
    });
  }, [isEnabled, trackMetric]);
  
  // Registrar drop de frame
  const trackFrameDrop = useCallback(() => {
    if (!isEnabled) return;
    
    frameDrops.current++;
    
    trackMetric('frame_drop', 1, 'frame', {
      totalDrops: frameDrops.current
    });
  }, [isEnabled, trackMetric]);
  
  // Limpar todas as métricas
  const clearMetrics = useCallback(() => {
    setMetrics([]);
    memoryUsage.current = [];
    networkRequests.current = [];
    frameDrops.current = 0;
  }, []);
  
  // Executar teste de performance
  const runPerformanceTest = useCallback(async (tests = ['memory', 'network', 'storage', 'computation']) => {
    if (isRunningTest) return false;
    
    try {
      setIsRunningTest(true);
      setCurrentTests(tests);
      
      const testResults = {
        timestamp: new Date().toISOString(),
        tests: {}
      };
      
      // Verificar conexão de rede
      const connectionState = await NetInfo.fetch();
      testResults.networkInfo = {
        isConnected: connectionState.isConnected,
        type: connectionState.type,
        strength: connectionState.details?.strength || null
      };
      
      // Executar testes selecionados
      for (const test of tests) {
        switch (test) {
          case 'memory': {
            // Teste de alocação de memória
            const startMemory = memoryUsage.current.length > 0 
              ? memoryUsage.current[memoryUsage.current.length - 1].value 
              : 0;
            
            // Simular alocação e liberação de memória
            const memoryTestTimerId = startTimer('memory_test');
            
            // Em um app real, faríamos alocações reais
            // Aqui vamos apenas esperar um pouco
            await new Promise(resolve => setTimeout(resolve, 500));
            
            const memoryMetric = stopTimer(memoryTestTimerId);
            
            testResults.tests.memory = {
              duration: memoryMetric.duration,
              startMemory,
              endMemory: Math.floor(Math.random() * 20) + startMemory, // Simulado
              success: true
            };
            break;
          }
          
          case 'network': {
            // Teste de velocidade de rede
            const networkTestTimerId = startTimer('network_test');
            
            try {
              // Fazer uma requisição simples
              // Em um app real, faríamos uma requisição a um endpoint real
              await new Promise(resolve => setTimeout(resolve, 300));
              
              const networkMetric = stopTimer(networkTestTimerId);
              
              testResults.tests.network = {
                duration: networkMetric.duration,
                success: true,
                downloadSpeed: Math.floor(Math.random() * 100) + 50, // Simulado em Mbps
                latency: Math.floor(Math.random() * 50) + 10 // Simulado em ms
              };
            } catch (error) {
              stopTimer(networkTestTimerId);
              testResults.tests.network = {
                success: false,
                error: error.message
              };
            }
            break;
          }
          
          case 'storage': {
            // Teste de acesso ao armazenamento
            const storageTestTimerId = startTimer('storage_test');
            
            try {
              // Testar leitura/escrita no AsyncStorage
              const testKey = `perf_test_${Date.now()}`;
              await AsyncStorage.setItem(testKey, JSON.stringify({ test: true }));
              await AsyncStorage.getItem(testKey);
              await AsyncStorage.removeItem(testKey);
              
              const storageMetric = stopTimer(storageTestTimerId);
              
              testResults.tests.storage = {
                duration: storageMetric.duration,
                success: true
              };
            } catch (error) {
              stopTimer(storageTestTimerId);
              testResults.tests.storage = {
                success: false,
                error: error.message
              };
            }
            break;
          }
          
          case 'computation': {
            // Teste de CPU (operações intensivas)
            const computationTestTimerId = startTimer('computation_test');
            
            try {
              // Realizar cálculos intensivos
              let result = 0;
              for (let i = 0; i < 1000000; i++) {
                result += Math.sqrt(i);
              }
              
              const computationMetric = stopTimer(computationTestTimerId);
              
              testResults.tests.computation = {
                duration: computationMetric.duration,
                operationsPerMs: 1000000 / computationMetric.duration,
                success: true
              };
            } catch (error) {
              stopTimer(computationTestTimerId);
              testResults.tests.computation = {
                success: false,
                error: error.message
              };
            }
            break;
          }
          
          case 'ui': {
            // Teste de renderização UI
            const uiTestTimerId = startTimer('ui_test');
            
            try {
              // Simular operações de UI no thread principal
              await new Promise(resolve => {
                // Usar InteractionManager para medir tempo após completar interações
                InteractionManager.runAfterInteractions(() => {
                  resolve();
                });
                
                // Simular alguma operação no thread principal
                setTimeout(resolve, 100);
              });
              
              const uiMetric = stopTimer(uiTestTimerId);
              
              testResults.tests.ui = {
                duration: uiMetric.duration,
                success: true,
                framesDropped: Math.floor(Math.random() * 5) // Simulado
              };
            } catch (error) {
              stopTimer(uiTestTimerId);
              testResults.tests.ui = {
                success: false,
                error: error.message
              };
            }
            break;
          }
        }
      }
      
      // Registrar resultados do teste
      trackMetric('performance_test', testResults, 'test_suite', {
        tests
      });
      
      showSuccess('Diagnóstico de performance concluído');
      return testResults;
    } catch (error) {
      console.error('Erro ao executar teste de performance:', error);
      showError('Falha ao executar diagnóstico de performance');
      return { success: false, error: error.message };
    } finally {
      setIsRunningTest(false);
      setCurrentTests([]);
    }
  }, [isRunningTest, startTimer, stopTimer, trackMetric, showSuccess, showError]);
  
  // Analisar métricas e identificar problemas
  const analyzePerformance = useCallback(() => {
    // Identificar problemas de performance com base nas métricas coletadas
    const issues = [];
    
    // Analisar tempos de carregamento
    const loadTimeMetrics = metrics.filter(m => m.name.includes('load') || m.name.includes('startup'));
    if (loadTimeMetrics.length > 0) {
      const avgLoadTime = loadTimeMetrics.reduce((sum, m) => sum + m.duration, 0) / loadTimeMetrics.length;
      
      if (avgLoadTime > 2000) {
        issues.push({
          type: 'load_time',
          severity: avgLoadTime > 5000 ? 'high' : 'medium',
          message: `Tempo médio de carregamento alto: ${Math.round(avgLoadTime)}ms`,
          recommendation: 'Considere otimizar o carregamento inicial e implementar carregamento lazy'
        });
      }
    }
    
    // Analisar uso de memória
    if (memoryUsage.current.length > 0) {
      const recentMemoryUsage = memoryUsage.current.slice(-10);
      const avgMemoryUsage = recentMemoryUsage.reduce((sum, m) => sum + m.value, 0) / recentMemoryUsage.length;
      
      if (avgMemoryUsage > 100) { // 100MB como exemplo de limite
        issues.push({
          type: 'memory_usage',
          severity: avgMemoryUsage > 200 ? 'high' : 'medium',
          message: `Uso médio de memória alto: ${Math.round(avgMemoryUsage)}MB`,
          recommendation: 'Verifique vazamentos de memória e implemente otimizações de memória'
        });
      }
      
      // Verificar crescimento contínuo de memória (possível vazamento)
      const memoryGrowth = recentMemoryUsage[recentMemoryUsage.length - 1].value - recentMemoryUsage[0].value;
      if (memoryGrowth > 20 && recentMemoryUsage.length >= 5) {
        issues.push({
          type: 'memory_leak',
          severity: 'high',
          message: `Possível vazamento de memória detectado: +${Math.round(memoryGrowth)}MB`,
          recommendation: 'Verifique o ciclo de vida dos componentes e libere recursos não utilizados'
        });
      }
    }
    
    // Analisar drops de frames
    if (frameDrops.current > 10) {
      issues.push({
        type: 'frame_drops',
        severity: frameDrops.current > 30 ? 'high' : 'medium',
        message: `Detectados ${frameDrops.current} drops de frames`,
        recommendation: 'Mova operações pesadas para fora do thread principal e simplifique renderizações'
      });
    }
    
    // Analisar requisições de rede
    if (networkRequests.current.length > 0) {
      const slowRequests = networkRequests.current.filter(r => r.duration > 1000);
      if (slowRequests.length > 0) {
        issues.push({
          type: 'slow_network',
          severity: slowRequests.length > 5 ? 'high' : 'medium',
          message: `${slowRequests.length} requisições de rede lentas (>1s)`,
          recommendation: 'Implemente cache, otimize endpoints e considere compressão de dados'
        });
      }
    }
    
    return {
      issues,
      recommendations: issues.map(i => i.recommendation),
      overallHealth: issues.length === 0 ? 'good' : 
                     issues.some(i => i.severity === 'high') ? 'poor' : 'fair'
    };
  }, [metrics]);
  
  // Alternar monitoramento de performance
  const togglePerformanceMonitoring = useCallback((enabled = null) => {
    setIsEnabled(enabled !== null ? enabled : !isEnabled);
  }, [isEnabled]);
  
  // Configurar máximo de métricas armazenadas
  const setMaxMetrics = useCallback((max) => {
    if (typeof max === 'number' && max > 0) {
      setMaxMetricsStored(max);
      
      // Se o novo limite for menor que o número atual de métricas, truncar a lista
      if (metrics.length > max) {
        setMetrics(prev => prev.slice(0, max));
      }
    }
  }, [metrics.length]);
  
  // Obter estatísticas de performance
  const getPerformanceStats = useCallback(() => {
    // Estatísticas gerais
    const totalMetrics = metrics.length;
    
    // Métricas por tipo
    const metricsByType = metrics.reduce((result, metric) => {
      const type = metric.type || 'unknown';
      if (!result[type]) {
        result[type] = [];
      }
      result[type].push(metric);
      return result;
    }, {});
    
    // Calcular médias para métricas de duração
    const averageDurations = {};
    
    Object.entries(metricsByType).forEach(([type, typeMetrics]) => {
      if (type === 'timer' || type === 'network') {
        // Agrupar por nome de métrica
        const byName = typeMetrics.reduce((result, metric) => {
          if (!result[metric.name]) {
            result[metric.name] = [];
          }
          result[metric.name].push(metric.duration);
          return result;
        }, {});
        
        // Calcular média para cada nome
        averageDurations[type] = Object.entries(byName).map(([name, durations]) => {
          const avg = durations.reduce((sum, duration) => sum + duration, 0) / durations.length;
          return { name, avgDuration: avg, count: durations.length };
        });
      }
    });
    
    return {
      totalMetrics,
      metricsByType: Object.fromEntries(
        Object.entries(metricsByType).map(([k, v]) => [k, v.length])
      ),
      averageDurations,
      memoryTrend: memoryUsage.current,
      networkRequests: networkRequests.current.length,
      frameDrops: frameDrops.current
    };
  }, [metrics]);
  
  return {
    // Estados
    metrics,
    isRunningTest,
    currentTests,
    isEnabled,
    maxMetricsStored,
    
    // Medições
    startTimer,
    stopTimer,
    measureFunction,
    trackMetric,
    trackMemoryUsage,
    trackNetworkRequest,
    trackFrameDrop,
    
    // Análise e diagnóstico
    runPerformanceTest,
    analyzePerformance,
    getPerformanceStats,
    
    // Configuração
    clearMetrics,
    togglePerformanceMonitoring,
    setMaxMetrics
  };
};

export default usePerformanceMonitoring; 