/**
 * Serviço de Modelos Específicos por Categoria
 * 
 * Este serviço implementa algoritmos de previsão adaptados para
 * diferentes categorias de produtos, considerando características
 * específicas de cada grupo.
 */

import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { movingAverageForecasting, seasonalForecastingARIMA, generateForecastWithPromotions } from './analyticsService';
import { integrateExternalDataWithForecasts } from './externalDataService';
import { analyzePromotionImpact, predictPromotionImpact } from './promotionImpactService';

// Constantes para configuração dos modelos
const DEFAULT_FORECAST_DAYS = 30;

// Definição de categorias e suas características
const PRODUCT_CATEGORIES = {
  BEBIDAS: 'bebidas',
  PRATOS_PRINCIPAIS: 'pratos_principais',
  SOBREMESAS: 'sobremesas',
  ENTRADAS: 'entradas',
  ACOMPANHAMENTOS: 'acompanhamentos',
  LANCHES: 'lanches',
  CAFETERIA: 'cafeteria'
};

/**
 * Obtém a categoria de um produto
 * @param {string} productId - ID do produto
 * @returns {Promise<string>} - Categoria do produto
 */
export const getProductCategory = async (productId) => {
  try {
    // Buscar informações do produto no banco de dados
    const productsRef = collection(db, 'products');
    const q = query(productsRef, where('id', '==', productId));
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      throw new Error(`Produto não encontrado: ${productId}`);
    }
    
    const productData = querySnapshot.docs[0].data();
    return productData.category || 'outros';
  } catch (error) {
    console.error('Erro ao obter categoria do produto:', error);
    return 'outros'; // Categoria padrão em caso de erro
  }
};

/**
 * Gera previsões específicas para bebidas
 * @param {Array} historicalData - Dados históricos de vendas
 * @param {number} forecastDays - Número de dias para prever
 * @param {string} location - Localização do estabelecimento
 * @returns {Promise<Array>} - Previsões para o período solicitado
 */
export const beverageForecastModel = async (historicalData, forecastDays = DEFAULT_FORECAST_DAYS, location) => {
  // Bebidas são altamente influenciadas pelo clima e dia da semana
  // Usar modelo sazonal com ajustes para temperatura
  
  // Verificar se há dados suficientes
  if (historicalData.length < 28) { // Mínimo de 4 semanas
    // Usar modelo mais simples se não houver dados suficientes
    const forecasts = movingAverageForecasting(historicalData, 7, forecastDays);
    return integrateExternalDataWithForecasts(forecasts, location, 'bebidas');
  }
  
  // Usar modelo sazonal para capturar padrões semanais
  const forecasts = seasonalForecastingARIMA(historicalData, forecastDays);
  
  // Integrar com dados externos (especialmente clima)
  return integrateExternalDataWithForecasts(forecasts, location, 'bebidas');
};

/**
 * Gera previsões específicas para pratos principais
 * @param {Array} historicalData - Dados históricos de vendas
 * @param {number} forecastDays - Número de dias para prever
 * @param {string} location - Localização do estabelecimento
 * @returns {Promise<Array>} - Previsões para o período solicitado
 */
export const mainDishForecastModel = async (historicalData, forecastDays = DEFAULT_FORECAST_DAYS, location) => {
  // Pratos principais são influenciados por dia da semana e feriados
  // Usar modelo sazonal com ajustes para eventos especiais
  
  // Verificar se há dados suficientes
  if (historicalData.length < 28) { // Mínimo de 4 semanas
    // Usar modelo mais simples se não houver dados suficientes
    const forecasts = movingAverageForecasting(historicalData, 7, forecastDays);
    return integrateExternalDataWithForecasts(forecasts, location, 'pratos_principais');
  }
  
  // Detectar padrão semanal mais forte para pratos principais
  const weeklyPattern = detectWeeklyPatternEnhanced(historicalData);
  
  // Aplicar modelo sazonal com padrão semanal aprimorado
  const forecasts = seasonalForecastingARIMA(historicalData, forecastDays);
  
  // Integrar com dados externos (especialmente feriados e eventos)
  return integrateExternalDataWithForecasts(forecasts, location, 'pratos_principais');
};

/**
 * Gera previsões específicas para sobremesas
 * @param {Array} historicalData - Dados históricos de vendas
 * @param {number} forecastDays - Número de dias para prever
 * @param {string} location - Localização do estabelecimento
 * @returns {Promise<Array>} - Previsões para o período solicitado
 */
export const dessertForecastModel = async (historicalData, forecastDays = DEFAULT_FORECAST_DAYS, location) => {
  // Sobremesas têm correlação com vendas de pratos principais
  // Usar modelo que considera essa correlação
  
  // Verificar se há dados suficientes
  if (historicalData.length < 21) { // Mínimo de 3 semanas
    // Usar modelo mais simples se não houver dados suficientes
    const forecasts = movingAverageForecasting(historicalData, 7, forecastDays);
    return integrateExternalDataWithForecasts(forecasts, location, 'sobremesas');
  }
  
  // Usar média móvel ponderada para sobremesas
  const forecasts = weightedMovingAverageForecasting(historicalData, forecastDays);
  
  // Integrar com dados externos
  return integrateExternalDataWithForecasts(forecasts, location, 'sobremesas');
};

/**
 * Gera previsões específicas para cafeteria
 * @param {Array} historicalData - Dados históricos de vendas
 * @param {number} forecastDays - Número de dias para prever
 * @param {string} location - Localização do estabelecimento
 * @returns {Promise<Array>} - Previsões para o período solicitado
 */
export const coffeeForecastModel = async (historicalData, forecastDays = DEFAULT_FORECAST_DAYS, location) => {
  // Produtos de cafeteria têm padrões diários específicos (manhã/tarde)
  // Usar modelo que considera horários de pico
  
  // Verificar se há dados suficientes
  if (historicalData.length < 14) { // Mínimo de 2 semanas
    // Usar modelo mais simples se não houver dados suficientes
    const forecasts = movingAverageForecasting(historicalData, 7, forecastDays);
    return integrateExternalDataWithForecasts(forecasts, location, 'cafeteria');
  }
  
  // Usar modelo sazonal para cafeteria
  const forecasts = seasonalForecastingARIMA(historicalData, forecastDays);
  
  // Integrar com dados externos (especialmente clima)
  return integrateExternalDataWithForecasts(forecasts, location, 'cafeteria');
};

/**
 * Implementação de média móvel ponderada para categorias específicas
 * @param {Array} historicalData - Dados históricos de vendas
 * @param {number} forecastDays - Número de dias para prever
 * @returns {Array} - Previsões para o período solicitado
 */
const weightedMovingAverageForecasting = (historicalData, forecastDays = DEFAULT_FORECAST_DAYS) => {
  if (historicalData.length < 7) {
    throw new Error('Dados históricos insuficientes para previsão confiável');
  }
  
  // Extrair apenas as quantidades para cálculo
  const quantities = historicalData.map(item => item.quantity);
  const forecast = [];
  
  // Definir pesos para os dias mais recentes (mais peso para dias mais recentes)
  const weights = [0.05, 0.05, 0.1, 0.1, 0.15, 0.25, 0.3]; // Soma = 1.0
  
  // Calcular a média móvel ponderada dos dados históricos
  let weightedSum = 0;
  for (let i = 0; i < weights.length; i++) {
    const idx = quantities.length - weights.length + i;
    if (idx >= 0) {
      weightedSum += quantities[idx] * weights[i];
    }
  }
  
  // Gerar previsões para os próximos dias
  const lastDate = new Date(historicalData[historicalData.length - 1].date);
  
  for (let i = 1; i <= forecastDays; i++) {
    const forecastDate = new Date(lastDate);
    forecastDate.setDate(forecastDate.getDate() + i);
    
    // Ajustar para dia da semana
    const dayOfWeek = forecastDate.getDay();
    let dayFactor = 1.0;
    
    // Ajuste simplificado por dia da semana
    if (dayOfWeek === 5 || dayOfWeek === 6) { // Sexta e Sábado
      dayFactor = 1.2; // Aumento de 20% nos fins de semana
    } else if (dayOfWeek === 0) { // Domingo
      dayFactor = 0.9; // Redução de 10% aos domingos
    }
    
    const predictedValue = Math.round(weightedSum * dayFactor);
    
    forecast.push({
      date: forecastDate,
      quantity: predictedValue,
      isForecasted: true,
      confidenceInterval: {
        lower: Math.round(predictedValue * 0.75),
        upper: Math.round(predictedValue * 1.25)
      }
    });
  }
  
  return forecast;
};

/**
 * Detecta padrões semanais aprimorados nos dados históricos
 * @param {Array} historicalData - Dados históricos de vendas
 * @returns {Array} - Fatores de ajuste para cada dia da semana
 */
const detectWeeklyPatternEnhanced = (historicalData) => {
  // Inicializar contadores para cada dia da semana
  const dayCounts = [0, 0, 0, 0, 0, 0, 0];
  const dayTotals = [0, 0, 0, 0, 0, 0, 0];
  
  // Somar quantidades por dia da semana
  historicalData.forEach(item => {
    const dayOfWeek = item.date.getDay();
    dayTotals[dayOfWeek] += item.quantity;
    dayCounts[dayOfWeek]++;
  });
  
  // Calcular médias por dia da semana
  const dayAverages = dayTotals.map((total, index) => 
    dayCounts[index] > 0 ? total / dayCounts[index] : 0
  );
  
  // Calcular média geral
  const overallAverage = dayAverages.reduce((sum, avg) => sum + avg, 0) / 7;
  
  // Calcular fatores de ajuste
  const weeklyPattern = dayAverages.map(avg => 
    overallAverage > 0 ? avg / overallAverage : 1
  );
  
  return weeklyPattern;
};

/**
 * Seleciona e aplica o modelo de previsão mais adequado para a categoria do produto
 * @param {string} productId - ID do produto
 * @param {Array} historicalData - Dados históricos de vendas
 * @param {number} forecastDays - Número de dias para prever
 * @param {string} location - Localização do estabelecimento
 * @returns {Promise<Array>} - Previsões para o período solicitado
 */
export const generateCategorySpecificForecast = async (productId, historicalData, forecastDays = DEFAULT_FORECAST_DAYS, location = 'São Paulo') => {
  try {
    // Obter categoria do produto
    const category = await getProductCategory(productId);
    
    // Selecionar modelo apropriado com base na categoria
    switch (category) {
      case PRODUCT_CATEGORIES.BEBIDAS:
        return beverageForecastModel(historicalData, forecastDays, location);
        
      case PRODUCT_CATEGORIES.PRATOS_PRINCIPAIS:
        return mainDishForecastModel(historicalData, forecastDays, location);
        
      case PRODUCT_CATEGORIES.SOBREMESAS:
        return dessertForecastModel(historicalData, forecastDays, location);
        
      case PRODUCT_CATEGORIES.CAFETERIA:
        return coffeeForecastModel(historicalData, forecastDays, location);
        
      default:
        // Para outras categorias, usar modelo sazonal padrão
        const forecasts = seasonalForecastingARIMA(historicalData, forecastDays);
        return integrateExternalDataWithForecasts(forecasts, location, category);
    }
  } catch (error) {
    console.error('Erro ao gerar previsão específica por categoria:', error);
    // Fallback para modelo padrão em caso de erro
    return seasonalForecastingARIMA(historicalData, forecastDays);
  }
};