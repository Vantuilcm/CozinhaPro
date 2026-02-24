/**
 * Serviço de Previsão de Demanda
 * Implementa algoritmos de Machine Learning para prever vendas futuras
 */

import { firestoreService } from './firestoreService';
import { loggerService } from '../utils/loggerService';

class DemandPredictionService {
  constructor() {
    this.historicalData = [];
    this.predictions = {};
    this.modelAccuracy = 0;
  }

  /**
   * Coleta dados históricos de vendas
   * @param {number} days - Número de dias para análise
   * @returns {Promise<Array>} Dados históricos
   */
  async collectHistoricalData(days = 90) {
    try {
      const endDate = new Date();
      const startDate = new Date(endDate.getTime() - (days * 24 * 60 * 60 * 1000));
      
      const salesData = await firestoreService.getSalesInPeriod(startDate, endDate);
      
      // Agrupa dados por dia e produto
      const groupedData = this.groupSalesByDayAndProduct(salesData);
      
      this.historicalData = groupedData;
      loggerService.log('Dados históricos coletados', { days, records: groupedData.length });
      
      return groupedData;
    } catch (error) {
      loggerService.error('Erro ao coletar dados históricos', error);
      throw error;
    }
  }

  /**
   * Agrupa vendas por dia e produto
   * @param {Array} salesData - Dados de vendas
   * @returns {Array} Dados agrupados
   */
  groupSalesByDayAndProduct(salesData) {
    const grouped = {};
    
    salesData.forEach(sale => {
      const date = new Date(sale.date).toISOString().split('T')[0];
      const key = `${date}_${sale.productId}`;
      
      if (!grouped[key]) {
        grouped[key] = {
          date,
          productId: sale.productId,
          productName: sale.productName,
          quantity: 0,
          revenue: 0,
          dayOfWeek: new Date(sale.date).getDay(),
          month: new Date(sale.date).getMonth(),
          isWeekend: [0, 6].includes(new Date(sale.date).getDay()),
          weather: sale.weather || 'normal',
          events: sale.events || []
        };
      }
      
      grouped[key].quantity += sale.quantity;
      grouped[key].revenue += sale.total;
    });
    
    return Object.values(grouped);
  }

  /**
   * Implementa regressão linear simples para previsão
   * @param {Array} data - Dados históricos
   * @param {string} productId - ID do produto
   * @returns {Object} Modelo de previsão
   */
  createLinearRegressionModel(data, productId) {
    const productData = data.filter(d => d.productId === productId)
                           .sort((a, b) => new Date(a.date) - new Date(b.date));
    
    if (productData.length < 7) {
      return null; // Dados insuficientes
    }
    
    const n = productData.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
    
    productData.forEach((point, index) => {
      const x = index; // Posição temporal
      const y = point.quantity;
      
      sumX += x;
      sumY += y;
      sumXY += x * y;
      sumXX += x * x;
    });
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    
    // Calcula R²
    const meanY = sumY / n;
    let ssRes = 0, ssTot = 0;
    
    productData.forEach((point, index) => {
      const predicted = slope * index + intercept;
      ssRes += Math.pow(point.quantity - predicted, 2);
      ssTot += Math.pow(point.quantity - meanY, 2);
    });
    
    const rSquared = 1 - (ssRes / ssTot);
    
    return {
      slope,
      intercept,
      rSquared,
      dataPoints: n,
      productId,
      lastIndex: n - 1
    };
  }

  /**
   * Aplica fatores sazonais à previsão
   * @param {number} basePrediction - Previsão base
   * @param {Date} targetDate - Data alvo
   * @param {string} productId - ID do produto
   * @returns {number} Previsão ajustada
   */
  applySeasonalFactors(basePrediction, targetDate, productId) {
    const dayOfWeek = targetDate.getDay();
    const month = targetDate.getMonth();
    const isWeekend = [0, 6].includes(dayOfWeek);
    
    // Fatores baseados em dados históricos
    const weekendFactor = isWeekend ? 1.3 : 1.0; // Fins de semana vendem 30% mais
    
    // Fatores mensais (exemplo: dezembro vende mais)
    const monthlyFactors = {
      0: 0.9,  // Janeiro
      1: 0.85, // Fevereiro
      2: 0.95, // Março
      3: 1.0,  // Abril
      4: 1.05, // Maio
      5: 1.1,  // Junho
      6: 1.15, // Julho
      7: 1.1,  // Agosto
      8: 1.0,  // Setembro
      9: 1.05, // Outubro
      10: 1.1, // Novembro
      11: 1.25 // Dezembro
    };
    
    const monthlyFactor = monthlyFactors[month] || 1.0;
    
    // Fatores por dia da semana
    const dailyFactors = {
      0: 1.2,  // Domingo
      1: 0.8,  // Segunda
      2: 0.85, // Terça
      3: 0.9,  // Quarta
      4: 1.0,  // Quinta
      5: 1.3,  // Sexta
      6: 1.4   // Sábado
    };
    
    const dailyFactor = dailyFactors[dayOfWeek] || 1.0;
    
    return Math.round(basePrediction * weekendFactor * monthlyFactor * dailyFactor);
  }

  /**
   * Gera previsão para um produto específico
   * @param {string} productId - ID do produto
   * @param {number} daysAhead - Dias à frente para prever
   * @returns {Promise<Object>} Previsão
   */
  async predictProductDemand(productId, daysAhead = 7) {
    try {
      if (this.historicalData.length === 0) {
        await this.collectHistoricalData();
      }
      
      const model = this.createLinearRegressionModel(this.historicalData, productId);
      
      if (!model || model.rSquared < 0.3) {
        // Modelo não confiável, usa média histórica
        return this.fallbackToAverage(productId, daysAhead);
      }
      
      const predictions = [];
      const today = new Date();
      
      for (let i = 1; i <= daysAhead; i++) {
        const targetDate = new Date(today.getTime() + (i * 24 * 60 * 60 * 1000));
        const futureIndex = model.lastIndex + i;
        
        const basePrediction = model.slope * futureIndex + model.intercept;
        const adjustedPrediction = this.applySeasonalFactors(basePrediction, targetDate, productId);
        
        predictions.push({
          date: targetDate.toISOString().split('T')[0],
          predictedQuantity: Math.max(0, adjustedPrediction),
          confidence: model.rSquared,
          factors: {
            dayOfWeek: targetDate.getDay(),
            isWeekend: [0, 6].includes(targetDate.getDay()),
            month: targetDate.getMonth()
          }
        });
      }
      
      const result = {
        productId,
        predictions,
        modelAccuracy: model.rSquared,
        dataPoints: model.dataPoints,
        generatedAt: new Date().toISOString()
      };
      
      // Salva previsão no cache
      this.predictions[productId] = result;
      
      loggerService.log('Previsão gerada', { productId, accuracy: model.rSquared });
      
      return result;
    } catch (error) {
      loggerService.error('Erro ao gerar previsão', error);
      throw error;
    }
  }

  /**
   * Fallback para média histórica quando modelo não é confiável
   * @param {string} productId - ID do produto
   * @param {number} daysAhead - Dias à frente
   * @returns {Object} Previsão baseada em média
   */
  fallbackToAverage(productId, daysAhead) {
    const productData = this.historicalData.filter(d => d.productId === productId);
    
    if (productData.length === 0) {
      return {
        productId,
        predictions: [],
        modelAccuracy: 0,
        dataPoints: 0,
        method: 'insufficient_data'
      };
    }
    
    const averageQuantity = productData.reduce((sum, d) => sum + d.quantity, 0) / productData.length;
    const predictions = [];
    const today = new Date();
    
    for (let i = 1; i <= daysAhead; i++) {
      const targetDate = new Date(today.getTime() + (i * 24 * 60 * 60 * 1000));
      const adjustedPrediction = this.applySeasonalFactors(averageQuantity, targetDate, productId);
      
      predictions.push({
        date: targetDate.toISOString().split('T')[0],
        predictedQuantity: Math.max(0, Math.round(adjustedPrediction)),
        confidence: 0.5, // Baixa confiança
        factors: {
          dayOfWeek: targetDate.getDay(),
          isWeekend: [0, 6].includes(targetDate.getDay()),
          month: targetDate.getMonth()
        }
      });
    }
    
    return {
      productId,
      predictions,
      modelAccuracy: 0.5,
      dataPoints: productData.length,
      method: 'historical_average',
      generatedAt: new Date().toISOString()
    };
  }

  /**
   * Gera previsões para todos os produtos
   * @param {number} daysAhead - Dias à frente
   * @returns {Promise<Array>} Previsões de todos os produtos
   */
  async predictAllProducts(daysAhead = 7) {
    try {
      if (this.historicalData.length === 0) {
        await this.collectHistoricalData();
      }
      
      const uniqueProducts = [...new Set(this.historicalData.map(d => d.productId))];
      const allPredictions = [];
      
      for (const productId of uniqueProducts) {
        const prediction = await this.predictProductDemand(productId, daysAhead);
        allPredictions.push(prediction);
      }
      
      loggerService.log('Previsões geradas para todos os produtos', { 
        totalProducts: uniqueProducts.length,
        daysAhead 
      });
      
      return allPredictions;
    } catch (error) {
      loggerService.error('Erro ao gerar previsões para todos os produtos', error);
      throw error;
    }
  }

  /**
   * Obtém previsão em cache ou gera nova
   * @param {string} productId - ID do produto
   * @param {number} daysAhead - Dias à frente
   * @returns {Promise<Object>} Previsão
   */
  async getCachedPrediction(productId, daysAhead = 7) {
    const cached = this.predictions[productId];
    
    if (cached) {
      const cacheAge = Date.now() - new Date(cached.generatedAt).getTime();
      const maxAge = 6 * 60 * 60 * 1000; // 6 horas
      
      if (cacheAge < maxAge) {
        return cached;
      }
    }
    
    return await this.predictProductDemand(productId, daysAhead);
  }

  /**
   * Avalia precisão do modelo comparando previsões com vendas reais
   * @param {string} productId - ID do produto
   * @returns {Promise<Object>} Métricas de precisão
   */
  async evaluateModelAccuracy(productId) {
    try {
      // Pega dados dos últimos 30 dias para teste
      const testEndDate = new Date();
      const testStartDate = new Date(testEndDate.getTime() - (30 * 24 * 60 * 60 * 1000));
      
      const actualSales = await firestoreService.getSalesInPeriod(testStartDate, testEndDate);
      const actualData = this.groupSalesByDayAndProduct(actualSales)
                            .filter(d => d.productId === productId);
      
      if (actualData.length < 7) {
        return { error: 'Dados insuficientes para avaliação' };
      }
      
      // Usa dados anteriores para treinar modelo
      const trainEndDate = new Date(testStartDate.getTime() - (24 * 60 * 60 * 1000));
      const trainStartDate = new Date(trainEndDate.getTime() - (60 * 24 * 60 * 60 * 1000));
      
      const trainSales = await firestoreService.getSalesInPeriod(trainStartDate, trainEndDate);
      const trainData = this.groupSalesByDayAndProduct(trainSales);
      
      const model = this.createLinearRegressionModel(trainData, productId);
      
      if (!model) {
        return { error: 'Não foi possível criar modelo' };
      }
      
      // Compara previsões com dados reais
      let totalError = 0;
      let totalActual = 0;
      
      actualData.forEach((actual, index) => {
        const futureIndex = model.lastIndex + index + 1;
        const basePrediction = model.slope * futureIndex + model.intercept;
        const prediction = this.applySeasonalFactors(
          basePrediction, 
          new Date(actual.date), 
          productId
        );
        
        totalError += Math.abs(actual.quantity - prediction);
        totalActual += actual.quantity;
      });
      
      const mape = (totalError / totalActual) * 100; // Mean Absolute Percentage Error
      const accuracy = Math.max(0, 100 - mape);
      
      return {
        productId,
        accuracy: accuracy.toFixed(2),
        mape: mape.toFixed(2),
        testPeriod: {
          start: testStartDate.toISOString().split('T')[0],
          end: testEndDate.toISOString().split('T')[0]
        },
        dataPoints: actualData.length
      };
    } catch (error) {
      loggerService.error('Erro ao avaliar precisão do modelo', error);
      throw error;
    }
  }
}

export const demandPredictionService = new DemandPredictionService();
export default demandPredictionService;