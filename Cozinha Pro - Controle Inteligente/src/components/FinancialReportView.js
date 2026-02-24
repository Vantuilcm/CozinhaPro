import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { Card, Title, Paragraph, Button, Text, DataTable, Divider, ActivityIndicator, Chip } from 'react-native-paper';
import { LineChart, PieChart } from 'react-native-chart-kit';
import { useCashFlow } from '../hooks/useCashFlow';
import { useTheme } from '../contexts/ThemeContext';

const FinancialReportView = ({ 
  reportData, 
  onClose, 
  onExport,
  loading = false
}) => {
  const { formatCurrency } = useCashFlow();
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState('summary');
  
  const screenWidth = Dimensions.get('window').width - 40;
  
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Paragraph style={styles.loadingText}>Gerando relatório...</Paragraph>
      </View>
    );
  }
  
  if (!reportData) {
    return (
      <View style={styles.errorContainer}>
        <Paragraph style={styles.errorText}>Não foi possível gerar o relatório.</Paragraph>
        <Button mode="contained" onPress={onClose}>Fechar</Button>
      </View>
    );
  }
  
  const { summary, expensesByCategory, incomesByCategory, dailyCashFlow, transactions, period, startDate, endDate } = reportData;
  
  // Formatação de periodo para exibição
  const getPeriodLabel = () => {
    switch (period) {
      case 'day': return 'Hoje';
      case 'week': return 'Esta Semana';
      case 'month': return 'Este Mês';
      case 'year': return 'Este Ano';
      default: return `${new Date(startDate).toLocaleDateString()} até ${new Date(endDate).toLocaleDateString()}`;
    }
  };
  
  // Preparar dados para o gráfico de linha (Fluxo de Caixa Diário)
  const prepareLineChartData = () => {
    // Limitar a 7 pontos para melhor visualização
    const maxPoints = 7;
    const step = Math.max(1, Math.floor(dailyCashFlow.length / maxPoints));
    
    const labels = [];
    const incomeData = [];
    const expenseData = [];
    const balanceData = [];
    
    for (let i = 0; i < dailyCashFlow.length; i += step) {
      const dataPoint = dailyCashFlow[i];
      const date = new Date(dataPoint.date);
      
      // Formatar como DD/MM
      labels.push(`${date.getDate()}/${date.getMonth() + 1}`);
      incomeData.push(dataPoint.income);
      expenseData.push(dataPoint.expense);
      balanceData.push(dataPoint.balance);
    }
    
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
  
  // Preparar dados para o gráfico de pizza (Despesas por Categoria)
  const preparePieChartData = () => {
    // Filtrar apenas categorias com valores
    const categoriesWithValues = expensesByCategory.filter(category => category.amount > 0);
    
    // Limitar a 5 maiores categorias para melhor visualização
    const topCategories = categoriesWithValues
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
    
    // Calcular "Outros" se necessário
    let otherAmount = 0;
    if (categoriesWithValues.length > 5) {
      otherAmount = categoriesWithValues
        .slice(5)
        .reduce((sum, category) => sum + category.amount, 0);
    }
    
    const chartData = topCategories.map(category => ({
      name: category.name,
      value: category.amount,
      color: category.color,
      legendFontColor: '#7F7F7F',
      legendFontSize: 12
    }));
    
    // Adicionar "Outros" se houver
    if (otherAmount > 0) {
      chartData.push({
        name: 'Outros',
        value: otherAmount,
        color: '#CCCCCC',
        legendFontColor: '#7F7F7F',
        legendFontSize: 12
      });
    }
    
    return chartData;
  };

  return (
    <View style={styles.container}>
      <ScrollView>
        <Card style={styles.headerCard}>
          <Card.Content>
            <Title style={styles.reportTitle}>Relatório Financeiro</Title>
            <Paragraph style={styles.periodText}>{getPeriodLabel()}</Paragraph>
            
            <View style={styles.summaryRow}>
              <View style={[styles.summaryItem, styles.incomeItem]}>
                <Text style={styles.summaryLabel}>Receitas</Text>
                <Text style={[styles.summaryValue, styles.incomeValue]}>
                  {formatCurrency(summary.income)}
                </Text>
              </View>
              
              <View style={[styles.summaryItem, styles.expenseItem]}>
                <Text style={styles.summaryLabel}>Despesas</Text>
                <Text style={[styles.summaryValue, styles.expenseValue]}>
                  {formatCurrency(summary.expense)}
                </Text>
              </View>
              
              <View style={[styles.summaryItem, styles.balanceItem]}>
                <Text style={styles.summaryLabel}>Saldo</Text>
                <Text style={[styles.summaryValue, summary.balance >= 0 ? styles.positiveBalance : styles.negativeBalance]}>
                  {formatCurrency(summary.balance)}
                </Text>
              </View>
            </View>
          </Card.Content>
        </Card>
        
        <View style={styles.tabContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Chip 
              selected={activeTab === 'summary'} 
              onPress={() => setActiveTab('summary')}
              style={styles.tab}
            >
              Resumo
            </Chip>
            <Chip 
              selected={activeTab === 'expenses'} 
              onPress={() => setActiveTab('expenses')}
              style={styles.tab}
            >
              Despesas
            </Chip>
            <Chip 
              selected={activeTab === 'income'} 
              onPress={() => setActiveTab('income')}
              style={styles.tab}
            >
              Receitas
            </Chip>
            <Chip 
              selected={activeTab === 'cashflow'} 
              onPress={() => setActiveTab('cashflow')}
              style={styles.tab}
            >
              Fluxo Diário
            </Chip>
            <Chip 
              selected={activeTab === 'transactions'} 
              onPress={() => setActiveTab('transactions')}
              style={styles.tab}
            >
              Transações
            </Chip>
          </ScrollView>
        </View>
        
        {activeTab === 'summary' && (
          <>
            <Card style={styles.card}>
              <Card.Content>
                <Title style={styles.sectionTitle}>Resumo do Período</Title>
                <View style={styles.metricsContainer}>
                  <View style={styles.metric}>
                    <Text style={styles.metricLabel}>Transações</Text>
                    <Text style={styles.metricValue}>{summary.totalTransactions}</Text>
                  </View>
                  <View style={styles.metric}>
                    <Text style={styles.metricLabel}>Margem</Text>
                    <Text style={styles.metricValue}>
                      {summary.income > 0 
                        ? `${((summary.balance / summary.income) * 100).toFixed(1)}%` 
                        : '0%'}
                    </Text>
                  </View>
                  <View style={styles.metric}>
                    <Text style={styles.metricLabel}>Despesa/Receita</Text>
                    <Text style={styles.metricValue}>
                      {summary.income > 0 
                        ? `${((summary.expense / summary.income) * 100).toFixed(1)}%` 
                        : '0%'}
                    </Text>
                  </View>
                </View>
              </Card.Content>
            </Card>
            
            <Card style={styles.card}>
              <Card.Content>
                <Title style={styles.sectionTitle}>Principais Despesas</Title>
                {expensesByCategory.length > 0 ? (
                  <View style={styles.chartContainer}>
                    <PieChart
                      data={preparePieChartData()}
                      width={screenWidth}
                      height={220}
                      chartConfig={{
                        color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                      }}
                      accessor="value"
                      backgroundColor="transparent"
                      paddingLeft="15"
                    />
                  </View>
                ) : (
                  <Paragraph style={styles.emptyText}>Nenhuma despesa registrada no período.</Paragraph>
                )}
              </Card.Content>
            </Card>
            
            <Card style={styles.card}>
              <Card.Content>
                <Title style={styles.sectionTitle}>Fluxo de Caixa</Title>
                {dailyCashFlow.length > 0 ? (
                  <View style={styles.chartContainer}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <LineChart
                        data={prepareLineChartData()}
                        width={Math.max(screenWidth, dailyCashFlow.length * 50)}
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
                    </ScrollView>
                  </View>
                ) : (
                  <Paragraph style={styles.emptyText}>Nenhuma transação registrada no período.</Paragraph>
                )}
              </Card.Content>
            </Card>
          </>
        )}
        
        {activeTab === 'expenses' && (
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.sectionTitle}>Detalhamento de Despesas</Title>
              {expensesByCategory.length > 0 ? (
                <DataTable>
                  <DataTable.Header>
                    <DataTable.Title>Categoria</DataTable.Title>
                    <DataTable.Title numeric>Valor</DataTable.Title>
                    <DataTable.Title numeric>%</DataTable.Title>
                  </DataTable.Header>
                  
                  {expensesByCategory.map((category) => (
                    <DataTable.Row key={category.id}>
                      <DataTable.Cell>
                        <View style={styles.categoryRow}>
                          <View style={[styles.categoryDot, { backgroundColor: category.color }]} />
                          <Text>{category.name}</Text>
                        </View>
                      </DataTable.Cell>
                      <DataTable.Cell numeric>{formatCurrency(category.amount)}</DataTable.Cell>
                      <DataTable.Cell numeric>{`${category.percentage.toFixed(1)}%`}</DataTable.Cell>
                    </DataTable.Row>
                  ))}
                  
                  <DataTable.Row style={styles.totalRow}>
                    <DataTable.Cell>Total</DataTable.Cell>
                    <DataTable.Cell numeric>{formatCurrency(summary.expense)}</DataTable.Cell>
                    <DataTable.Cell numeric>100%</DataTable.Cell>
                  </DataTable.Row>
                </DataTable>
              ) : (
                <Paragraph style={styles.emptyText}>Nenhuma despesa registrada no período.</Paragraph>
              )}
            </Card.Content>
          </Card>
        )}
        
        {activeTab === 'income' && (
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.sectionTitle}>Detalhamento de Receitas</Title>
              {incomesByCategory.length > 0 ? (
                <DataTable>
                  <DataTable.Header>
                    <DataTable.Title>Categoria</DataTable.Title>
                    <DataTable.Title numeric>Valor</DataTable.Title>
                    <DataTable.Title numeric>%</DataTable.Title>
                  </DataTable.Header>
                  
                  {incomesByCategory.map((category) => (
                    <DataTable.Row key={category.id}>
                      <DataTable.Cell>
                        <View style={styles.categoryRow}>
                          <View style={[styles.categoryDot, { backgroundColor: category.color }]} />
                          <Text>{category.name}</Text>
                        </View>
                      </DataTable.Cell>
                      <DataTable.Cell numeric>{formatCurrency(category.amount)}</DataTable.Cell>
                      <DataTable.Cell numeric>{`${category.percentage.toFixed(1)}%`}</DataTable.Cell>
                    </DataTable.Row>
                  ))}
                  
                  <DataTable.Row style={styles.totalRow}>
                    <DataTable.Cell>Total</DataTable.Cell>
                    <DataTable.Cell numeric>{formatCurrency(summary.income)}</DataTable.Cell>
                    <DataTable.Cell numeric>100%</DataTable.Cell>
                  </DataTable.Row>
                </DataTable>
              ) : (
                <Paragraph style={styles.emptyText}>Nenhuma receita registrada no período.</Paragraph>
              )}
            </Card.Content>
          </Card>
        )}
        
        {activeTab === 'cashflow' && (
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.sectionTitle}>Fluxo de Caixa Diário</Title>
              {dailyCashFlow.length > 0 ? (
                <DataTable>
                  <DataTable.Header>
                    <DataTable.Title>Data</DataTable.Title>
                    <DataTable.Title numeric>Receitas</DataTable.Title>
                    <DataTable.Title numeric>Despesas</DataTable.Title>
                    <DataTable.Title numeric>Saldo</DataTable.Title>
                  </DataTable.Header>
                  
                  {dailyCashFlow.map((day, index) => (
                    <DataTable.Row key={index}>
                      <DataTable.Cell>{new Date(day.date).toLocaleDateString()}</DataTable.Cell>
                      <DataTable.Cell numeric style={styles.incomeCell}>{formatCurrency(day.income)}</DataTable.Cell>
                      <DataTable.Cell numeric style={styles.expenseCell}>{formatCurrency(day.expense)}</DataTable.Cell>
                      <DataTable.Cell numeric style={day.balance >= 0 ? styles.positiveBalanceCell : styles.negativeBalanceCell}>
                        {formatCurrency(day.balance)}
                      </DataTable.Cell>
                    </DataTable.Row>
                  ))}
                </DataTable>
              ) : (
                <Paragraph style={styles.emptyText}>Nenhuma transação registrada no período.</Paragraph>
              )}
            </Card.Content>
          </Card>
        )}
        
        {activeTab === 'transactions' && (
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.sectionTitle}>Transações</Title>
              {transactions.length > 0 ? (
                <DataTable>
                  <DataTable.Header>
                    <DataTable.Title>Data</DataTable.Title>
                    <DataTable.Title>Descrição</DataTable.Title>
                    <DataTable.Title numeric>Valor</DataTable.Title>
                  </DataTable.Header>
                  
                  {transactions.map((transaction) => (
                    <DataTable.Row key={transaction.id}>
                      <DataTable.Cell>{new Date(transaction.date).toLocaleDateString()}</DataTable.Cell>
                      <DataTable.Cell>{transaction.description}</DataTable.Cell>
                      <DataTable.Cell 
                        numeric 
                        style={transaction.type === 'income' ? styles.incomeCell : styles.expenseCell}
                      >
                        {transaction.type === 'income' ? '+' : '-'} 
                        {formatCurrency(transaction.amount)}
                      </DataTable.Cell>
                    </DataTable.Row>
                  ))}
                </DataTable>
              ) : (
                <Paragraph style={styles.emptyText}>Nenhuma transação registrada no período.</Paragraph>
              )}
            </Card.Content>
          </Card>
        )}
        
        <View style={styles.actionContainer}>
          {onExport && (
            <Button 
              mode="outlined" 
              icon="file-export" 
              onPress={onExport}
              style={styles.actionButton}
            >
              Exportar
            </Button>
          )}
          
          <Button 
            mode="contained" 
            onPress={onClose}
            style={styles.actionButton}
          >
            Fechar
          </Button>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerCard: {
    marginBottom: 16,
  },
  reportTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  periodText: {
    textAlign: 'center',
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    padding: 8,
  },
  incomeItem: {
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    borderRadius: 8,
  },
  expenseItem: {
    backgroundColor: 'rgba(255, 82, 82, 0.1)',
    borderRadius: 8,
    marginHorizontal: 8,
  },
  balanceItem: {
    backgroundColor: 'rgba(33, 150, 243, 0.1)',
    borderRadius: 8,
  },
  summaryLabel: {
    fontSize: 14,
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  incomeValue: {
    color: '#4CAF50',
  },
  expenseValue: {
    color: '#FF5252',
  },
  positiveBalance: {
    color: '#4CAF50',
  },
  negativeBalance: {
    color: '#FF5252',
  },
  card: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    marginBottom: 16,
  },
  tabContainer: {
    marginBottom: 16,
  },
  tab: {
    marginRight: 8,
  },
  chartContainer: {
    alignItems: 'center',
    marginVertical: 8,
  },
  chart: {
    borderRadius: 8,
  },
  metricsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metric: {
    flex: 1,
    alignItems: 'center',
    padding: 8,
  },
  metricLabel: {
    fontSize: 14,
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  totalRow: {
    backgroundColor: '#f5f5f5',
  },
  incomeCell: {
    color: '#4CAF50',
  },
  expenseCell: {
    color: '#FF5252',
  },
  positiveBalanceCell: {
    color: '#4CAF50',
  },
  negativeBalanceCell: {
    color: '#FF5252',
  },
  actionContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 16,
  },
  actionButton: {
    marginLeft: 8,
  },
  emptyText: {
    textAlign: 'center',
    fontStyle: 'italic',
    marginVertical: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    marginBottom: 16,
    color: '#FF5252',
  },
});

export default FinancialReportView; 