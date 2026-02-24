/**
 * Componente para visualização de tendências de vendas
 * 
 * Este componente exibe gráficos e análises de tendências de vendas
 * ao longo do tempo, identificando padrões e sazonalidade.
 */

import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Card, Icon } from 'react-native-elements';
import { Dimensions } from 'react-native';
import ResponsiveChartView from './ResponsiveChartView';
import AnalyticsExportIntegration from './AnalyticsExportIntegration';

const screenWidth = Dimensions.get('window').width;

const SalesTrendAnalysis = ({ data, productName, period = 90 }) => {
  const [viewMode, setViewMode] = useState('quantity'); // 'quantity' ou 'revenue'
  
  // Referência para o componente de gráfico para captura de imagem
  const chartRef = useRef(null);
  
  // Verificar se há dados disponíveis
  if (!data || data.length === 0) {
    return (
      <View style={styles.messageContainer}>
        <Text style={styles.messageText}>Não há dados suficientes para análise de tendências</Text>
      </View>
    );
  }
  
  // Preparar dados para o gráfico
  const chartData = {
    labels: data.map(item => {
      // Formatar rótulo com base no intervalo (semana, mês, etc.)
      if (item.interval.includes('W')) {
        return `S${item.interval.split('W')[1]}`;
      } else if (item.interval.includes('-')) {
        const parts = item.interval.split('-');
        return `${parts[1]}/${parts[0].substring(2)}`;
      }
      return item.interval;
    }),
    datasets: [
      {
        data: viewMode === 'quantity' 
          ? data.map(item => item.quantity)
          : data.map(item => item.revenue / 100), // Dividir por 100 para melhor visualização
        color: (opacity = 1) => `rgba(0, 102, 204, ${opacity})`,
        strokeWidth: 2
      }
    ]
  };
  
  // Calcular estatísticas de tendência
  const calculateTrendStats = () => {
    if (data.length < 2) return null;
    
    // Calcular taxa de crescimento média
    const growthRates = data
      .filter((_, index) => index > 0)
      .map(item => item.growthRate || 0);
    
    const avgGrowthRate = growthRates.reduce((sum, rate) => sum + rate, 0) / growthRates.length;
    
    // Identificar períodos de alta e baixa
    const highPeriods = data.filter(item => 
      (viewMode === 'quantity' ? item.quantity : item.revenue) > 
      (viewMode === 'quantity' ? 
        data.reduce((sum, d) => sum + d.quantity, 0) / data.length * 1.2 :
        data.reduce((sum, d) => sum + d.revenue, 0) / data.length * 1.2)
    );
    
    const lowPeriods = data.filter(item => 
      (viewMode === 'quantity' ? item.quantity : item.revenue) < 
      (viewMode === 'quantity' ? 
        data.reduce((sum, d) => sum + d.quantity, 0) / data.length * 0.8 :
        data.reduce((sum, d) => sum + d.revenue, 0) / data.length * 0.8)
    );
    
    // Detectar tendência geral
    const firstHalf = data.slice(0, Math.floor(data.length / 2));
    const secondHalf = data.slice(Math.floor(data.length / 2));
    
    const firstHalfAvg = viewMode === 'quantity'
      ? firstHalf.reduce((sum, item) => sum + item.quantity, 0) / firstHalf.length
      : firstHalf.reduce((sum, item) => sum + item.revenue, 0) / firstHalf.length;
    
    const secondHalfAvg = viewMode === 'quantity'
      ? secondHalf.reduce((sum, item) => sum + item.quantity, 0) / secondHalf.length
      : secondHalf.reduce((sum, item) => sum + item.revenue, 0) / secondHalf.length;
    
    const trendDirection = secondHalfAvg > firstHalfAvg * 1.05 
      ? 'crescente' 
      : secondHalfAvg < firstHalfAvg * 0.95 
        ? 'decrescente' 
        : 'estável';
    
    return {
      avgGrowthRate,
      highPeriods,
      lowPeriods,
      trendDirection
    };
  };
  
  const trendStats = calculateTrendStats();
  
  // Detectar sazonalidade (padrão semanal/mensal)
  const detectSeasonality = () => {
    if (data.length < 8) return null; // Precisa de pelo menos 8 pontos para detectar sazonalidade
    
    // Implementação simplificada para detectar padrões semanais
    // Em um sistema real, usaríamos algoritmos mais sofisticados
    
    const weekdayAverages = [0, 0, 0, 0, 0, 0, 0];
    const weekdayCounts = [0, 0, 0, 0, 0, 0, 0];
    
    data.forEach(item => {
      const dayOfWeek = item.date.getDay();
      weekdayAverages[dayOfWeek] += viewMode === 'quantity' ? item.quantity : item.revenue;
      weekdayCounts[dayOfWeek]++;
    });
    
    // Calcular média por dia da semana
    const weekdayData = weekdayAverages.map((total, index) => 
      weekdayCounts[index] > 0 ? total / weekdayCounts[index] : 0
    );
    
    // Calcular média geral
    const overallAvg = weekdayData.reduce((sum, avg) => sum + avg, 0) / 7;
    
    // Calcular variação em relação à média
    const weekdayVariation = weekdayData.map(avg => 
      overallAvg > 0 ? (avg / overallAvg - 1) * 100 : 0
    );
    
    // Identificar dias com maior e menor movimento
    const maxDay = weekdayVariation.indexOf(Math.max(...weekdayVariation));
    const minDay = weekdayVariation.indexOf(Math.min(...weekdayVariation));
    
    const weekdays = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    
    return {
      weekdayVariation,
      maxDay,
      minDay,
      weekdays
    };
  };
  
  const seasonality = detectSeasonality();
  
  return (
    <View style={styles.container}>
      <Card containerStyle={styles.chartCard}>
        <Card.Title>Tendência de Vendas: {productName}</Card.Title>
        <Card.Divider />
        
        <View style={styles.viewToggle}>
          <TouchableOpacity 
            style={[styles.toggleButton, viewMode === 'quantity' && styles.activeToggle]}
            onPress={() => setViewMode('quantity')}
          >
            <Text style={[styles.toggleText, viewMode === 'quantity' && styles.activeToggleText]}>Quantidade</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.toggleButton, viewMode === 'revenue' && styles.activeToggle]}
            onPress={() => setViewMode('revenue')}
          >
            <Text style={[styles.toggleText, viewMode === 'revenue' && styles.activeToggleText]}>Receita</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.chartContainer} ref={chartRef}>
          <ResponsiveChartView
            data={chartData}
            type="line"
            height={220}
            showLegend={false}
            showGrid={true}
            showDataLabels={false}
            style={styles.chart}
          />
        </View>
      </Card>
      
      {trendStats && (
        <Card containerStyle={styles.statsCard}>
          <Card.Title>Análise de Tendência</Card.Title>
          <Card.Divider />
          
          <View style={styles.trendSummary}>
            <View style={styles.trendIconContainer}>
              <Icon 
                name={trendStats.trendDirection === 'crescente' ? 'trending-up' : 
                      trendStats.trendDirection === 'decrescente' ? 'trending-down' : 'trending-flat'} 
                type="material" 
                size={36} 
                color={trendStats.trendDirection === 'crescente' ? '#27ae60' : 
                       trendStats.trendDirection === 'decrescente' ? '#e74c3c' : '#f39c12'} 
              />
            </View>
            <View style={styles.trendTextContainer}>
              <Text style={styles.trendTitle}>
                Tendência {trendStats.trendDirection}
              </Text>
              <Text style={styles.trendDescription}>
                {trendStats.trendDirection === 'crescente' 
                  ? `Crescimento médio de ${(trendStats.avgGrowthRate * 100).toFixed(1)}% por período` 
                  : trendStats.trendDirection === 'decrescente'
                    ? `Redução média de ${Math.abs(trendStats.avgGrowthRate * 100).toFixed(1)}% por período`
                    : 'Vendas estáveis sem variação significativa'}
              </Text>
            </View>
          </View>
          
          <View style={styles.insightContainer}>
            <Text style={styles.insightTitle}>Insights:</Text>
            <View style={styles.insightItem}>
              <Icon name="arrow-upward" type="material" size={16} color="#27ae60" style={styles.insightIcon} />
              <Text style={styles.insightText}>
                {viewMode === 'quantity' 
                  ? `Picos de venda ocorrem tipicamente em ${trendStats.highPeriods.length > 0 
                      ? trendStats.highPeriods.map(p => p.interval).join(', ') 
                      : 'nenhum período específico'}`
                  : `Maior receita registrada em ${trendStats.highPeriods.length > 0 
                      ? trendStats.highPeriods.map(p => p.interval).join(', ') 
                      : 'nenhum período específico'}`}
              </Text>
            </View>
            <View style={styles.insightItem}>
              <Icon name="arrow-downward" type="material" size={16} color="#e74c3c" style={styles.insightIcon} />
              <Text style={styles.insightText}>
                {viewMode === 'quantity' 
                  ? `Baixas vendas ocorrem em ${trendStats.lowPeriods.length > 0 
                      ? trendStats.lowPeriods.map(p => p.interval).join(', ') 
                      : 'nenhum período específico'}`
                  : `Menor receita registrada em ${trendStats.lowPeriods.length > 0 
                      ? trendStats.lowPeriods.map(p => p.interval).join(', ') 
                      : 'nenhum período específico'}`}
              </Text>
            </View>
          </View>
        </Card>
      )}
      
      {seasonality && (
        <Card containerStyle={styles.statsCard}>
          <Card.Title>Análise de Sazonalidade</Card.Title>
          <Card.Divider />
          
          <View style={styles.seasonalityContainer}>
            <BarChart
              data={{
                labels: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
                datasets: [{
                  data: seasonality.weekdayVariation.map(v => v + 100) // Ajustar para valores positivos
                }]
              }}
              width={screenWidth - 64}
              height={180}
              chartConfig={{
                backgroundColor: '#fff',
                backgroundGradientFrom: '#fff',
                backgroundGradientTo: '#fff',
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(46, 204, 113, ${opacity})`,
                labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                style: {
                  borderRadius: 16,
                },
                barPercentage: 0.7,
              }}
              style={styles.chart}
              yAxisLabel=""
              yAxisSuffix="%"
              fromZero
              showValuesOnTopOfBars
            />
            
            <View style={styles.seasonalityInsight}>
              <Text style={styles.seasonalityText}>
                <Text style={styles.seasonalityHighlight}>{seasonality.weekdays[seasonality.maxDay]}</Text> é o dia com maior movimento 
                ({seasonality.weekdayVariation[seasonality.maxDay].toFixed(0)}% acima da média).
              </Text>
              <Text style={styles.seasonalityText}>
                <Text style={styles.seasonalityHighlight}>{seasonality.weekdays[seasonality.minDay]}</Text> é o dia com menor movimento 
                ({Math.abs(seasonality.weekdayVariation[seasonality.minDay]).toFixed(0)}% abaixo da média).
              </Text>
            </View>
          </View>
        </Card>
      )}
    </View>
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
  viewToggle: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 16,
  },
  toggleButton: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
    marginHorizontal: 4,
  },
  activeToggle: {
    backgroundColor: '#0066cc',
  },
  toggleText: {
    fontSize: 14,
    color: '#666',
  },
  activeToggleText: {
    color: '#fff',
    fontWeight: '500',
  },
  chartContainer: {
    alignItems: 'center',
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  statsCard: {
    borderRadius: 8,
    marginBottom: 16,
    padding: 16,
  },
  trendSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  trendIconContainer: {
    marginRight: 16,
  },
  trendTextContainer: {
    flex: 1,
  },
  trendTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
    color: '#333',
  },
  trendDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  insightContainer: {
    backgroundColor: '#f9f9f9',
    padding: 12,
    borderRadius: 8,
  },
  insightTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  insightItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  insightIcon: {
    marginRight: 8,
  },
  insightText: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  seasonalityContainer: {
    alignItems: 'center',
  },
  seasonalityInsight: {
    backgroundColor: '#f9f9f9',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
    width: '100%',
  },
  seasonalityText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  seasonalityHighlight: {
    fontWeight: 'bold',
    color: '#333',
  },
});

export default SalesTrendAnalysis;