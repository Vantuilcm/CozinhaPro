import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { InteractionManager } from 'react-native';

const STORAGE_KEYS = {
  DIAGNOSTICS_SETTINGS: 'performance_diagnostics_settings',
  METRICS: 'performance_metrics',
};

const DEFAULT_SETTINGS = {
  diagnosticsEnabled: true,
  collectionInterval: 10000, // 10 seconds
  simulateOffline: false,
  collectMemoryMetrics: true,
  collectNetworkMetrics: true,
  collectRenderMetrics: true,
};

/**
 * Hook para monitoramento e diagnóstico de performance do aplicativo
 */
export const usePerformanceDiagnostics = () => {
  // Estado para métricas de performance
  const [metrics, setMetrics] = useState({
    startupTime: null,
    renderTimes: {},
    apiResponseTimes: {},
    memoryUsage: [],
    networkLatency: [],
    batteryImpact: [],
    frameRate: [],
    collectMemoryMetrics: DEFAULT_SETTINGS.collectMemoryMetrics,
    collectNetworkMetrics: DEFAULT_SETTINGS.collectNetworkMetrics,
    collectRenderMetrics: DEFAULT_SETTINGS.collectRenderMetrics,
  });

  // Estado para configurações
  const [diagnosticsEnabled, setDiagnosticsEnabled] = useState(DEFAULT_SETTINGS.diagnosticsEnabled);
  const [collectionInterval, setCollectionInterval] = useState(DEFAULT_SETTINGS.collectionInterval);
  const [simulateOffline, setSimulateOffline] = useState(DEFAULT_SETTINGS.simulateOffline);
  
  // Estado para rastreamento
  const [isCollecting, setIsCollecting] = useState(false);
  const [collectionTimer, setCollectionTimer] = useState(null);
  const [isRunningDiagnostics, setIsRunningDiagnostics] = useState(false);

  // Carregar configurações do storage
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const storedSettings = await AsyncStorage.getItem(STORAGE_KEYS.DIAGNOSTICS_SETTINGS);
        if (storedSettings) {
          const settings = JSON.parse(storedSettings);
          setDiagnosticsEnabled(settings.diagnosticsEnabled ?? DEFAULT_SETTINGS.diagnosticsEnabled);
          setCollectionInterval(settings.collectionInterval ?? DEFAULT_SETTINGS.collectionInterval);
          setSimulateOffline(settings.simulateOffline ?? DEFAULT_SETTINGS.simulateOffline);
          
          setMetrics(prevMetrics => ({
            ...prevMetrics,
            collectMemoryMetrics: settings.collectMemoryMetrics ?? DEFAULT_SETTINGS.collectMemoryMetrics,
            collectNetworkMetrics: settings.collectNetworkMetrics ?? DEFAULT_SETTINGS.collectNetworkMetrics,
            collectRenderMetrics: settings.collectRenderMetrics ?? DEFAULT_SETTINGS.collectRenderMetrics,
          }));
        }
      } catch (error) {
        console.error('Erro ao carregar configurações de diagnóstico:', error);
      }
    };

    const loadMetrics = async () => {
      try {
        const storedMetrics = await AsyncStorage.getItem(STORAGE_KEYS.METRICS);
        if (storedMetrics) {
          const parsedMetrics = JSON.parse(storedMetrics);
          setMetrics(prevMetrics => ({
            ...parsedMetrics,
            collectMemoryMetrics: prevMetrics.collectMemoryMetrics,
            collectNetworkMetrics: prevMetrics.collectNetworkMetrics,
            collectRenderMetrics: prevMetrics.collectRenderMetrics,
          }));
        }
      } catch (error) {
        console.error('Erro ao carregar métricas de diagnóstico:', error);
      }
    };

    loadSettings();
    loadMetrics();
  }, []);

  // Salvar configurações no storage
  const saveSettings = async (settings) => {
    try {
      const currentSettings = {
        diagnosticsEnabled,
        collectionInterval,
        simulateOffline,
        collectMemoryMetrics: metrics.collectMemoryMetrics,
        collectNetworkMetrics: metrics.collectNetworkMetrics,
        collectRenderMetrics: metrics.collectRenderMetrics,
      };
      
      const updatedSettings = { ...currentSettings, ...settings };
      await AsyncStorage.setItem(STORAGE_KEYS.DIAGNOSTICS_SETTINGS, JSON.stringify(updatedSettings));
    } catch (error) {
      console.error('Erro ao salvar configurações de diagnóstico:', error);
    }
  };

  // Salvar métricas no storage
  const saveMetrics = async (newMetrics) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.METRICS, JSON.stringify(newMetrics));
    } catch (error) {
      console.error('Erro ao salvar métricas de diagnóstico:', error);
    }
  };

  // Atualizar configurações
  const updateSettings = useCallback((newSettings) => {
    const currentSettings = {
      diagnosticsEnabled,
      collectionInterval,
      simulateOffline,
      collectMemoryMetrics: metrics.collectMemoryMetrics,
      collectNetworkMetrics: metrics.collectNetworkMetrics,
      collectRenderMetrics: metrics.collectRenderMetrics,
    };
    
    const updatedSettings = { ...currentSettings, ...newSettings };
    
    // Atualizar estado
    setDiagnosticsEnabled(updatedSettings.diagnosticsEnabled);
    setCollectionInterval(updatedSettings.collectionInterval);
    setSimulateOffline(updatedSettings.simulateOffline);
    
    if ('collectMemoryMetrics' in newSettings || 
        'collectNetworkMetrics' in newSettings || 
        'collectRenderMetrics' in newSettings) {
      setMetrics(prev => ({
        ...prev,
        collectMemoryMetrics: updatedSettings.collectMemoryMetrics,
        collectNetworkMetrics: updatedSettings.collectNetworkMetrics,
        collectRenderMetrics: updatedSettings.collectRenderMetrics,
      }));
    }
    
    // Salvar configurações
    saveSettings(updatedSettings);
  }, [diagnosticsEnabled, collectionInterval, simulateOffline, metrics]);

  // Registrar tempo de inicialização
  const trackStartupTime = useCallback((startTime) => {
    const endTime = Date.now();
    const loadTime = endTime - startTime;
    
    setMetrics(prev => {
      const updated = { ...prev, startupTime: loadTime };
      saveMetrics(updated);
      return updated;
    });
  }, []);

  // Registrar tempo de renderização
  const trackRenderTime = useCallback((componentName, startTime) => {
    if (!metrics.collectRenderMetrics) return;
    
    const endTime = Date.now();
    const renderTime = endTime - startTime;
    
    setMetrics(prev => {
      const renderTimes = { ...prev.renderTimes, [componentName]: renderTime };
      const updated = { ...prev, renderTimes };
      saveMetrics(updated);
      return updated;
    });
  }, [metrics.collectRenderMetrics]);

  // Registrar tempo de resposta da API
  const trackApiResponseTime = useCallback((endpoint, startTime) => {
    if (!metrics.collectNetworkMetrics) return;
    
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    setMetrics(prev => {
      const apiResponseTimes = { ...prev.apiResponseTimes, [endpoint]: responseTime };
      const updated = { ...prev, apiResponseTimes };
      saveMetrics(updated);
      return updated;
    });
  }, [metrics.collectNetworkMetrics]);

  // Medir latência de rede
  const measureNetworkLatency = useCallback(async () => {
    if (!metrics.collectNetworkMetrics) return;
    
    try {
      const networkState = await NetInfo.fetch();
      // Verificar se estamos simulando modo offline
      if (simulateOffline) {
        setMetrics(prev => {
          const networkLatency = [...prev.networkLatency, { time: Date.now(), value: -1 }];
          if (networkLatency.length > 20) networkLatency.shift(); // Manter apenas as últimas 20 medições
          
          const updated = { ...prev, networkLatency };
          saveMetrics(updated);
          return updated;
        });
        return;
      }
      
      if (networkState.isConnected) {
        const startTime = Date.now();
        
        // Ping simples para Firebase ou qualquer outro serviço
        await fetch('https://www.google.com/generate_204', { 
          method: 'HEAD', 
          cache: 'no-store' 
        });
        
        const endTime = Date.now();
        const latency = endTime - startTime;
        
        setMetrics(prev => {
          const networkLatency = [...prev.networkLatency, { time: Date.now(), value: latency }];
          if (networkLatency.length > 20) networkLatency.shift(); // Manter apenas as últimas 20 medições
          
          const updated = { ...prev, networkLatency };
          saveMetrics(updated);
          return updated;
        });
      }
    } catch (error) {
      console.error('Erro ao medir latência de rede:', error);
      
      // Registrar erro de conexão
      setMetrics(prev => {
        const networkLatency = [...prev.networkLatency, { time: Date.now(), value: -1, error: true }];
        if (networkLatency.length > 20) networkLatency.shift();
        
        const updated = { ...prev, networkLatency };
        saveMetrics(updated);
        return updated;
      });
    }
  }, [metrics.collectNetworkMetrics, simulateOffline]);

  // Medir uso de memória
  const measureMemoryUsage = useCallback(() => {
    if (!metrics.collectMemoryMetrics) return;
    
    // Em uma implementação real, você usaria APIs específicas para medir o uso de memória
    // Como exemplo, vamos simular valores de uso de memória
    const getRandomMemoryUsage = () => {
      const base = 50; // Base de 50MB
      const variation = Math.random() * 100; // Variação de até 100MB
      return Math.round(base + variation);
    };
    
    const memoryValue = getRandomMemoryUsage();
    
    setMetrics(prev => {
      const memoryUsage = [...prev.memoryUsage, { time: Date.now(), value: memoryValue }];
      if (memoryUsage.length > 20) memoryUsage.shift(); // Manter apenas as últimas 20 medições
      
      const updated = { ...prev, memoryUsage };
      saveMetrics(updated);
      return updated;
    });
  }, [metrics.collectMemoryMetrics]);

  // Medir frame rate
  const measureFrameRate = useCallback(() => {
    // Em uma implementação real, você usaria APIs específicas para medir a taxa de quadros
    // Como exemplo, vamos simular valores de frame rate
    const getRandomFrameRate = () => {
      const base = 55; // Base de 55 FPS (bom)
      const variation = Math.random() * 30 - 15; // Variação de -15 a +15 FPS
      return Math.max(0, Math.min(60, Math.round(base + variation)));
    };
    
    const frameRateValue = getRandomFrameRate();
    
    setMetrics(prev => {
      const frameRate = [...prev.frameRate, { time: Date.now(), value: frameRateValue }];
      if (frameRate.length > 20) frameRate.shift(); // Manter apenas as últimas 20 medições
      
      const updated = { ...prev, frameRate };
      saveMetrics(updated);
      return updated;
    });
  }, []);

  // Iniciar coleta de métricas periódicas
  const startCollection = useCallback(() => {
    if (isCollecting) return;
    
    setIsCollecting(true);
    
    const timer = setInterval(() => {
      measureNetworkLatency();
      measureMemoryUsage();
      measureFrameRate();
    }, collectionInterval);
    
    setCollectionTimer(timer);
  }, [isCollecting, collectionInterval, measureNetworkLatency, measureMemoryUsage, measureFrameRate]);

  // Parar coleta de métricas
  const stopCollection = useCallback(() => {
    if (collectionTimer) {
      clearInterval(collectionTimer);
      setCollectionTimer(null);
    }
    setIsCollecting(false);
  }, [collectionTimer]);

  // Limpar métricas
  const clearMetrics = useCallback(() => {
    const emptyMetrics = {
      startupTime: null,
      renderTimes: {},
      apiResponseTimes: {},
      memoryUsage: [],
      networkLatency: [],
      batteryImpact: [],
      frameRate: [],
      collectMemoryMetrics: metrics.collectMemoryMetrics,
      collectNetworkMetrics: metrics.collectNetworkMetrics,
      collectRenderMetrics: metrics.collectRenderMetrics,
    };
    
    setMetrics(emptyMetrics);
    saveMetrics(emptyMetrics);
  }, [metrics.collectMemoryMetrics, metrics.collectNetworkMetrics, metrics.collectRenderMetrics]);

  // Executar diagnóstico completo
  const runFullDiagnostics = useCallback(async () => {
    setIsRunningDiagnostics(true);
    
    try {
      // Simulação de diagnóstico completo (em uma implementação real, você faria testes reais)
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Medir tempo de inicialização (simulado)
      const startupTime = metrics.startupTime || Math.round(500 + Math.random() * 1000);
      
      // Medir tempo de renderização (simulado)
      const renderingTime = Object.values(metrics.renderTimes).length > 0
        ? Object.values(metrics.renderTimes).reduce((sum, time) => sum + time, 0) / Object.values(metrics.renderTimes).length
        : Math.round(16 + Math.random() * 50);
      
      // Medir latência de rede (simulado)
      const networkLatency = metrics.networkLatency.length > 0
        ? metrics.networkLatency.reduce((sum, item) => sum + item.value, 0) / metrics.networkLatency.length
        : Math.round(100 + Math.random() * 300);
      
      // Medir uso de memória (simulado)
      const memoryUsage = metrics.memoryUsage.length > 0
        ? Math.round(metrics.memoryUsage.reduce((sum, item) => sum + item.value, 0) / metrics.memoryUsage.length)
        : Math.round(80 + Math.random() * 150);
      
      // Medir frame rate (simulado)
      const frameRate = metrics.frameRate.length > 0
        ? Math.round(metrics.frameRate.reduce((sum, item) => sum + item.value, 0) / metrics.frameRate.length)
        : Math.round(50 + Math.random() * 10);
      
      // Calcular pontuação geral (em uma escala de 0 a 100)
      const calculateScore = () => {
        // Pesos para cada métrica
        const weights = {
          startup: 0.25,
          rendering: 0.25,
          network: 0.2,
          memory: 0.15,
          frameRate: 0.15
        };
        
        // Normalizar cada métrica para uma pontuação de 0 a 100
        const startupScore = Math.max(0, 100 - (startupTime / 20));
        const renderingScore = Math.max(0, 100 - (renderingTime * 3));
        const networkScore = Math.max(0, 100 - (networkLatency / 5));
        const memoryScore = Math.max(0, 100 - (memoryUsage / 2));
        const frameRateScore = Math.min(100, frameRate * 1.67);
        
        // Calcular pontuação ponderada
        const score = (
          startupScore * weights.startup +
          renderingScore * weights.rendering +
          networkScore * weights.network +
          memoryScore * weights.memory +
          frameRateScore * weights.frameRate
        );
        
        return Math.round(score);
      };
      
      const overallScore = calculateScore();
      
      // Retornar resultados
      return {
        startupTime,
        renderingTime,
        networkLatency,
        memoryUsage,
        frameRate,
        overallScore,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Erro ao executar diagnóstico completo:', error);
      throw error;
    } finally {
      setIsRunningDiagnostics(false);
    }
  }, [metrics]);

  // Executar teste de rede
  const runNetworkTest = useCallback(async () => {
    setIsRunningDiagnostics(true);
    
    try {
      // Simular latência
      await measureNetworkLatency();
      
      // Simular teste de banda
      const simulateBandwidthTest = async () => {
        const startTime = Date.now();
        
        // Fazer uma requisição que baixe alguns dados
        await fetch('https://picsum.photos/500');
        
        const endTime = Date.now();
        const timeElapsed = (endTime - startTime) / 1000; // em segundos
        
        // Tamanho aproximado da imagem (500KB)
        const approximateSize = 500 * 1024;
        
        // Calcular banda aproximada em bytes por segundo
        return Math.round(approximateSize / timeElapsed);
      };
      
      let bandwidth = 0;
      if (!simulateOffline) {
        bandwidth = await simulateBandwidthTest();
      }
      
      return {
        latency: metrics.networkLatency.length > 0 ? metrics.networkLatency[metrics.networkLatency.length - 1].value : 0,
        bandwidth,
        isOffline: simulateOffline,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Erro ao executar teste de rede:', error);
      return {
        latency: -1,
        bandwidth: 0,
        isOffline: true,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    } finally {
      setIsRunningDiagnostics(false);
    }
  }, [measureNetworkLatency, metrics.networkLatency, simulateOffline]);

  // Executar teste de renderização
  const runRenderingTest = useCallback(async () => {
    setIsRunningDiagnostics(true);
    
    try {
      // Simular teste de renderização com operações de UI
      const simulateUIOperations = () => new Promise(resolve => {
        const startTime = Date.now();
        
        // Programar uma série de atualizações de UI para medir o desempenho
        InteractionManager.runAfterInteractions(() => {
          const endTime = Date.now();
          resolve(endTime - startTime);
        });
      });
      
      const renderTime = await simulateUIOperations();
      
      // Registrar a métrica
      trackRenderTime('render_test', Date.now() - renderTime);
      
      return {
        renderTime,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Erro ao executar teste de renderização:', error);
      return {
        renderTime: -1,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    } finally {
      setIsRunningDiagnostics(false);
    }
  }, [trackRenderTime]);

  return {
    metrics,
    isCollecting,
    diagnosticsEnabled,
    collectionInterval,
    simulateOffline,
    isRunningDiagnostics,
    trackStartupTime,
    trackRenderTime,
    trackApiResponseTime,
    startCollection,
    stopCollection,
    clearMetrics,
    updateSettings,
    runFullDiagnostics,
    runNetworkTest,
    runRenderingTest,
    measureNetworkLatency,
    measureMemoryUsage,
    measureFrameRate
  };
}; 