/**
 * Módulo de Análise de Dados e Previsão de Demanda
 * 
 * Este arquivo exporta todas as funcionalidades do sistema de análise
 * para facilitar o acesso aos componentes e serviços, incluindo os serviços
 * de otimização de consultas ao Firestore e processamento em lote.
 */

// Importar serviços
import analyticsService from './analyticsService';
import { 
  analyzePromotionImpact, 
  predictPromotionImpact, 
  getProductPromotionHistory 
} from './promotionImpactService';
import FirestoreOptimizationService from './FirestoreOptimizationService';
import BatchProcessingService from './BatchProcessingService';

// Exportar todas as funcionalidades
export {
  // Serviço principal de análise
  analyticsService,
  
  // Funções individuais do serviço de análise
  getProductHistoricalData,
  movingAverageForecasting,
  seasonalForecastingARIMA,
  prophetForecasting,
  lstmForecasting,
  analyzeProductCorrelations,
  analyzeSalesTrends,
  detectAnomalies,
  generateStockRecommendations,
  clearQueryCache,
  
  // Funções do serviço de impacto de promoções
  analyzePromotionImpact,
  predictPromotionImpact,
  getProductPromotionHistory
} from './analyticsService';

// Exportar serviços de otimização
export { FirestoreOptimizationService, BatchProcessingService };

// Exportar por padrão o serviço completo
export default analyticsService;