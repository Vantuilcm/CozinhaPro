/**
 * Componente de integração para exportação de relatórios em PDF
 * 
 * Este componente conecta o PDFReportExporter aos componentes de análise
 * e adiciona botões para exportação de relatórios personalizados.
 */

import React, { useRef } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import PDFReportExporter from './PDFReportExporter';

/**
 * Componente que integra a funcionalidade de exportação de PDF com os componentes de análise
 * 
 * @param {Object} props - Propriedades do componente
 * @param {React.RefObject} props.chartRef - Referência para o componente de gráfico
 * @param {string} props.productName - Nome do produto analisado
 * @param {string} props.analysisType - Tipo de análise (forecast, trends, correlations, anomalies)
 * @param {Array} props.data - Dados da análise
 * @param {number} props.period - Período analisado em dias
 * @param {Array} props.recommendations - Recomendações geradas pela análise
 * @param {string} props.customTitle - Título personalizado para o relatório
 */
const AnalyticsExportIntegration = ({
  chartRef,
  productName,
  analysisType,
  data,
  period = 30,
  recommendations = [],
  customTitle,
}) => {
  // Mapear o tipo de análise para o formato esperado pelo PDFReportExporter
  const mapAnalysisTypeToReportType = (type) => {
    const typeMap = {
      'previsão': 'forecast',
      'tendência': 'trends',
      'correlação': 'correlations',
      'anomalia': 'anomalies',
      // Mapeamentos em inglês para compatibilidade
      'forecast': 'forecast',
      'trends': 'trends',
      'correlations': 'correlations',
      'anomalies': 'anomalies',
    };
    
    return typeMap[type.toLowerCase()] || 'forecast';
  };
  
  // Gerar recomendações com base no tipo de análise e dados
  const generateRecommendations = () => {
    if (recommendations && recommendations.length > 0) {
      return recommendations;
    }
    
    // Recomendações padrão baseadas no tipo de análise
    const defaultRecommendations = [];
    
    switch (analysisType.toLowerCase()) {
      case 'previsão':
      case 'forecast':
        if (data && data.length > 0) {
          const forecastData = data.filter(item => item.isForecasted);
          const avgForecast = forecastData.reduce((sum, item) => sum + item.quantity, 0) / forecastData.length;
          
          defaultRecommendations.push(
            `Mantenha um estoque mínimo de ${Math.ceil(avgForecast * 1.2)} unidades para atender à demanda prevista.`
          );
          defaultRecommendations.push(
            `Considere programar reposições semanais para manter níveis de estoque adequados.`
          );
        }
        break;
        
      case 'tendência':
      case 'trends':
        if (data && data.length > 2) {
          const firstValue = data[0].quantity;
          const lastValue = data[data.length - 1].quantity;
          const growthRate = ((lastValue - firstValue) / firstValue) * 100;
          
          if (growthRate > 10) {
            defaultRecommendations.push(
              `Aumente a produção em pelo menos ${Math.ceil(growthRate / 10) * 10}% para atender ao crescimento da demanda.`
            );
          } else if (growthRate < -10) {
            defaultRecommendations.push(
              `Considere reduzir a produção ou criar promoções para estimular as vendas.`
            );
          } else {
            defaultRecommendations.push(
              `Mantenha os níveis atuais de produção, pois a demanda está relativamente estável.`
            );
          }
        }
        break;
        
      case 'correlação':
      case 'correlations':
        if (data && data.length > 0) {
          const topCorrelation = data[0];
          defaultRecommendations.push(
            `Considere criar pacotes promocionais combinando ${productName} com ${topCorrelation.name}.`
          );
          defaultRecommendations.push(
            `Posicione estes produtos próximos uns aos outros para aumentar vendas cruzadas.`
          );
        }
        break;
        
      default:
        defaultRecommendations.push(
          `Analise regularmente os dados para identificar padrões e tendências.`
        );
    }
    
    return defaultRecommendations;
  };

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Exportar Relatório</Text>
      <PDFReportExporter
        data={data}
        productName={productName}
        reportType={mapAnalysisTypeToReportType(analysisType)}
        chartRef={chartRef}
        period={period}
        recommendations={generateRecommendations()}
        customTitle={customTitle || `Análise de ${analysisType} - ${productName}`}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 20,
    marginBottom: 10,
    padding: 10,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
});

export default AnalyticsExportIntegration;