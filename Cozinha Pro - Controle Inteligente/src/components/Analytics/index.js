/**
 * Índice de exportação para componentes de análise
 * 
 * Este arquivo exporta todos os componentes relacionados à análise de dados
 * e previsão de demanda, incluindo componentes de visualização avançada e
 * exportação de relatórios em PDF.
 */

// Componentes de visualização básica
export { default as DemandForecastChart } from './DemandForecastChart';
export { default as SalesTrendAnalysis } from './SalesTrendAnalysis';
export { default as ProductCorrelationView } from './ProductCorrelationView';
export { default as ResponsiveChartView } from './ResponsiveChartView';

// Componentes de visualização avançada
export { default as MultiProductForecastView } from './MultiProductForecastView';
export { default as ExternalFactorsAnalysisView } from './ExternalFactorsAnalysisView';

// Componentes de exportação
export { default as PDFReportExporter } from './PDFReportExporter';
export { default as AnalyticsExportIntegration } from './AnalyticsExportIntegration';

// Tela principal de análises
export { default as AdvancedAnalyticsView } from './AdvancedAnalyticsView';

// Exemplo de integração com serviços de otimização
export { default as AnalyticsIntegrationExample } from './AnalyticsIntegrationExample';

// Nota: Para otimização de consultas ao Firestore, utilize o FirestoreOptimizationService
// Para processamento em lote de grandes volumes de dados, utilize o BatchProcessingService
// Exemplo: import { FirestoreOptimizationService, BatchProcessingService } from '../../services/analytics';