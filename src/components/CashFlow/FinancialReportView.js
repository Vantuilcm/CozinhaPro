import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Dimensions, ActivityIndicator, Share } from 'react-native';
import { Card, Title, Paragraph, Button, Text, Chip, DataTable, Divider, Menu } from 'react-native-paper';
import { LineChart, PieChart } from 'react-native-chart-kit';
import { useCashFlow } from '../../hooks/useCashFlow';
import { useTheme } from '../../contexts/ThemeContext';
import DateTimePicker from '@react-native-community/datetimepicker';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const FinancialReportView = ({ generateReport, categorySummary, transactions }) => {
  const { theme } = useTheme();
  const { formatCurrency } = useCashFlow();
  const [selectedPeriod, setSelectedPeriod] = useState('month');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('summary');
  const screenWidth = Dimensions.get('window').width - 40;
  
  // Estados para datas personalizadas
  const [customStartDate, setCustomStartDate] = useState(new Date());
  const [customEndDate, setCustomEndDate] = useState(new Date());
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [periodMenuVisible, setPeriodMenuVisible] = useState(false);
  const [isCustomPeriod, setIsCustomPeriod] = useState(false);
  
  // Opções de período
  const periodOptions = [
    { id: 'day', label: 'Hoje' },
    { id: 'week', label: 'Esta Semana' },
    { id: 'month', label: 'Este Mês' },
    { id: 'year', label: 'Este Ano' },
    { id: 'custom', label: 'Personalizado' }
  ];
  
  // Abas do relatório
  const reportTabs = [
    { id: 'summary', label: 'Resumo' },
    { id: 'expenses', label: 'Despesas' },
    { id: 'income', label: 'Receitas' },
    { id: 'cashflow', label: 'Fluxo Diário' },
    { id: 'transactions', label: 'Transações' }
  ];
  
  // Gerar relatório ao inicializar ou mudar período
  useEffect(() => {
    generateFinancialReport();
  }, [selectedPeriod, isCustomPeriod, customStartDate, customEndDate]);
  
  // Função para gerar relatório financeiro
  const generateFinancialReport = async () => {
    setLoading(true);
    
    let options = {};
    
    if (isCustomPeriod) {
      options = {
        startDate: customStartDate.toISOString(),
        endDate: customEndDate.toISOString()
      };
    }
    
    const reportData = await generateReport(selectedPeriod, options);
    setReportData(reportData);
    setLoading(false);
  };
  
  // Manipuladores para datas personalizadas
  const handleStartDateChange = (event, selectedDate) => {
    setShowStartPicker(false);
    if (selectedDate) {
      setCustomStartDate(selectedDate);
    }
  };
  
  const handleEndDateChange = (event, selectedDate) => {
    setShowEndPicker(false);
    if (selectedDate) {
      setCustomEndDate(selectedDate);
    }
  };
  
  // Manipulador para mudança de período
  const handlePeriodChange = (period) => {
    setPeriodMenuVisible(false);
    
    if (period === 'custom') {
      setIsCustomPeriod(true);
    } else {
      setIsCustomPeriod(false);
      setSelectedPeriod(period);
    }
  };
  
  // Compartilhar relatório
  const handleExportReport = async () => {
    if (!reportData) return;
    
    try {
      const periodText = isCustomPeriod
        ? `${new Date(customStartDate).toLocaleDateString()} a ${new Date(customEndDate).toLocaleDateString()}`
        : getPeriodLabel();
      
      const summary = reportData.summary;
      const reportText = `Relatório Financeiro - ${periodText}
      
Resumo:
• Receitas: R$ ${summary.income.toFixed(2)}
• Despesas: R$ ${summary.expense.toFixed(2)}
• Saldo: R$ ${summary.balance.toFixed(2)}
• Total de Transações: ${summary.totalTransactions}

Principais Despesas:
${reportData.expensesByCategory
  .slice(0, 5)
  .map(cat => `• ${cat.name}: R$ ${cat.amount.toFixed(2)} (${cat.percentage.toFixed(1)}%)`)
  .join('\n')}

Principais Receitas:
${reportData.incomesByCategory
  .slice(0, 5)
  .map(cat => `• ${cat.name}: R$ ${cat.amount.toFixed(2)} (${cat.percentage.toFixed(1)}%)`)
  .join('\n')}

Relatório gerado em: ${new Date().toLocaleString()}
Cozinha Pro - Controle Inteligente`;
      
      await Share.share({
        message: reportText,
        title: `Relatório Financeiro - ${periodText}`
      });
    } catch (error) {
      console.error('Erro ao compartilhar relatório:', error);
    }
  };
  
  // Obter label para o período selecionado
  const getPeriodLabel = () => {
    const option = periodOptions.find(opt => opt.id === selectedPeriod);
    return option ? option.label : 'Período';
  };
  
  // Preparar dados para o gráfico de linha (Fluxo de Caixa Diário)
  const prepareLineChartData = () => {
    if (!reportData || !reportData.dailyCashFlow || reportData.dailyCashFlow.length === 0) {
      return {
        labels: [],
        datasets: [{ data: [0] }],
        legend: ['Sem dados']
      };
    }
    
    // Limitar a 7 pontos para melhor visualização
    const maxPoints = 7;
    const dailyData = reportData.dailyCashFlow;
    const step = Math.max(1, Math.floor(dailyData.length / maxPoints));
    
    const labels = [];
    const incomeData = [];
    const expenseData = [];
    const balanceData = [];
    
    for (let i = 0; i < dailyData.length; i += step) {
      const dataPoint = dailyData[i];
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
  const preparePieChartData = (type = 'expense') => {
    if (!reportData) return [];
    
    // Categorias com valores
    const categoriesData = type === 'expense' 
      ? reportData.expensesByCategory
      : reportData.incomesByCategory;
    
    const categoriesWithValues = categoriesData.filter(category => category.amount > 0);
    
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
  
  // Componente de carregamento
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Gerando relatório financeiro...</Text>
      </View>
    );
  }
  
  // Renderizar conteúdo da aba atual
  const renderTabContent = () => {
    if (!reportData) {
      return (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="file-document-outline" size={64} color={theme.colors.disabled} />
          <Text style={styles.emptyText}>Nenhum dado disponível para o período selecionado</Text>
        </View>
      );
    }
    
    switch (activeTab) {
      case 'summary':
        return (
          <>
            <Card style={styles.card}>
              <Card.Content>
                <Title style={styles.sectionTitle}>Resumo do Período</Title>
                <View style={styles.metricsContainer}>
                  <View style={styles.metric}>
                    <Text style={styles.metricLabel}>Transações</Text>
                    <Text style={styles.metricValue}>{reportData.summary.totalTransactions}</Text>
                  </View>
                  <View style={styles.metric}>
                    <Text style={styles.metricLabel}>Margem</Text>
                    <Text style={styles.metricValue}>
                      {reportData.summary.income > 0 
                        ? `${((reportData.summary.balance / reportData.summary.income) * 100).toFixed(1)}%` 
                        : '0%'}
                    </Text>
                  </View>
                  <View style={styles.metric}>
                    <Text style={styles.metricLabel}>Despesa/Receita</Text>
                    <Text style={styles.metricValue}>
                      {reportData.summary.income > 0 
                        ? `${((reportData.summary.expense / reportData.summary.income) * 100).toFixed(1)}%` 
                        : '0%'}
                    </Text>
                  </View>
                </View>
              </Card.Content>
            </Card>
            
            <Card style={styles.card}>
              <Card.Content>
                <Title style={styles.sectionTitle}>Principais Despesas</Title>
                {reportData.expensesByCategory && reportData.expensesByCategory.length > 0 ? (
                  <View style={styles.chartContainer}>
                    <PieChart
                      data={preparePieChartData('expense')}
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
                <Title style={styles.sectionTitle}>Principais Receitas</Title>
                {reportData.incomesByCategory && reportData.incomesByCategory.length > 0 ? (
                  <View style={styles.chartContainer}>
                    <PieChart
                      data={preparePieChartData('income')}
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
                  <Paragraph style={styles.emptyText}>Nenhuma receita registrada no período.</Paragraph>
                )}
              </Card.Content>
            </Card>
            
            <Card style={styles.card}>
              <Card.Content>
                <Title style={styles.sectionTitle}>Fluxo de Caixa</Title>
                {reportData.dailyCashFlow && reportData.dailyCashFlow.length > 0 ? (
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
                ) : (
                  <Paragraph style={styles.emptyText}>Nenhuma transação registrada no período.</Paragraph>
                )}
              </Card.Content>
            </Card>
          </>
        );
      
      case 'expenses':
        return (
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.sectionTitle}>Detalhamento de Despesas</Title>
              {reportData.expensesByCategory && reportData.expensesByCategory.length > 0 ? (
                <DataTable>
                  <DataTable.Header>
                    <DataTable.Title>Categoria</DataTable.Title>
                    <DataTable.Title numeric>Valor</DataTable.Title>
                    <DataTable.Title numeric>%</DataTable.Title>
                  </DataTable.Header>
                  
                  {reportData.expensesByCategory.map((category) => (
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
                    <DataTable.Cell numeric>{formatCurrency(reportData.summary.expense)}</DataTable.Cell>
                    <DataTable.Cell numeric>100%</DataTable.Cell>
                  </DataTable.Row>
                </DataTable>
              ) : (
                <Paragraph style={styles.emptyText}>Nenhuma despesa registrada no período.</Paragraph>
              )}
            </Card.Content>
          </Card>
        );
      
      case 'income':
        return (
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.sectionTitle}>Detalhamento de Receitas</Title>
              {reportData.incomesByCategory && reportData.incomesByCategory.length > 0 ? (
                <DataTable>
                  <DataTable.Header>
                    <DataTable.Title>Categoria</DataTable.Title>
                    <DataTable.Title numeric>Valor</DataTable.Title>
                    <DataTable.Title numeric>%</DataTable.Title>
                  </DataTable.Header>
                  
                  {reportData.incomesByCategory.map((category) => (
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
                    <DataTable.Cell numeric>{formatCurrency(reportData.summary.income)}</DataTable.Cell>
                    <DataTable.Cell numeric>100%</DataTable.Cell>
                  </DataTable.Row>
                </DataTable>
              ) : (
                <Paragraph style={styles.emptyText}>Nenhuma receita registrada no período.</Paragraph>
              )}
            </Card.Content>
          </Card>
        );
      
      case 'cashflow':
        return (
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.sectionTitle}>Fluxo de Caixa Diário</Title>
              {reportData.dailyCashFlow && reportData.dailyCashFlow.length > 0 ? (
                <DataTable>
                  <DataTable.Header>
                    <DataTable.Title>Data</DataTable.Title>
                    <DataTable.Title numeric>Receitas</DataTable.Title>
                    <DataTable.Title numeric>Despesas</DataTable.Title>
                    <DataTable.Title numeric>Saldo</DataTable.Title>
                  </DataTable.Header>
                  
                  {reportData.dailyCashFlow.map((day, index) => (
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
        );
      
      case 'transactions':
        return (
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.sectionTitle}>Transações</Title>
              {reportData.transactions && reportData.transactions.length > 0 ? (
                <DataTable>
                  <DataTable.Header>
                    <DataTable.Title>Data</DataTable.Title>
                    <DataTable.Title>Descrição</DataTable.Title>
                    <DataTable.Title numeric>Valor</DataTable.Title>
                  </DataTable.Header>
                  
                  {reportData.transactions.map((transaction) => (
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
        );
      
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      <Card style={styles.headerCard}>
        <Card.Content>
          <Title style={styles.reportTitle}>Relatório Financeiro</Title>
          
          {/* Seletor de período */}
          <View style={styles.periodContainer}>
            <Menu
              visible={periodMenuVisible}
              onDismiss={() => setPeriodMenuVisible(false)}
              anchor={
                <Button 
                  mode="outlined" 
                  icon="calendar" 
                  onPress={() => setPeriodMenuVisible(true)}
                  style={styles.periodButton}
                >
                  {isCustomPeriod ? 'Período Personalizado' : getPeriodLabel()}
                </Button>
              }
            >
              {periodOptions.map(option => (
                <Menu.Item
                  key={option.id}
                  onPress={() => handlePeriodChange(option.id)}
                  title={option.label}
                />
              ))}
            </Menu>
            
            {isCustomPeriod && (
              <View style={styles.customDateContainer}>
                <Button 
                  mode="outlined" 
                  style={styles.dateButton}
                  onPress={() => setShowStartPicker(true)}
                >
                  {customStartDate.toLocaleDateString()}
                </Button>
                <Text style={styles.dateToText}>até</Text>
                <Button 
                  mode="outlined" 
                  style={styles.dateButton}
                  onPress={() => setShowEndPicker(true)}
                >
                  {customEndDate.toLocaleDateString()}
                </Button>
              </View>
            )}
            
            {showStartPicker && (
              <DateTimePicker
                value={customStartDate}
                mode="date"
                display="default"
                onChange={handleStartDateChange}
              />
            )}
            
            {showEndPicker && (
              <DateTimePicker
                value={customEndDate}
                mode="date"
                display="default"
                onChange={handleEndDateChange}
              />
            )}
          </View>
          
          {reportData && (
            <View style={styles.summaryRow}>
              <View style={[styles.summaryItem, styles.incomeItem]}>
                <Text style={styles.summaryLabel}>Receitas</Text>
                <Text style={[styles.summaryValue, styles.incomeValue]}>
                  {formatCurrency(reportData.summary.income)}
                </Text>
              </View>
              
              <View style={[styles.summaryItem, styles.expenseItem]}>
                <Text style={styles.summaryLabel}>Despesas</Text>
                <Text style={[styles.summaryValue, styles.expenseValue]}>
                  {formatCurrency(reportData.summary.expense)}
                </Text>
              </View>
              
              <View style={[styles.summaryItem, styles.balanceItem]}>
                <Text style={styles.summaryLabel}>Saldo</Text>
                <Text style={[styles.summaryValue, reportData.summary.balance >= 0 ? styles.positiveBalance : styles.negativeBalance]}>
                  {formatCurrency(reportData.summary.balance)}
                </Text>
              </View>
            </View>
          )}
        </Card.Content>
      </Card>
      
      <View style={styles.tabContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {reportTabs.map(tab => (
            <Chip 
              key={tab.id}
              selected={activeTab === tab.id} 
              onPress={() => setActiveTab(tab.id)}
              style={styles.tab}
            >
              {tab.label}
            </Chip>
          ))}
        </ScrollView>
      </View>
      
      <ScrollView style={styles.contentContainer}>
        {renderTabContent()}
        
        <Button
          mode="contained"
          icon="share-variant"
          onPress={handleExportReport}
          style={styles.exportButton}
          disabled={!reportData}
        >
          Exportar Relatório
        </Button>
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
    marginBottom: 16,
  },
  periodContainer: {
    marginBottom: 16,
  },
  periodButton: {
    width: '100%',
    marginBottom: 8,
  },
  customDateContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateButton: {
    flex: 2,
  },
  dateToText: {
    flex: 1,
    textAlign: 'center',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
  },
  incomeItem: {
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
  },
  expenseItem: {
    backgroundColor: 'rgba(255, 82, 82, 0.1)',
    marginHorizontal: 8,
  },
  balanceItem: {
    backgroundColor: 'rgba(33, 150, 243, 0.1)',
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
  tabContainer: {
    marginBottom: 16,
  },
  tab: {
    marginRight: 8,
  },
  contentContainer: {
    flex: 1,
  },
  card: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    marginBottom: 16,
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 16,
  },
  emptyContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 16,
    opacity: 0.7,
  },
  exportButton: {
    marginBottom: 24,
  },
});

export default FinancialReportView; 