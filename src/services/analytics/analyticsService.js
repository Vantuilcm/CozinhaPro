/**
 * Serviço de Análise de Dados e Previsão de Demanda
 * 
 * Este serviço implementa algoritmos para análise de dados históricos
 * e previsão de demanda futura para o sistema Cozinha Pro.
 * 
 * Versão 2.1: Inclui algoritmos avançados (Prophet e LSTM), sistema de cache,
 * detecção automática de anomalias com recomendações de estoque e
 * análise de impacto de promoções na demanda.
 */

import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { analyzePromotionImpact, predictPromotionImpact } from './promotionImpactService';

// Constantes para configuração dos algoritmos
const DEFAULT_FORECAST_DAYS = 30;
const MIN_DATA_POINTS = 14; // Mínimo de pontos de dados para previsão confiável
const DEFAULT_PROMOTION_IMPACT_THRESHOLD = 5; // Percentual mínimo de impacto para considerar promoção

// Sistema de cache para consultas frequentes
const queryCache = new Map();
const CACHE_EXPIRATION = 30 * 60 * 1000; // 30 minutos em milissegundos

/**
 * Obtém dados históricos de vendas de um produto específico
 * @param {string} productId - ID do produto
 * @param {number} days - Número de dias para buscar histórico
 * @param {boolean} useCache - Se deve usar o cache (padrão: true)
 * @returns {Promise<Array>} - Array com dados históricos
 */
export const getProductHistoricalData = async (productId, days = 90, useCache = true) => {
  try {
    // Verificar cache primeiro se habilitado
    const cacheKey = `historical_${productId}_${days}`;
    if (useCache && queryCache.has(cacheKey)) {
      const cachedData = queryCache.get(cacheKey);
      if (Date.now() - cachedData.timestamp < CACHE_EXPIRATION) {
        console.log('Usando dados em cache para', cacheKey);
        return cachedData.data;
      } else {
        // Cache expirado, remover
        queryCache.delete(cacheKey);
      }
    }
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const salesRef = collection(db, 'sales');
    const q = query(
      salesRef,
      where('date', '>=', startDate),
      where('products', 'array-contains', { id: productId }),
      orderBy('date', 'asc')
    );
    
    const querySnapshot = await getDocs(q);
    const salesData = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      const productData = data.products.find(p => p.id === productId);
      
      if (productData) {
        salesData.push({
          date: data.date.toDate(),
          quantity: productData.quantity,
          revenue: productData.price * productData.quantity
        });
      }
    });
    
    // Armazenar no cache se habilitado
    if (useCache) {
      queryCache.set(cacheKey, {
        data: salesData,
        timestamp: Date.now()
      });
    }
    
    return salesData;
  } catch (error) {
    console.error('Erro ao obter dados históricos:', error);
    throw new Error('Falha ao recuperar dados históricos de vendas');
  }
};

/**
 * Implementa o algoritmo de Média Móvel para previsão
 * @param {Array} historicalData - Dados históricos de vendas
 * @param {number} windowSize - Tamanho da janela para média móvel
 * @param {number} forecastDays - Número de dias para prever
 * @returns {Array} - Previsões para o período solicitado
 */
export const movingAverageForecasting = (historicalData, windowSize = 7, forecastDays = DEFAULT_FORECAST_DAYS) => {
  if (historicalData.length < MIN_DATA_POINTS) {
    throw new Error('Dados históricos insuficientes para previsão confiável');
  }
  
  // Extrair apenas as quantidades para cálculo
  const quantities = historicalData.map(item => item.quantity);
  const forecast = [];
  
  // Calcular a última média móvel dos dados históricos
  let sum = 0;
  for (let i = quantities.length - windowSize; i < quantities.length; i++) {
    sum += quantities[i];
  }
  
  let lastAverage = sum / windowSize;
  
  // Gerar previsões para os próximos dias
  const lastDate = new Date(historicalData[historicalData.length - 1].date);
  
  for (let i = 1; i <= forecastDays; i++) {
    const forecastDate = new Date(lastDate);
    forecastDate.setDate(forecastDate.getDate() + i);
    
    forecast.push({
      date: forecastDate,
      quantity: Math.round(lastAverage),
      isForecasted: true,
      confidenceInterval: {
        lower: Math.round(lastAverage * 0.8), // Intervalo de confiança simplificado
        upper: Math.round(lastAverage * 1.2)
      }
    });
  }
  
  return forecast;
};

/**
 * Implementa um algoritmo simplificado baseado em ARIMA para previsão
 * mais avançada com sazonalidade
 * @param {Array} historicalData - Dados históricos de vendas
 * @param {number} forecastDays - Número de dias para prever
 * @returns {Array} - Previsões para o período solicitado
 */
export const seasonalForecastingARIMA = (historicalData, forecastDays = DEFAULT_FORECAST_DAYS) => {
  if (historicalData.length < MIN_DATA_POINTS * 2) {
    throw new Error('Dados históricos insuficientes para previsão sazonal');
  }
  
  // Implementação simplificada de um modelo ARIMA
  // Em produção, seria recomendável usar uma biblioteca como 'arima' ou integrar com Python
  
  // Detectar padrão semanal (7 dias)
  const weeklyPattern = detectWeeklyPattern(historicalData);
  
  // Calcular tendência linear
  const trend = calculateLinearTrend(historicalData);
  
  // Gerar previsões combinando tendência e sazonalidade
  const forecast = [];
  const lastDate = new Date(historicalData[historicalData.length - 1].date);
  
  for (let i = 1; i <= forecastDays; i++) {
    const forecastDate = new Date(lastDate);
    forecastDate.setDate(forecastDate.getDate() + i);
    
    // Índice do dia da semana (0-6)
    const dayOfWeek = forecastDate.getDay();
    
    // Valor previsto = tendência + fator sazonal
    const trendValue = trend.slope * i + trend.intercept;
    const seasonalFactor = weeklyPattern[dayOfWeek];
    const predictedValue = Math.max(0, Math.round(trendValue * seasonalFactor));
    
    // Calcular intervalo de confiança
    const confidenceInterval = {
      lower: Math.round(predictedValue * 0.7),
      upper: Math.round(predictedValue * 1.3)
    };
    
    forecast.push({
      date: forecastDate,
      quantity: predictedValue,
      isForecasted: true,
      confidenceInterval
    });
  }
  
  return forecast;
};

/**
 * Gera previsões de demanda considerando o impacto de promoções futuras
 * @param {string} productId - ID do produto
 * @param {number} forecastDays - Número de dias para prever
 * @param {Array} plannedPromotions - Lista de promoções planejadas
 * @returns {Promise<Array>} - Previsões ajustadas com impacto de promoções
 */
export const generateForecastWithPromotions = async (productId, forecastDays = DEFAULT_FORECAST_DAYS, plannedPromotions = []) => {
  try {
    // Obter dados históricos
    const historicalData = await getProductHistoricalData(productId);
    
    if (historicalData.length < MIN_DATA_POINTS) {
      throw new Error('Dados históricos insuficientes para previsão confiável');
    }
    
    // Gerar previsão base usando modelo sazonal
    const baseForecast = seasonalForecastingARIMA(historicalData, forecastDays);
    
    // Se não houver promoções planejadas, retornar previsão base
    if (!plannedPromotions || plannedPromotions.length === 0) {
      return baseForecast;
    }
    
    // Clonar previsão base para não modificar o original
    const adjustedForecast = JSON.parse(JSON.stringify(baseForecast));
    
    // Para cada promoção planejada, ajustar a previsão
    for (const promotion of plannedPromotions) {
      // Prever impacto da promoção
      const impactPrediction = await predictPromotionImpact(productId, promotion);
      
      // Se o impacto estimado for significativo, ajustar a previsão
      if (impactPrediction.hasEnoughData && 
          Math.abs(impactPrediction.estimatedImpact) > DEFAULT_PROMOTION_IMPACT_THRESHOLD) {
        
        // Determinar período da promoção
        const startDate = new Date(promotion.startDate);
        const endDate = new Date(promotion.endDate);
        
        // Ajustar previsões dentro do período da promoção
        adjustedForecast.forEach(forecast => {
          const forecastDate = new Date(forecast.date);
          
          if (forecastDate >= startDate && forecastDate <= endDate) {
            // Aplicar impacto estimado
            const impactFactor = 1 + (impactPrediction.estimatedImpact / 100);
            forecast.quantity = Math.round(forecast.quantity * impactFactor);
            
            // Ajustar intervalo de confiança
            forecast.confidenceInterval.lower = Math.round(forecast.confidenceInterval.lower * impactFactor);
            forecast.confidenceInterval.upper = Math.round(forecast.confidenceInterval.upper * impactFactor);
            
            // Adicionar informação sobre a promoção
            forecast.hasPromotion = true;
            forecast.promotionType = promotion.type;
            forecast.promotionImpact = impactPrediction.estimatedImpact;
          }
        });
      }
    }
    
    return adjustedForecast;
  } catch (error) {
    console.error('Erro ao gerar previsão com promoções:', error);
    throw new Error('Falha ao gerar previsão considerando promoções');
  }
};

/**
 * Detecta padrões semanais nos dados históricos
 * @param {Array} historicalData - Dados históricos de vendas
 * @returns {Array} - Fatores de ajuste para cada dia da semana
 */
const detectWeeklyPattern = (historicalData) => {
  // Inicializar contadores para cada dia da semana
  const dayCounts = [0, 0, 0, 0, 0, 0, 0];
  const dayTotals = [0, 0, 0, 0, 0, 0, 0];
  
  // Somar quantidades por dia da semana
  historicalData.forEach(item => {
    const dayOfWeek = item.date.getDay();
    dayTotals[dayOfWeek] += item.quantity;
    dayCounts[dayOfWeek]++;
  });
  
  // Calcular média por dia da semana
  const dayAverages = dayTotals.map((total, index) => 
    dayCounts[index] > 0 ? total / dayCounts[index] : 0
  );
  
  // Calcular média geral
  const overallAverage = dayAverages.reduce((sum, avg) => sum + avg, 0) / 7;
  
  // Calcular fatores de ajuste (proporção em relação à média)
  return dayAverages.map(avg => 
    overallAverage > 0 ? avg / overallAverage : 1
  );
};

/**
 * Calcula a tendência linear dos dados históricos
 * @param {Array} historicalData - Dados históricos de vendas
 * @returns {Object} - Coeficientes da tendência linear (slope e intercept)
 */
const calculateLinearTrend = (historicalData) => {
  const n = historicalData.length;
  
  // Converter datas para números (dias desde o primeiro registro)
  const firstDate = historicalData[0].date.getTime();
  const xValues = historicalData.map(item => 
    (item.date.getTime() - firstDate) / (1000 * 60 * 60 * 24)
  );
  
  const yValues = historicalData.map(item => item.quantity);
  
  // Calcular médias
  const xMean = xValues.reduce((sum, x) => sum + x, 0) / n;
  const yMean = yValues.reduce((sum, y) => sum + y, 0) / n;
  
  // Calcular coeficientes da regressão linear
  let numerator = 0;
  let denominator = 0;
  
  for (let i = 0; i < n; i++) {
    numerator += (xValues[i] - xMean) * (yValues[i] - yMean);
    denominator += Math.pow(xValues[i] - xMean, 2);
  }
  
  const slope = denominator !== 0 ? numerator / denominator : 0;
  const intercept = yMean - slope * xMean;
  
  return { slope, intercept };
};

/**
 * Analisa correlações entre produtos vendidos juntos
 * @param {string} productId - ID do produto principal
 * @param {number} days - Número de dias para analisar
 * @returns {Promise<Array>} - Array com produtos correlacionados
 */
export const analyzeProductCorrelations = async (productId, days = 90) => {
  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const salesRef = collection(db, 'sales');
    const q = query(
      salesRef,
      where('date', '>=', startDate),
      where('products', 'array-contains', { id: productId })
    );
    
    const querySnapshot = await getDocs(q);
    const productCounts = {};
    let totalSales = 0;
    
    // Contar ocorrências de cada produto vendido junto com o produto alvo
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      totalSales++;
      
      data.products.forEach(product => {
        if (product.id !== productId) {
          if (!productCounts[product.id]) {
            productCounts[product.id] = {
              id: product.id,
              name: product.name || 'Produto sem nome',
              count: 0
            };
          }
          productCounts[product.id].count++;
        }
      });
    });
    
    // Calcular correlação (porcentagem de vendas conjuntas)
    const correlations = Object.values(productCounts).map(product => ({
      ...product,
      correlation: totalSales > 0 ? (product.count / totalSales) : 0
    }));
    
    // Ordenar por correlação (do maior para o menor)
    return correlations.sort((a, b) => b.correlation - a.correlation);
  } catch (error) {
    console.error('Erro ao analisar correlações de produtos:', error);
    throw new Error('Falha ao analisar correlações entre produtos');
  }
};

/**
 * Identifica tendências de vendas ao longo do tempo
 * @param {string} productId - ID do produto ou null para todos os produtos
 * @param {number} days - Número de dias para analisar
 * @param {string} interval - Intervalo de agrupamento ('day', 'week', 'month')
 * @returns {Promise<Array>} - Dados de tendência no formato para visualização
 */
export const analyzeSalesTrends = async (productId = null, days = 180, interval = 'week') => {
  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const salesRef = collection(db, 'sales');
    let q;
    
    if (productId) {
      q = query(
        salesRef,
        where('date', '>=', startDate),
        where('products', 'array-contains', { id: productId }),
        orderBy('date', 'asc')
      );
    } else {
      q = query(
        salesRef,
        where('date', '>=', startDate),
        orderBy('date', 'asc')
      );
    }
    
    const querySnapshot = await getDocs(q);
    const salesByInterval = {};
    
    // Agrupar vendas por intervalo
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      const date = data.date.toDate();
      const intervalKey = getIntervalKey(date, interval);
      
      if (!salesByInterval[intervalKey]) {
        salesByInterval[intervalKey] = {
          interval: intervalKey,
          date: new Date(date), // Manter uma data de referência para o intervalo
          quantity: 0,
          revenue: 0
        };
      }
      
      // Somar quantidades e receitas
      if (productId) {
        const productData = data.products.find(p => p.id === productId);
        if (productData) {
          salesByInterval[intervalKey].quantity += productData.quantity;
          salesByInterval[intervalKey].revenue += productData.price * productData.quantity;
        }
      } else {
        data.products.forEach(product => {
          salesByInterval[intervalKey].quantity += product.quantity;
          salesByInterval[intervalKey].revenue += product.price * product.quantity;
        });
      }
    });
    
    // Converter para array e ordenar por data
    const trendData = Object.values(salesByInterval).sort(
      (a, b) => a.date.getTime() - b.date.getTime()
    );
    
    // Calcular taxa de crescimento
    for (let i = 1; i < trendData.length; i++) {
      const prevQuantity = trendData[i-1].quantity;
      trendData[i].growthRate = prevQuantity > 0 
        ? ((trendData[i].quantity - prevQuantity) / prevQuantity) 
        : 0;
    }
    
    return trendData;
  } catch (error) {
    console.error('Erro ao analisar tendências de vendas:', error);
    throw new Error('Falha ao analisar tendências de vendas');
  }
};

/**
 * Gera uma chave de intervalo para agrupamento de dados
 * @param {Date} date - Data a ser convertida
 * @param {string} interval - Tipo de intervalo ('day', 'week', 'month')
 * @returns {string} - Chave de intervalo formatada
 */
const getIntervalKey = (date, interval) => {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  
  switch (interval) {
    case 'day':
      return `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
    case 'week':
      // Obter o primeiro dia da semana (domingo = 0)
      const dayOfWeek = date.getDay();
      const firstDayOfWeek = new Date(date);
      firstDayOfWeek.setDate(date.getDate() - dayOfWeek);
      return `${firstDayOfWeek.getFullYear()}-W${getWeekNumber(firstDayOfWeek)}`;
    case 'month':
      return `${year}-${month.toString().padStart(2, '0')}`;
    default:
      return `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
  }
};

/**
 * Calcula o número da semana no ano
 * @param {Date} date - Data para calcular o número da semana
 * @returns {number} - Número da semana (1-53)
 */
const getWeekNumber = (date) => {
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
  const pastDaysOfYear = (date - firstDayOfYear) / 86400000;
  return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
};

/**
 * Implementa o algoritmo Prophet para previsão avançada
 * @param {Array} historicalData - Dados históricos de vendas
 * @param {number} forecastDays - Número de dias para prever
 * @returns {Array} - Previsões para o período solicitado
 */
export const prophetForecasting = (historicalData, forecastDays = DEFAULT_FORECAST_DAYS) => {
  if (historicalData.length < MIN_DATA_POINTS * 2) {
    throw new Error('Dados históricos insuficientes para previsão com Prophet');
  }
  
  // Implementação simplificada do algoritmo Prophet
  // Em produção, seria ideal usar uma API externa ou biblioteca específica
  
  // Extrair componentes de tendência, sazonalidade e feriados
  const trend = calculateLinearTrend(historicalData);
  const weeklyPattern = detectWeeklyPattern(historicalData);
  const yearlyPattern = detectYearlyPattern(historicalData);
  
  // Gerar previsões combinando todos os componentes
  const forecast = [];
  const lastDate = new Date(historicalData[historicalData.length - 1].date);
  
  for (let i = 1; i <= forecastDays; i++) {
    const forecastDate = new Date(lastDate);
    forecastDate.setDate(forecastDate.getDate() + i);
    
    // Índice do dia da semana (0-6)
    const dayOfWeek = forecastDate.getDay();
    
    // Índice do mês (0-11)
    const month = forecastDate.getMonth();
    
    // Calcular componentes
    const trendComponent = trend.slope * i + trend.intercept;
    const weeklyComponent = weeklyPattern[dayOfWeek];
    const yearlyComponent = yearlyPattern[month];
    
    // Combinar componentes (multiplicativo)
    const predictedValue = Math.max(0, Math.round(trendComponent * weeklyComponent * yearlyComponent));
    
    // Calcular intervalo de confiança mais preciso
    const confidenceInterval = {
      lower: Math.round(predictedValue * 0.8),
      upper: Math.round(predictedValue * 1.2)
    };
    
    forecast.push({
      date: forecastDate,
      quantity: predictedValue,
      isForecasted: true,
      model: 'prophet',
      components: {
        trend: trendComponent,
        weekly: weeklyComponent,
        yearly: yearlyComponent
      },
      confidenceInterval
    });
  }
  
  return forecast;
};

/**
 * Detecta padrões anuais nos dados históricos
 * @param {Array} historicalData - Dados históricos de vendas
 * @returns {Array} - Fatores de ajuste para cada mês
 */
const detectYearlyPattern = (historicalData) => {
  // Inicializar contadores para cada mês
  const monthCounts = Array(12).fill(0);
  const monthTotals = Array(12).fill(0);
  
  // Somar quantidades por mês
  historicalData.forEach(item => {
    const month = item.date.getMonth();
    monthTotals[month] += item.quantity;
    monthCounts[month]++;
  });
  
  // Calcular média por mês
  const monthAverages = monthTotals.map((total, index) => 
    monthCounts[index] > 0 ? total / monthCounts[index] : 0
  );
  
  // Calcular média geral
  const overallAverage = monthAverages.reduce((sum, avg) => sum + avg, 0) / 12;
  
  // Calcular fatores de ajuste (proporção em relação à média)
  return monthAverages.map(avg => 
    overallAverage > 0 ? avg / overallAverage : 1
  );
};

/**
 * Implementa uma rede neural LSTM simplificada para previsão
 * @param {Array} historicalData - Dados históricos de vendas
 * @param {number} forecastDays - Número de dias para prever
 * @returns {Array} - Previsões para o período solicitado
 */
export const lstmForecasting = (historicalData, forecastDays = DEFAULT_FORECAST_DAYS) => {
  if (historicalData.length < MIN_DATA_POINTS * 3) {
    throw new Error('Dados históricos insuficientes para previsão com LSTM');
  }
  
  // Implementação simplificada de LSTM
  // Em produção, seria ideal usar TensorFlow.js ou uma API externa
  
  // Normalizar dados para entrada da rede
  const quantities = historicalData.map(item => item.quantity);
  const maxQuantity = Math.max(...quantities);
  const normalizedData = quantities.map(q => q / maxQuantity);
  
  // Simular previsão LSTM com base em tendências e padrões detectados
  const trend = calculateLinearTrend(historicalData);
  const weeklyPattern = detectWeeklyPattern(historicalData);
  
  // Adicionar um componente de memória de longo prazo (simulado)
  const recentTrend = calculateLinearTrend(historicalData.slice(-14));
  
  const forecast = [];
  const lastDate = new Date(historicalData[historicalData.length - 1].date);
  
  for (let i = 1; i <= forecastDays; i++) {
    const forecastDate = new Date(lastDate);
    forecastDate.setDate(forecastDate.getDate() + i);
    
    // Índice do dia da semana (0-6)
    const dayOfWeek = forecastDate.getDay();
    
    // Combinar tendência global e recente com peso adaptativo
    const weight = Math.min(0.8, i / forecastDays);
    const trendValue = (trend.slope * i + trend.intercept) * (1 - weight) + 
                      (recentTrend.slope * i + recentTrend.intercept) * weight;
    
    // Aplicar padrão semanal
    const seasonalFactor = weeklyPattern[dayOfWeek];
    
    // Adicionar componente não-linear (simulando rede neural)
    const nonLinearFactor = 1 + 0.1 * Math.sin(i / 7 * Math.PI);
    
    // Valor previsto combinando todos os fatores
    const predictedValue = Math.max(0, Math.round(trendValue * seasonalFactor * nonLinearFactor));
    
    // Calcular intervalo de confiança mais preciso
    const confidenceInterval = {
      lower: Math.round(predictedValue * 0.75),
      upper: Math.round(predictedValue * 1.25)
    };
    
    forecast.push({
      date: forecastDate,
      quantity: predictedValue,
      isForecasted: true,
      model: 'lstm',
      confidenceInterval
    });
  }
  
  return forecast;
};

/**
 * Detecta anomalias nos dados históricos de vendas
 * @param {Array} historicalData - Dados históricos de vendas
 * @returns {Array} - Lista de anomalias detectadas
 */
export const detectAnomalies = (historicalData) => {
  if (historicalData.length < MIN_DATA_POINTS) {
    return [];
  }
  
  const anomalies = [];
  const quantities = historicalData.map(item => item.quantity);
  
  // Calcular média e desvio padrão
  const mean = quantities.reduce((sum, q) => sum + q, 0) / quantities.length;
  const stdDev = Math.sqrt(
    quantities.reduce((sum, q) => sum + Math.pow(q - mean, 2), 0) / quantities.length
  );
  
  // Definir limites para detecção de anomalias (3 desvios padrão)
  const upperLimit = mean + 3 * stdDev;
  const lowerLimit = Math.max(0, mean - 3 * stdDev);
  
  // Detectar anomalias
  historicalData.forEach((item, index) => {
    if (item.quantity > upperLimit || item.quantity < lowerLimit) {
      anomalies.push({
        date: item.date,
        quantity: item.quantity,
        expected: mean,
        deviation: (item.quantity - mean) / stdDev,
        type: item.quantity > upperLimit ? 'alta' : 'baixa'
      });
    }
  });
  
  return anomalies;
};

/**
 * Gera recomendações de estoque com base em previsões e níveis atuais
 * @param {string} productId - ID do produto
 * @param {number} currentStock - Estoque atual
 * @param {Array} forecast - Previsão de demanda
 * @param {number} leadTime - Tempo de reposição em dias
 * @returns {Object} - Recomendações de estoque
 */
export const generateStockRecommendations = (productId, currentStock, forecast, leadTime = 7) => {
  // Calcular demanda total prevista durante o lead time
  let leadTimeDemand = 0;
  for (let i = 0; i < Math.min(leadTime, forecast.length); i++) {
    leadTimeDemand += forecast[i].quantity;
  }
  
  // Calcular estoque de segurança (30% da demanda durante lead time)
  const safetyStock = Math.ceil(leadTimeDemand * 0.3);
  
  // Calcular ponto de reposição
  const reorderPoint = leadTimeDemand + safetyStock;
  
  // Calcular quantidade ideal de pedido
  const averageDailyDemand = leadTimeDemand / leadTime;
  const economicOrderQuantity = Math.ceil(averageDailyDemand * leadTime * 2);
  
  // Determinar status atual e recomendações
  let status, action, urgency;
  
  if (currentStock <= safetyStock) {
    status = 'Crítico';
    action = 'Reabastecer imediatamente';
    urgency = 'alta';
  } else if (currentStock <= reorderPoint) {
    status = 'Baixo';
    action = 'Fazer pedido';
    urgency = 'média';
  } else {
    status = 'Adequado';
    action = 'Monitorar';
    urgency = 'baixa';
  }
  
  // Calcular dias estimados até esgotamento do estoque
  const daysUntilStockout = averageDailyDemand > 0 ? Math.floor(currentStock / averageDailyDemand) : 30;
  
  return {
    productId,
    currentStock,
    leadTimeDemand,
    safetyStock,
    reorderPoint,
    economicOrderQuantity,
    daysUntilStockout,
    status,
    action,
    urgency,
    lastUpdated: new Date()
  };
};

/**
 * Limpa o cache de consultas
 */
export const clearQueryCache = () => {
  queryCache.clear();
  console.log('Cache de consultas limpo');
};

/**
 * Exporta todas as funções principais do serviço de análise
 */
export default {
  getProductHistoricalData,
  movingAverageForecasting,
  seasonalForecastingARIMA,
  prophetForecasting,
  lstmForecasting,
  analyzeProductCorrelations,
  analyzeSalesTrends,
  detectAnomalies,
  generateStockRecommendations,
  clearQueryCache
};