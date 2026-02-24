import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { Card, Title, Paragraph, Text, Button, DataTable, Chip, ProgressBar } from 'react-native-paper';
import { LineChart, BarChart } from 'react-native-chart-kit';
import { useCashFlow } from '../../hooks/useCashFlow';
import { useTheme } from '../../contexts/ThemeContext';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const CashFlowForecastView = ({ forecast = [], transactions = [] }) => {
  const { theme } = useTheme();
  const { formatCurrency, generateCashFlowForecast } = useCashFlow();
  const [forecastMonths, setForecastMonths] = useState(3);
  const [forecastData, setForecastData] = useState(forecast);
  const [forecastLoading, setForecastLoading] = useState(false);
  
  const screenWidth = Dimensions.get('window').width - 40;
  
  // Carregar previsão ao inicializar ou quando mudar o número de meses
  useEffect(() => {
    updateForecast();
  }, [forecastMonths]);
  
  // Atualizar previsão
  const updateForecast = async () => {
    setForecastLoading(true);
    const newForecast = await generateCashFlowForecast(forecastMonths);
    setForecastData(newForecast);
    setForecastLoading(false);
  };
  
  // Preparar dados para o gráfico de linha (Previsão de Fluxo de Caixa)
  const prepareLineChartData = () => {
    const labels = forecastData.map(item => item.month.substring(0, 3));
    const incomeData = forecastData.map(item => item.income);
    const expenseData = forecastData.map(item => item.expense);
    const balanceData = forecastData.map(item => item.balance);
    
    return {
      labels,
      datasets: [
        {
          data: incomeData,
          color: (opacity = 1) => `rgba(76, 175, 80, ${opacity})`,
          strokeWidth: 2
        },
        {
          data: expenseData,
          color: (opacity = 1) => `rgba(255, 82, 82, ${opacity})`,
          strokeWidth: 2
        },
        {
          data: balanceData,
          color: (opacity = 1) => `rgba(33, 150, 243, ${opacity})`,
          strokeWidth: 2
        }
      ],
      legend: ['Receitas', 'Despesas', 'Saldo']
    };
  };
  
  // Preparar dados para o gráfico de barras (Comparativo Mensal)
  const prepareBarChartData = () => {
    const labels = forecastData.map(item => item.month.substring(0, 3));
    const data = forecastData.map(item => item.balance);
    
    return {
      labels,
      datasets: [
        {
          data: data.map(value => Math.max(value, 0)), // Valores positivos
          color: (opacity = 1) => `rgba(76, 175, 80, ${opacity})`
        },
        {
          data: data.map(value => Math.min(value, 0) * -1), // Valores negativos (convertidos para positivo para exibição)
          color: (opacity = 1) => `rgba(255, 82, 82, ${opacity})`
        }
      ]
    };
  };
  
  // Calcular tendência (crescimento ou declínio)
  const calculateTrend = () => {
    if (forecastData.length < 2) return { trend: 'stable', percentage: 0 };
    
    const firstMonth = forecastData[0].balance;
    const lastMonth = forecastData[forecastData.length - 1].balance;
    
    const difference = lastMonth - firstMonth;
    let percentage = 0;
    
    if (firstMonth !== 0) {
      percentage = (difference / Math.abs(firstMonth)) * 100;
    }
    
    let trend = 'stable';
    if (percentage > 5) trend = 'up';
    else if (percentage < -5) trend = 'down';
    
    return { trend, percentage: Math.abs(percentage) };
  };
  
  // Encontrar o mês com maior saldo positivo
  const findBestMonth = () => {
    if (forecastData.length === 0) return null;
    
    return forecastData.reduce((best, current) => 
      current.balance > best.balance ? current : best
    , forecastData[0]);
  };
  
  // Encontrar o mês com maior saldo negativo
  const findWorstMonth = () => {
    if (forecastData.length === 0) return null;
    
    return forecastData.reduce((worst, current) => 
      current.balance < worst.balance ? current : worst
    , forecastData[0]);
  };
  
  // Renderizar ícone de tendência
  const renderTrendIcon = (trend) => {
    switch (trend) {
      case 'up':
        return <MaterialCommunityIcons name="trending-up" size={24} color="#4CAF50" />;
      case 'down':
        return <MaterialCommunityIcons name="trending-down" size={24} color="#F44336" />;
      default:
        return <MaterialCommunityIcons name="trending-neutral" size={24} color="#9E9E9E" />;
    }
  };
  
  // Calcular tendência
  const trend = calculateTrend();
  const bestMonth = findBestMonth();
  const worstMonth = findWorstMonth();

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.summaryCard}>
        <Card.Content>
          <Title style={styles.title}>Previsão de Fluxo de Caixa</Title>
          <Paragraph style={styles.description}>
            Previsão financeira baseada nas transações passadas e recorrentes para os próximos meses.
          </Paragraph>
          
          <View style={styles.monthSelector}>
            <Text style={styles.selectorLabel}>Meses de previsão:</Text>
            <View style={styles.chipContainer}>
              {[3, 6, 12].map(months => (
                <Chip
                  key={months}
                  selected={forecastMonths === months}
                  onPress={() => setForecastMonths(months)}
                  style={[
                    styles.chip,
                    forecastMonths === months && { backgroundColor: theme.colors.primary + '20' }
                  ]}
                >
                  {months} meses
                </Chip>
              ))}
            </View>
          </View>
          
          {forecastLoading ? (
            <View style={styles.loadingContainer}>
              <ProgressBar indeterminate color={theme.colors.primary} />
              <Text style={styles.loadingText}>Gerando previsão...</Text>
            </View>
          ) : (
            <View style={styles.trendContainer}>
              <View style={styles.trendItem}>
                {renderTrendIcon(trend.trend)}
                <Text style={styles.trendValue}>
                  {trend.trend === 'up' 
                    ? `+${trend.percentage.toFixed(1)}%` 
                    : trend.trend === 'down' 
                      ? `-${trend.percentage.toFixed(1)}%` 
                      : 'Estável'}
                </Text>
                <Text style={styles.trendLabel}>Tendência</Text>
              </View>
              
              <View style={styles.trendItem}>
                <MaterialCommunityIcons name="calendar-check" size={24} color={theme.colors.primary} />
                <Text style={styles.trendValue}>
                  {bestMonth ? bestMonth.month : 'N/A'}
                </Text>
                <Text style={styles.trendLabel}>Melhor mês</Text>
              </View>
              
              <View style={styles.trendItem}>
                <MaterialCommunityIcons name="calendar-alert" size={24} color={theme.colors.error} />
                <Text style={styles.trendValue}>
                  {worstMonth ? worstMonth.month : 'N/A'}
                </Text>
                <Text style={styles.trendLabel}>Pior mês</Text>
              </View>
            </View>
          )}
        </Card.Content>
      </Card>
      
      {!forecastLoading && forecastData.length > 0 && (
        <>
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.sectionTitle}>Gráfico de Previsão</Title>
              <View style={styles.chartContainer}>
                <LineChart
                  data={prepareLineChartData()}
                  width={screenWidth}
                  height={220}
                  chartConfig={{
                    backgroundColor: '#ffffff',
                    backgroundGradientFrom: '#ffffff',
                    backgroundGradientTo: '#ffffff',
                    decimalPlaces: 0,
                    color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                    style: {
                      borderRadius: 16
                    },
                    propsForDots: {
                      r: '5',
                      strokeWidth: '2',
                    }
                  }}
                  bezier
                  style={styles.chart}
                />
              </View>
            </Card.Content>
          </Card>
          
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.sectionTitle}>Balanço Mensal Estimado</Title>
              <View style={styles.chartContainer}>
                <BarChart
                  data={prepareBarChartData()}
                  width={screenWidth}
                  height={220}
                  chartConfig={{
                    backgroundColor: '#ffffff',
                    backgroundGradientFrom: '#ffffff',
                    backgroundGradientTo: '#ffffff',
                    decimalPlaces: 0,
                    color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                    style: {
                      borderRadius: 16
                    },
                  }}
                  fromZero
                  showValuesOnTopOfBars
                  style={styles.chart}
                />
              </View>
            </Card.Content>
          </Card>
          
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.sectionTitle}>Detalhamento por Mês</Title>
              <DataTable>
                <DataTable.Header>
                  <DataTable.Title>Mês</DataTable.Title>
                  <DataTable.Title numeric>Receitas</DataTable.Title>
                  <DataTable.Title numeric>Despesas</DataTable.Title>
                  <DataTable.Title numeric>Saldo</DataTable.Title>
                </DataTable.Header>
                
                {forecastData.map((item, index) => (
                  <DataTable.Row key={index}>
                    <DataTable.Cell>{`${item.month}/${item.year}`}</DataTable.Cell>
                    <DataTable.Cell numeric style={styles.incomeCell}>{formatCurrency(item.income)}</DataTable.Cell>
                    <DataTable.Cell numeric style={styles.expenseCell}>{formatCurrency(item.expense)}</DataTable.Cell>
                    <DataTable.Cell 
                      numeric 
                      style={item.balance >= 0 ? styles.positiveBalanceCell : styles.negativeBalanceCell}
                    >
                      {formatCurrency(item.balance)}
                    </DataTable.Cell>
                  </DataTable.Row>
                ))}
              </DataTable>
            </Card.Content>
          </Card>
          
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.sectionTitle}>Recomendações</Title>
              
              {trend.trend === 'up' ? (
                <View style={styles.recommendationItem}>
                  <MaterialCommunityIcons name="thumb-up" size={24} color="#4CAF50" style={styles.recommendationIcon} />
                  <View style={styles.recommendationContent}>
                    <Text style={styles.recommendationTitle}>Tendência Positiva</Text>
                    <Text style={styles.recommendationText}>
                      Continue com a estratégia atual. O fluxo de caixa apresenta uma tendência de crescimento.
                    </Text>
                  </View>
                </View>
              ) : trend.trend === 'down' ? (
                <View style={styles.recommendationItem}>
                  <MaterialCommunityIcons name="alert" size={24} color="#F44336" style={styles.recommendationIcon} />
                  <View style={styles.recommendationContent}>
                    <Text style={styles.recommendationTitle}>Alerta de Declínio</Text>
                    <Text style={styles.recommendationText}>
                      Revise suas despesas e busque aumentar receitas. O fluxo de caixa está em tendência de queda.
                    </Text>
                  </View>
                </View>
              ) : (
                <View style={styles.recommendationItem}>
                  <MaterialCommunityIcons name="information" size={24} color="#2196F3" style={styles.recommendationIcon} />
                  <View style={styles.recommendationContent}>
                    <Text style={styles.recommendationTitle}>Estabilidade</Text>
                    <Text style={styles.recommendationText}>
                      Seu fluxo de caixa está estável. Considere estratégias para crescimento gradual.
                    </Text>
                  </View>
                </View>
              )}
              
              {bestMonth && bestMonth.balance > 0 && (
                <View style={styles.recommendationItem}>
                  <MaterialCommunityIcons name="calendar-check" size={24} color="#4CAF50" style={styles.recommendationIcon} />
                  <View style={styles.recommendationContent}>
                    <Text style={styles.recommendationTitle}>Oportunidade Identificada</Text>
                    <Text style={styles.recommendationText}>
                      {`${bestMonth.month} apresenta o melhor saldo projetado. Considere aumentar investimentos neste período.`}
                    </Text>
                  </View>
                </View>
              )}
              
              {worstMonth && worstMonth.balance < 0 && (
                <View style={styles.recommendationItem}>
                  <MaterialCommunityIcons name="calendar-alert" size={24} color="#F44336" style={styles.recommendationIcon} />
                  <View style={styles.recommendationContent}>
                    <Text style={styles.recommendationTitle}>Risco Identificado</Text>
                    <Text style={styles.recommendationText}>
                      {`${worstMonth.month} apresenta o saldo mais negativo. Planeje reservas financeiras para este período.`}
                    </Text>
                  </View>
                </View>
              )}
            </Card.Content>
          </Card>
        </>
      )}
      
      <Button
        mode="contained"
        icon="refresh"
        onPress={updateForecast}
        loading={forecastLoading}
        style={styles.refreshButton}
      >
        Atualizar Previsão
      </Button>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  summaryCard: {
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    marginBottom: 8,
  },
  description: {
    marginBottom: 16,
  },
  monthSelector: {
    marginBottom: 16,
  },
  selectorLabel: {
    marginBottom: 8,
  },
  chipContainer: {
    flexDirection: 'row',
  },
  chip: {
    marginRight: 8,
  },
  trendContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  trendItem: {
    alignItems: 'center',
    flex: 1,
  },
  trendValue: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 4,
  },
  trendLabel: {
    fontSize: 12,
    opacity: 0.7,
    marginTop: 4,
  },
  card: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    marginBottom: 16,
  },
  chartContainer: {
    alignItems: 'center',
    marginVertical: 8,
  },
  chart: {
    borderRadius: 8,
  },
  incomeCell: {
    color: '#4CAF50',
  },
  expenseCell: {
    color: '#F44336',
  },
  positiveBalanceCell: {
    color: '#4CAF50',
  },
  negativeBalanceCell: {
    color: '#F44336',
  },
  loadingContainer: {
    marginVertical: 16,
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 8,
  },
  refreshButton: {
    marginBottom: 24,
  },
  recommendationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  recommendationIcon: {
    marginRight: 16,
    marginTop: 2,
  },
  recommendationContent: {
    flex: 1,
  },
  recommendationTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  recommendationText: {
    fontSize: 14,
  },
});

export default CashFlowForecastView; 