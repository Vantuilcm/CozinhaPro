/**
 * Serviço de Análise de Impacto de Promoções
 * 
 * Este serviço implementa funcionalidades para analisar o impacto de promoções
 * nas vendas de produtos, permitindo quantificar o efeito de diferentes tipos
 * de promoções e otimizar estratégias futuras.
 */

import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { getProductHistoricalData } from './analyticsService';

// Constantes para configuração da análise
const MIN_DATA_POINTS = 7; // Mínimo de pontos de dados para análise confiável
const DEFAULT_COMPARISON_DAYS = 14; // Período padrão para comparação (antes/depois)

// Tipos de promoções suportadas
const PROMOTION_TYPES = {
  DISCOUNT_PERCENTAGE: 'discount_percentage',
  DISCOUNT_FIXED: 'discount_fixed',
  BUY_X_GET_Y: 'buy_x_get_y',
  BUNDLE: 'bundle',
  HAPPY_HOUR: 'happy_hour',
  LOYALTY_PROGRAM: 'loyalty_program'
};

/**
 * Obtém o histórico de promoções para um produto específico
 * @param {string} productId - ID do produto
 * @param {number} days - Número de dias para buscar histórico
 * @returns {Promise<Array>} - Array com dados históricos de promoções
 */
export const getProductPromotionHistory = async (productId, days = 90) => {
  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const promotionsRef = collection(db, 'promotions');
    const q = query(
      promotionsRef,
      where('products', 'array-contains', productId),
      where('startDate', '>=', startDate),
      orderBy('startDate', 'asc')
    );
    
    const querySnapshot = await getDocs(q);
    const promotionData = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      promotionData.push({
        id: doc.id,
        startDate: data.startDate.toDate(),
        endDate: data.endDate.toDate(),
        type: data.type,
        value: data.value,
        description: data.description
      });
    });
    
    return promotionData;
  } catch (error) {
    console.error('Erro ao obter histórico de promoções:', error);
    throw new Error('Falha ao recuperar histórico de promoções');
  }
};

/**
 * Analisa o impacto de uma promoção específica nas vendas
 * @param {string} productId - ID do produto
 * @param {Object} promotion - Dados da promoção
 * @param {number} comparisonDays - Dias para comparar antes/depois (padrão: 14)
 * @returns {Promise<Object>} - Análise de impacto da promoção
 */
export const analyzePromotionImpact = async (productId, promotion, comparisonDays = DEFAULT_COMPARISON_DAYS) => {
  try {
    // Obter dados históricos de vendas
    const totalDays = comparisonDays * 2 + Math.ceil((promotion.endDate - promotion.startDate) / (24 * 60 * 60 * 1000));
    const historicalData = await getProductHistoricalData(productId, totalDays);
    
    if (historicalData.length < MIN_DATA_POINTS) {
      throw new Error('Dados históricos insuficientes para análise confiável');
    }
    
    // Separar dados em períodos: antes, durante e depois da promoção
    const beforePromotion = [];
    const duringPromotion = [];
    const afterPromotion = [];
    
    historicalData.forEach(item => {
      if (item.date < promotion.startDate) {
        beforePromotion.push(item);
      } else if (item.date <= promotion.endDate) {
        duringPromotion.push(item);
      } else {
        afterPromotion.push(item);
      }
    });
    
    // Calcular médias de vendas para cada período
    const avgBefore = calculateAverageQuantity(beforePromotion);
    const avgDuring = calculateAverageQuantity(duringPromotion);
    const avgAfter = calculateAverageQuantity(afterPromotion);
    
    // Calcular impacto percentual
    const impactPercentage = avgBefore > 0 ? ((avgDuring - avgBefore) / avgBefore) * 100 : 0;
    
    // Calcular efeito residual (pós-promoção)
    const residualEffect = avgBefore > 0 ? ((avgAfter - avgBefore) / avgBefore) * 100 : 0;
    
    // Calcular ROI estimado da promoção
    const roi = calculatePromotionROI(promotion, beforePromotion, duringPromotion);
    
    return {
      productId,
      promotionId: promotion.id,
      promotionType: promotion.type,
      promotionValue: promotion.value,
      startDate: promotion.startDate,
      endDate: promotion.endDate,
      avgQuantityBefore: avgBefore,
      avgQuantityDuring: avgDuring,
      avgQuantityAfter: avgAfter,
      impactPercentage,
      residualEffect,
      roi,
      effectiveness: categorizeEffectiveness(impactPercentage, roi),
      dataPoints: {
        before: beforePromotion.length,
        during: duringPromotion.length,
        after: afterPromotion.length
      }
    };
  } catch (error) {
    console.error('Erro ao analisar impacto da promoção:', error);
    throw new Error('Falha ao analisar impacto da promoção');
  }
};

/**
 * Analisa o impacto de todas as promoções para um produto
 * @param {string} productId - ID do produto
 * @param {number} days - Número de dias para analisar
 * @returns {Promise<Array>} - Lista de análises de impacto
 */
export const analyzeAllPromotions = async (productId, days = 90) => {
  try {
    // Obter histórico de promoções
    const promotions = await getProductPromotionHistory(productId, days);
    
    if (promotions.length === 0) {
      return [];
    }
    
    // Analisar cada promoção individualmente
    const impactAnalyses = [];
    
    for (const promotion of promotions) {
      try {
        const analysis = await analyzePromotionImpact(productId, promotion);
        impactAnalyses.push(analysis);
      } catch (error) {
        console.warn(`Não foi possível analisar promoção ${promotion.id}:`, error.message);
      }
    }
    
    return impactAnalyses;
  } catch (error) {
    console.error('Erro ao analisar todas as promoções:', error);
    throw new Error('Falha ao analisar promoções');
  }
};

/**
 * Identifica o tipo de promoção mais eficaz para um produto
 * @param {string} productId - ID do produto
 * @param {number} days - Número de dias para analisar
 * @returns {Promise<Object>} - Análise de eficácia por tipo de promoção
 */
export const identifyMostEffectivePromotionType = async (productId, days = 180) => {
  try {
    // Obter análises de todas as promoções
    const analyses = await analyzeAllPromotions(productId, days);
    
    if (analyses.length === 0) {
      return {
        productId,
        hasEnoughData: false,
        message: 'Não há promoções suficientes para análise'
      };
    }
    
    // Agrupar análises por tipo de promoção
    const analysesByType = {};
    
    analyses.forEach(analysis => {
      if (!analysesByType[analysis.promotionType]) {
        analysesByType[analysis.promotionType] = [];
      }
      analysesByType[analysis.promotionType].push(analysis);
    });
    
    // Calcular eficácia média por tipo
    const effectivenessByType = {};
    
    for (const [type, typeAnalyses] of Object.entries(analysesByType)) {
      const avgImpact = typeAnalyses.reduce((sum, a) => sum + a.impactPercentage, 0) / typeAnalyses.length;
      const avgROI = typeAnalyses.reduce((sum, a) => sum + a.roi, 0) / typeAnalyses.length;
      
      effectivenessByType[type] = {
        avgImpactPercentage: avgImpact,
        avgROI,
        count: typeAnalyses.length,
        effectiveness: categorizeEffectiveness(avgImpact, avgROI)
      };
    }
    
    // Identificar o tipo mais eficaz
    let mostEffectiveType = null;
    let highestScore = -Infinity;
    
    for (const [type, data] of Object.entries(effectivenessByType)) {
      // Pontuação combinada de impacto e ROI
      const score = data.avgImpactPercentage * 0.7 + data.avgROI * 0.3;
      
      if (score > highestScore) {
        highestScore = score;
        mostEffectiveType = type;
      }
    }
    
    return {
      productId,
      hasEnoughData: true,
      mostEffectiveType,
      allTypes: effectivenessByType,
      totalPromotionsAnalyzed: analyses.length
    };
  } catch (error) {
    console.error('Erro ao identificar tipo de promoção mais eficaz:', error);
    throw new Error('Falha ao identificar tipo de promoção mais eficaz');
  }
};

/**
 * Prevê o impacto de uma nova promoção com base em histórico
 * @param {string} productId - ID do produto
 * @param {Object} newPromotion - Dados da nova promoção
 * @returns {Promise<Object>} - Previsão de impacto
 */
export const predictPromotionImpact = async (productId, newPromotion) => {
  try {
    // Obter análises de promoções similares no passado
    const analyses = await analyzeAllPromotions(productId, 365); // Último ano
    
    if (analyses.length === 0) {
      return {
        productId,
        hasEnoughData: false,
        estimatedImpact: 10, // Valor padrão conservador
        confidence: 'baixa',
        message: 'Não há dados históricos suficientes para uma previsão precisa'
      };
    }
    
    // Filtrar promoções do mesmo tipo
    const similarPromotions = analyses.filter(a => a.promotionType === newPromotion.type);
    
    let estimatedImpact;
    let confidence;
    
    if (similarPromotions.length >= 3) {
      // Calcular média ponderada de impacto (promoções mais recentes têm mais peso)
      let totalWeight = 0;
      let weightedImpactSum = 0;
      
      similarPromotions.forEach((promo, index) => {
        const weight = similarPromotions.length - index; // Mais recente = mais peso
        weightedImpactSum += promo.impactPercentage * weight;
        totalWeight += weight;
      });
      
      estimatedImpact = weightedImpactSum / totalWeight;
      confidence = 'alta';
    } else if (analyses.length >= 3) {
      // Usar média de todos os tipos de promoção
      estimatedImpact = analyses.reduce((sum, a) => sum + a.impactPercentage, 0) / analyses.length;
      confidence = 'média';
    } else {
      // Poucos dados, usar estimativa conservadora
      estimatedImpact = analyses.reduce((sum, a) => sum + a.impactPercentage, 0) / analyses.length;
      confidence = 'baixa';
    }
    
    // Ajustar com base no valor da promoção
    if (newPromotion.type === PROMOTION_TYPES.DISCOUNT_PERCENTAGE) {
      // Correlacionar valor do desconto com impacto
      const valueRatio = newPromotion.value / 20; // Normalizar para desconto de 20%
      estimatedImpact *= valueRatio;
    }
    
    return {
      productId,
      promotionType: newPromotion.type,
      promotionValue: newPromotion.value,
      hasEnoughData: true,
      estimatedImpact,
      estimatedROI: estimateROI(newPromotion, estimatedImpact),
      confidence,
      similarPromotionsCount: similarPromotions.length
    };
  } catch (error) {
    console.error('Erro ao prever impacto da promoção:', error);
    throw new Error('Falha ao prever impacto da promoção');
  }
};

/**
 * Recomenda o melhor momento para realizar uma promoção
 * @param {string} productId - ID do produto
 * @param {string} promotionType - Tipo de promoção
 * @returns {Promise<Object>} - Recomendação de timing
 */
export const recommendPromotionTiming = async (productId, promotionType) => {
  try {
    // Obter dados históricos de vendas dos últimos 90 dias
    const historicalData = await getProductHistoricalData(productId, 90);
    
    if (historicalData.length < 30) { // Mínimo de 30 dias para análise confiável
      return {
        productId,
        hasEnoughData: false,
        message: 'Dados históricos insuficientes para recomendação confiável'
      };
    }
    
    // Analisar padrões de vendas por dia da semana
    const salesByDayOfWeek = [0, 0, 0, 0, 0, 0, 0]; // Dom, Seg, ..., Sáb
    const countByDayOfWeek = [0, 0, 0, 0, 0, 0, 0];
    
    historicalData.forEach(item => {
      const dayOfWeek = item.date.getDay();
      salesByDayOfWeek[dayOfWeek] += item.quantity;
      countByDayOfWeek[dayOfWeek]++;
    });
    
    // Calcular média por dia da semana
    const avgByDayOfWeek = salesByDayOfWeek.map((total, index) => 
      countByDayOfWeek[index] > 0 ? total / countByDayOfWeek[index] : 0
    );
    
    // Identificar dias com vendas mais baixas (melhores para promoção)
    const minAvgSales = Math.min(...avgByDayOfWeek.filter(avg => avg > 0));
    const lowSalesDays = avgByDayOfWeek
      .map((avg, index) => ({ day: index, avg }))
      .filter(item => item.avg > 0 && item.avg <= minAvgSales * 1.2) // Até 20% acima do mínimo
      .map(item => item.day);
    
    // Identificar dias com vendas mais altas (melhores para promoções específicas)
    const maxAvgSales = Math.max(...avgByDayOfWeek);
    const highSalesDays = avgByDayOfWeek
      .map((avg, index) => ({ day: index, avg }))
      .filter(item => item.avg >= maxAvgSales * 0.8) // Pelo menos 80% do máximo
      .map(item => item.day);
    
    // Recomendação baseada no tipo de promoção
    let recommendedDays;
    let strategy;
    
    if (promotionType === PROMOTION_TYPES.DISCOUNT_PERCENTAGE || 
        promotionType === PROMOTION_TYPES.DISCOUNT_FIXED) {
      // Para descontos, recomendar dias de baixas vendas para aumentar demanda
      recommendedDays = lowSalesDays;
      strategy = 'aumentar_demanda';
    } else if (promotionType === PROMOTION_TYPES.BUY_X_GET_Y || 
               promotionType === PROMOTION_TYPES.BUNDLE) {
      // Para promoções de volume, recomendar dias de altas vendas
      recommendedDays = highSalesDays;
      strategy = 'maximizar_volume';
    } else {
      // Para outros tipos, recomendar uma mistura
      recommendedDays = [...new Set([...lowSalesDays, highSalesDays[0]])];
      strategy = 'equilibrado';
    }
    
    // Converter números de dias para nomes
    const dayNames = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
    const recommendedDayNames = recommendedDays.map(day => dayNames[day]);
    
    return {
      productId,
      promotionType,
      hasEnoughData: true,
      recommendedDays: recommendedDayNames,
      strategy,
      salesPattern: {
        byDayOfWeek: avgByDayOfWeek.map((avg, index) => ({
          day: dayNames[index],
          avgSales: avg
        }))
      }
    };
  } catch (error) {
    console.error('Erro ao recomendar timing para promoção:', error);
    throw new Error('Falha ao recomendar timing para promoção');
  }
};

/**
 * Calcula a média de quantidade vendida em um período
 * @param {Array} data - Dados de vendas
 * @returns {number} - Média de quantidade
 */
const calculateAverageQuantity = (data) => {
  if (!data || data.length === 0) return 0;
  const sum = data.reduce((total, item) => total + item.quantity, 0);
  return sum / data.length;
};

/**
 * Calcula o ROI estimado de uma promoção
 * @param {Object} promotion - Dados da promoção
 * @param {Array} beforeData - Dados de vendas antes da promoção
 * @param {Array} duringData - Dados de vendas durante a promoção
 * @returns {number} - ROI estimado em percentual
 */
const calculatePromotionROI = (promotion, beforeData, duringData) => {
  if (!beforeData || !duringData || beforeData.length === 0 || duringData.length === 0) {
    return 0;
  }
  
  // Calcular médias diárias
  const avgQuantityBefore = calculateAverageQuantity(beforeData);
  const avgQuantityDuring = calculateAverageQuantity(duringData);
  
  // Calcular aumento de vendas
  const additionalQuantity = avgQuantityDuring - avgQuantityBefore;
  
  if (additionalQuantity <= 0) return -100; // ROI negativo se não houve aumento
  
  // Estimar receita e custo da promoção
  let promotionCostPerUnit = 0;
  
  if (promotion.type === PROMOTION_TYPES.DISCOUNT_PERCENTAGE) {
    // Custo = percentual do preço
    const avgPrice = beforeData.reduce((sum, item) => sum + item.revenue / item.quantity, 0) / beforeData.length;
    promotionCostPerUnit = avgPrice * (promotion.value / 100);
  } else if (promotion.type === PROMOTION_TYPES.DISCOUNT_FIXED) {
    // Custo = valor fixo
    promotionCostPerUnit = promotion.value;
  } else if (promotion.type === PROMOTION_TYPES.BUY_X_GET_Y) {
    // Custo = preço médio * proporção gratuita
    const avgPrice = beforeData.reduce((sum, item) => sum + item.revenue / item.quantity, 0) / beforeData.length;
    const x = promotion.value.x || 2; // Compre X
    const y = promotion.value.y || 1; // Ganhe Y
    promotionCostPerUnit = avgPrice * (y / (x + y));
  } else {
    // Para outros tipos, usar estimativa conservadora
    const avgPrice = beforeData.reduce((sum, item) => sum + item.revenue / item.quantity, 0) / beforeData.length;
    promotionCostPerUnit = avgPrice * 0.15; // 15% do preço
  }
  
  // Calcular margem média por unidade (antes da promoção)
  const avgRevenueBefore = beforeData.reduce((sum, item) => sum + item.revenue, 0) / beforeData.length;
  const avgMarginBefore = avgRevenueBefore * 0.4; // Estimativa de margem de 40%
  
  // Calcular ROI
  const totalPromotionCost = duringData.length * avgQuantityDuring * promotionCostPerUnit;
  const additionalProfit = additionalQuantity * duringData.length * (avgMarginBefore - promotionCostPerUnit);
  
  if (totalPromotionCost === 0) return 0;
  
  const roi = (additionalProfit / totalPromotionCost) * 100;
  return roi;
};

/**
 * Estima o ROI para uma nova promoção
 * @param {Object} promotion - Dados da promoção
 * @param {number} estimatedImpact - Impacto percentual estimado
 * @returns {number} - ROI estimado
 */
const estimateROI = (promotion, estimatedImpact) => {
  // Implementação simplificada
  if (estimatedImpact <= 0) return -100;
  
  // Correlação aproximada entre impacto e ROI
  let estimatedROI;
  
  if (promotion.type === PROMOTION_TYPES.DISCOUNT_PERCENTAGE) {
    // Para descontos percentuais, ROI diminui com o aumento do desconto
    estimatedROI = (estimatedImpact * 2) - (promotion.value * 1.5);
  } else if (promotion.type === PROMOTION_TYPES.BUY_X_GET_Y) {
    // Para promoções de volume, ROI tende a ser melhor
    estimatedROI = estimatedImpact * 1.5;
  } else {
    // Para outros tipos
    estimatedROI = estimatedImpact * 1.2;
  }
  
  return Math.max(-100, estimatedROI); // Limitar a -100% no mínimo
};

/**
 * Categoriza a efetividade de uma promoção
 * @param {number} impactPercentage - Impacto percentual nas vendas
 * @param {number} roi - ROI da promoção
 * @returns {string} - Categoria de efetividade
 */
const categorizeEffectiveness = (impactPercentage, roi) => {
  if (impactPercentage >= 30 && roi >= 50) {
    return 'excelente';
  } else if (impactPercentage >= 20 && roi >= 20) {
    return 'boa';
  } else if (impactPercentage >= 10 && roi >= 0) {
    return 'moderada';
  } else if (impactPercentage > 0 && roi > -50) {
    return 'baixa';
  } else {
    return 'ineficaz';
  }
};