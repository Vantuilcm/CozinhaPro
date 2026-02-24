/**
 * Componente para visualização de previsões de demanda
 * 
 * Este componente exibe gráficos interativos com dados históricos
 * e previsões futuras de demanda para produtos.
 */

import React, { useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { Card } from 'react-native-elements';
import ResponsiveChartView from './ResponsiveChartView';
import AnalyticsExportIntegration from './AnalyticsExportIntegration';

const screenWidth = Dimensions.get('window').width;

const DemandForecastChart = ({ data, productName, period = 30 }) => {
  // Referência para o componente de gráfico para captura de imagem
  const chartRef = useRef(null);
  // Verificar se há dados disponíveis
  if (!data || data.length === 0) {
    return (
      <View style={styles.messageContainer}>
        <Text style={styles.messageText}>Não há dados suficientes para gerar previsões</Text>
      </View>
    );
  }
  
  // Separar dados históricos e previsões
  const historicalData = data.filter(item => !item.isForecasted);
  const forecastData = data.filter(item => item.isForecasted);
  
  // Preparar dados para o gráfico
  const chartData = {
    labels: data.map(item => {
      const date = new Date(item.date);
      return `${date.getDate()}/${date.getMonth() + 1}`;
    }),
    datasets: [
      {
        data: data.map(item => item.quantity),
        color: (opacity = 1) => item => item.isForecasted ? `rgba(0, 102, 204, ${opacity})` : `rgba(46, 204, 113, ${opacity})`,
        strokeWidth: 2
      },
      // Adicionar intervalo de confiança como área sombreada (opcional)
      {
        data: forecastData.map(item => item.confidenceInterval?.upper || item.quantity),
        color: (opacity = 0.1) => `rgba(0, 102, 204, ${opacity})`,
        strokeWidth: 0,
      },
      {
        data: forecastData.map(item => item.confidenceInterval?.lower || item.quantity),
        color: (opacity = 0.1) => `rgba(0, 102, 204, ${opacity})`,
        strokeWidth: 0,
      }
    ]
  };
  
  // Calcular estatísticas
  const calculateStats = () => {
    if (historicalData.length === 0 || forecastData.length === 0) return null;
    
    // Média histórica
    const historicalAvg = historicalData.reduce((sum, item) => sum + item.quantity, 0) / historicalData.length;
    
    // Média prevista
    const forecastAvg = forecastData.reduce((sum, item) => sum + item.quantity, 0) / forecastData.length;
    
    // Variação percentual
    const percentChange = ((forecastAvg - historicalAvg) / historicalAvg) * 100;
    
    // Valor máximo previsto
    const maxForecast = Math.max(...forecastData.map(item => item.quantity));
    
    // Valor mínimo previsto
    const minForecast = Math.min(...forecastData.map(item => item.quantity));
    
    return {
      historicalAvg: Math.round(historicalAvg),
      forecastAvg: Math.round(forecastAvg),
      percentChange,
      maxForecast,
      minForecast
    };
  };
  
  const stats = calculateStats();
  
  return (
    <ScrollView style={styles.container}>
      <Card containerStyle={styles.card}>
        <Card.Title style={styles.cardTitle}>
          Previsão de Demanda: {productName}
        </Card.Title>
        
        <View style={styles.chartContainer} ref={chartRef}>
          <ResponsiveChartView
            data={chartData}
            type="line"
            height={220}
            showDataLabels={false}
            showGrid={true}
            title="Previsão de Demanda"
            subtitle={`Histórico e previsão para ${productName}`}
          />
        </View>
        
        <View style={styles.legendContainer}>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: 'rgba(46, 204, 113, 1)' }]} />
            <Text style={styles.legendText}>Dados Históricos</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: 'rgba(0, 102, 204, 1)' }]} />
            <Text style={styles.legendText}>Previsão</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: 'rgba(0, 102, 204, 0.1)' }]} />
            <Text style={styles.legendText}>Intervalo de Confiança</Text>
          </View>
        </View>
        
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Média Histórica</Text>
            <Text style={styles.statValue}>
              {Math.round(historicalData.reduce((sum, item) => sum + item.quantity, 0) / historicalData.length)}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Média Prevista</Text>
            <Text style={styles.statValue}>
              {Math.round(forecastData.reduce((sum, item) => sum + item.quantity, 0) / forecastData.length)}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Variação</Text>
            <Text style={styles.statValue}>
              {calculateGrowthRate(historicalData, forecastData)}%
            </Text>
          </View>
        </View>
        
        <AnalyticsExportIntegration
          chartRef={chartRef}
          productName={productName}
          analysisType="previsão"
          data={data}
          period={period}
          recommendations={[
            `Mantenha um estoque mínimo de ${Math.round(forecastData.reduce((sum, item) => sum + item.quantity, 0) / forecastData.length * 1.2)} unidades.`,
            `Variação prevista de ${calculateGrowthRate(historicalData, forecastData)}% em relação ao histórico.`,
            `Planeje reposições considerando o pico de demanda de ${Math.max(...forecastData.map(item => item.quantity))} unidades.`
          ]}
        />
      </Card>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  messageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  messageText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  chartCard: {
    borderRadius: 8,
    marginBottom: 16,
    padding: 16,
  },
  chartContainer: {
    alignItems: 'center',
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 12,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 4,
  },
  legendText: {
    fontSize: 12,
    color: '#666',
  },
  statsCard: {
    borderRadius: 8,
    marginBottom: 16,
    padding: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  positiveChange: {
    color: '#27ae60',
  },
  negativeChange: {
    color: '#e74c3c',
  },
  recommendationContainer: {
    backgroundColor: '#f9f9f9',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  recommendationTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
    color: '#333',
  },
  recommendationText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});

export default DemandForecastChart;