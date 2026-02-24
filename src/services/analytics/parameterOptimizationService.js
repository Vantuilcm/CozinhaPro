/**
 * Serviço de Otimização Automática de Parâmetros
 * 
 * Este serviço implementa funcionalidades para ajuste automático dos parâmetros
 * dos algoritmos de previsão com base no desempenho histórico das previsões.
 */

import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { movingAverageForecasting, seasonalForecastingARIMA } from './analyticsService';

// Constantes para configuração do otimizador
const EVALUATION_WINDOW = 30; // Dias para avaliar o desempenho das previsões
const MIN_EVALUATION_POINTS = 7; // Mínimo de pontos para avaliação confiável

/**
 * Avalia o desempenho de uma previsão comparando com os valores reais
 * @param {Array} forecasts - Previsões geradas anteriormente
 * @param {Array} actualData - Dados reais do período previsto
 * @returns {Object} - Métricas de desempenho (MAPE, MAE, etc)
 */
export const evaluateForecastPerformance = (forecasts, actualData) => {
  if (!forecasts || !actualData || forecasts.length === 0 || actualData.length === 0) {
    throw new Error('Dados insuficientes para avaliação de desempenho');
  }

  // Mapear datas para facilitar a comparação
  const actualByDate = {};
  actualData.forEach(item => {
    const dateStr = item.date.toISOString().split('T')[0];
    actualByDate[dateStr] = item.quantity;
  });

  let totalError = 0;
  let totalPercentError = 0;
  let validComparisons = 0;

  forecasts.forEach(forecast => {
    const dateStr = forecast.date.toISOString().split('T')[0];
    const actualValue = actualByDate[dateStr];

    if (actualValue !== undefined) {
      const error = Math.abs(forecast.quantity - actualValue);
      const percentError = actualValue > 0 ? (error / actualValue) : 0;

      totalError += error;
      totalPercentError += percentError;
      validComparisons++;
    }
  });

  if (validComparisons === 0) {
    return { mape: null, mae: null, validComparisons: 0 };
  }

  // Calcular métricas
  const mape = (totalPercentError / validComparisons) * 100; // Erro percentual médio absoluto
  const mae = totalError / validComparisons; // Erro médio absoluto

  return {
    mape,
    mae,
    validComparisons
  };
};

/**
 * Otimiza os parâmetros do algoritmo de média móvel
 * @param {string} productId - ID do produto
 * @param {Array} historicalData - Dados históricos completos
 * @returns {Object} - Parâmetros otimizados
 */
export const optimizeMovingAverageParameters = async (productId, historicalData) => {
  if (historicalData.length < EVALUATION_WINDOW + MIN_EVALUATION_POINTS) {
    console.log('Dados históricos insuficientes para otimização de parâmetros');
    return { windowSize: 7 }; // Valor padrão
  }

  // Dividir dados em conjunto de treinamento e teste
  const trainingData = historicalData.slice(0, -EVALUATION_WINDOW);
  const testData = historicalData.slice(-EVALUATION_WINDOW);

  // Testar diferentes tamanhos de janela
  const windowSizes = [3, 5, 7, 10, 14, 21];
  let bestWindowSize = 7;
  let lowestMAPE = Infinity;

  for (const windowSize of windowSizes) {
    if (trainingData.length < windowSize * 2) continue;

    // Gerar previsão com este tamanho de janela
    const forecasts = movingAverageForecasting(trainingData, windowSize, EVALUATION_WINDOW);
    
    // Avaliar desempenho
    const performance = evaluateForecastPerformance(forecasts, testData);
    
    if (performance.validComparisons >= MIN_EVALUATION_POINTS && performance.mape < lowestMAPE) {
      lowestMAPE = performance.mape;
      bestWindowSize = windowSize;
    }
  }

  console.log(`Parâmetros otimizados para ${productId}: windowSize=${bestWindowSize}, MAPE=${lowestMAPE.toFixed(2)}%`);
  
  return {
    windowSize: bestWindowSize,
    performance: {
      mape: lowestMAPE
    }
  };
};

/**
 * Otimiza os parâmetros do algoritmo de previsão sazonal
 * @param {string} productId - ID do produto
 * @param {Array} historicalData - Dados históricos completos
 * @returns {Object} - Parâmetros otimizados
 */
export const optimizeSeasonalParameters = async (productId, historicalData) => {
  if (historicalData.length < EVALUATION_WINDOW + 28) { // Mínimo de 4 semanas + período de avaliação
    console.log('Dados históricos insuficientes para otimização de parâmetros sazonais');
    return { confidenceLevel: 0.3 }; // Valor padrão
  }

  // Dividir dados em conjunto de treinamento e teste
  const trainingData = historicalData.slice(0, -EVALUATION_WINDOW);
  const testData = historicalData.slice(-EVALUATION_WINDOW);

  // Testar diferentes níveis de confiança (afeta os intervalos de confiança)
  const confidenceLevels = [0.2, 0.25, 0.3, 0.35, 0.4];
  let bestConfidenceLevel = 0.3;
  let lowestMAPE = Infinity;

  for (const confidenceLevel of confidenceLevels) {
    // Gerar previsão com este nível de confiança
    const forecasts = seasonalForecastingARIMA(trainingData, EVALUATION_WINDOW);
    
    // Ajustar intervalos de confiança com base no nível testado
    forecasts.forEach(f => {
      const range = f.quantity * confidenceLevel;
      f.confidenceInterval = {
        lower: Math.max(0, Math.round(f.quantity - range)),
        upper: Math.round(f.quantity + range)
      };
    });
    
    // Avaliar desempenho
    const performance = evaluateForecastPerformance(forecasts, testData);
    
    if (performance.validComparisons >= MIN_EVALUATION_POINTS && performance.mape < lowestMAPE) {
      lowestMAPE = performance.mape;
      bestConfidenceLevel = confidenceLevel;
    }
  }

  console.log(`Parâmetros sazonais otimizados para ${productId}: confidenceLevel=${bestConfidenceLevel}, MAPE=${lowestMAPE.toFixed(2)}%`);
  
  return {
    confidenceLevel: bestConfidenceLevel,
    performance: {
      mape: lowestMAPE
    }
  };
};

/**
 * Armazena os parâmetros otimizados para uso futuro
 * @param {string} productId - ID do produto
 * @param {Object} parameters - Parâmetros otimizados
 * @returns {Promise<void>}
 */
export const saveOptimizedParameters = async (productId, parameters) => {
  try {
    // Aqui seria implementada a lógica para salvar os parâmetros no banco de dados
    // Por exemplo, usando Firebase Firestore
    console.log(`Parâmetros otimizados salvos para produto ${productId}:`, parameters);
    
    // Exemplo de implementação:
    // await setDoc(doc(db, 'optimizedParameters', productId), {
    //   ...parameters,
    //   updatedAt: serverTimestamp()
    // });
  } catch (error) {
    console.error('Erro ao salvar parâmetros otimizados:', error);
    throw new Error('Falha ao salvar parâmetros otimizados');
  }
};

/**
 * Recupera os parâmetros otimizados previamente salvos
 * @param {string} productId - ID do produto
 * @returns {Promise<Object>} - Parâmetros otimizados ou valores padrão
 */
export const getOptimizedParameters = async (productId) => {
  try {
    // Aqui seria implementada a lógica para recuperar os parâmetros do banco de dados
    // Por exemplo, usando Firebase Firestore
    
    // Exemplo de implementação:
    // const docRef = doc(db, 'optimizedParameters', productId);
    // const docSnap = await getDoc(docRef);
    // 
    // if (docSnap.exists()) {
    //   return docSnap.data();
    // }
    
    // Retornar valores padrão se não encontrar parâmetros salvos
    return {
      windowSize: 7,
      confidenceLevel: 0.3
    };
  } catch (error) {
    console.error('Erro ao recuperar parâmetros otimizados:', error);
    // Retornar valores padrão em caso de erro
    return {
      windowSize: 7,
      confidenceLevel: 0.3
    };
  }
};

/**
 * Executa o processo completo de otimização para um produto
 * @param {string} productId - ID do produto
 * @param {Array} historicalData - Dados históricos completos
 * @returns {Promise<Object>} - Todos os parâmetros otimizados
 */
export const runParameterOptimization = async (productId, historicalData) => {
  try {
    // Otimizar parâmetros para cada algoritmo
    const movingAverageParams = await optimizeMovingAverageParameters(productId, historicalData);
    const seasonalParams = await optimizeSeasonalParameters(productId, historicalData);
    
    // Determinar qual algoritmo teve melhor desempenho
    const bestAlgorithm = 
      (movingAverageParams.performance?.mape || Infinity) < (seasonalParams.performance?.mape || Infinity) 
        ? 'movingAverage' 
        : 'seasonal';
    
    // Consolidar todos os parâmetros otimizados
    const optimizedParameters = {
      movingAverage: movingAverageParams,
      seasonal: seasonalParams,
      recommendedAlgorithm: bestAlgorithm,
      lastOptimized: new Date().toISOString()
    };
    
    // Salvar parâmetros para uso futuro
    await saveOptimizedParameters(productId, optimizedParameters);
    
    return optimizedParameters;
  } catch (error) {
    console.error('Erro durante otimização de parâmetros:', error);
    throw new Error('Falha no processo de otimização de parâmetros');
  }
};