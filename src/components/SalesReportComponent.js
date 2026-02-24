import React from 'react';
import { View, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { Title, Text, Card, Paragraph, DataTable, Divider, SegmentedButtons, Button } from 'react-native-paper';
import { BarChart, PieChart, LineChart } from 'react-native-chart-kit';
import theme from '../theme';

const SalesReportComponent = ({ 
  reportData, 
  reportPeriod, 
  setReportPeriod, 
  formatCurrency, 
  formatDate 
}) => {
  // Função para preparar dados do gráfico de barras para categorias
  const prepareCategoryChartData = () => {
    const categories = Object.keys(reportData.salesByCategory);
    const values = Object.values(reportData.salesByCategory);
    
    return {
      labels: categories.map(cat => cat.length > 10 ? cat.substring(0, 8) + '...' : cat),
      datasets: [
        {
          data: values,
        }
      ]
    };
  };
  
  // Função para preparar dados do gráfico de pizza para métodos de pagamento
  const preparePaymentChartData = () => {
    const colors = [
      '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', 
      '#FF9F40', '#8AC054', '#5D69B1', '#CC79A7', '#E58606'
    ];
    
    return Object.entries(reportData.salesByPayment).map(([name, value], index) => ({
      name,
      value,
      color: colors[index % colors.length],
      legendFontColor: '#7F7F7F',
      legendFontSize: 12
    }));
  };
  
  // Função para preparar dados para o gráfico de linha de vendas diárias
  const prepareDailySalesChartData = () => {
    const labels = reportData.dateLabels.map(date => {
      const d = new Date(date);
      return `${d.getDate()}/${d.getMonth() + 1}`;
    });
    
    // Pegar apenas um subset dos labels se houver muitos (para não ficar muito denso)
    let filteredLabels = labels;
    let filteredData = Object.values(reportData.dailySales);
    
    if (labels.length > 14) {
      const step = Math.ceil(labels.length / 14);
      filteredLabels = labels.filter((_, i) => i % step === 0);
      filteredData = Object.values(reportData.dailySales).filter((_, i) => i % step === 0);
    }
    
    return {
      labels: filteredLabels,
      datasets: [
        {
          data: filteredData,
          color: (opacity = 1) => `rgba(54, 162, 235, ${opacity})`,
          strokeWidth: 2
        }
      ]
    };
  };
  
  const chartConfig = {
    backgroundGradientFrom: '#ffffff',
    backgroundGradientTo: '#ffffff',
    color: (opacity = 1) => `rgba(54, 162, 235, ${opacity})`,
    strokeWidth: 2,
    barPercentage: 0.5,
    useShadowColorFromDataset: false
  };
  
  const screenWidth = Dimensions.get('window').width - 40;
  
  // Evitar renderizar se não houver dados
  if (!reportData || !reportData.totalSales) {
    return (
      <View style={styles.container}>
        <Paragraph style={styles.noDataText}>Sem dados disponíveis para o período selecionado</Paragraph>
      </View>
    );
  }
  
  return (
    <View style={styles.container}>
      <View style={styles.periodSelector}>
        <Text style={styles.periodLabel}>Período do Relatório:</Text>
        <SegmentedButtons
          value={reportPeriod}
          onValueChange={setReportPeriod}
          buttons={[
            { value: 'week', label: 'Semana' },
            { value: 'month', label: 'Mês' },
            { value: 'year', label: 'Ano' }
          ]}
          style={styles.segmentedButtons}
        />
      </View>
      
      <Card style={styles.summaryCard}>
        <Card.Content>
          <Title style={styles.cardTitle}>Resumo do Período</Title>
          <Text style={styles.periodText}>
            {formatDate(reportData.periodStart)} até {formatDate(reportData.periodEnd)}
          </Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{reportData.totalSales}</Text>
              <Text style={styles.summaryLabel}>Vendas</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{formatCurrency(reportData.totalRevenue)}</Text>
              <Text style={styles.summaryLabel}>Receita</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{formatCurrency(reportData.averageSale)}</Text>
              <Text style={styles.summaryLabel}>Média</Text>
            </View>
          </View>
        </Card.Content>
      </Card>
      
      <Card style={styles.chartCard}>
        <Card.Content>
          <Title style={styles.chartTitle}>Vendas por Período</Title>
          <Text style={styles.chartSubtitle}>Valores diários</Text>
          {reportData.dateLabels.length > 0 && (
            <LineChart
              data={prepareDailySalesChartData()}
              width={screenWidth}
              height={220}
              chartConfig={chartConfig}
              bezier
              style={styles.chart}
            />
          )}
        </Card.Content>
      </Card>
      
      <View style={styles.chartsRow}>
        <Card style={[styles.chartCard, styles.halfChart]}>
          <Card.Content>
            <Title style={styles.chartTitle}>Vendas por Categoria</Title>
            {Object.keys(reportData.salesByCategory).length > 0 && (
              <PieChart
                data={preparePaymentChartData()}
                width={screenWidth / 2 - 16}
                height={180}
                chartConfig={chartConfig}
                accessor="value"
                backgroundColor="transparent"
                paddingLeft="0"
                absolute
              />
            )}
          </Card.Content>
        </Card>
        
        <Card style={[styles.chartCard, styles.halfChart]}>
          <Card.Content>
            <Title style={styles.chartTitle}>Métodos de Pagamento</Title>
            {Object.keys(reportData.salesByPayment).length > 0 && (
              <PieChart
                data={preparePaymentChartData()}
                width={screenWidth / 2 - 16}
                height={180}
                chartConfig={chartConfig}
                accessor="value"
                backgroundColor="transparent"
                paddingLeft="0"
                absolute
              />
            )}
          </Card.Content>
        </Card>
      </View>
      
      <Card style={styles.tableCard}>
        <Card.Content>
          <Title style={styles.cardTitle}>Produtos Mais Vendidos</Title>
          <DataTable>
            <DataTable.Header>
              <DataTable.Title>Produto</DataTable.Title>
              <DataTable.Title numeric>Qtd.</DataTable.Title>
              <DataTable.Title numeric>Receita</DataTable.Title>
            </DataTable.Header>
            
            {reportData.topProducts.slice(0, 5).map((product, index) => (
              <DataTable.Row key={index}>
                <DataTable.Cell>{product.name}</DataTable.Cell>
                <DataTable.Cell numeric>{product.quantity}</DataTable.Cell>
                <DataTable.Cell numeric>{formatCurrency(product.revenue)}</DataTable.Cell>
              </DataTable.Row>
            ))}
          </DataTable>
        </Card.Content>
      </Card>
      
      <Card style={styles.tableCard}>
        <Card.Content>
          <Title style={styles.cardTitle}>Clientes Principais</Title>
          <DataTable>
            <DataTable.Header>
              <DataTable.Title>Cliente</DataTable.Title>
              <DataTable.Title numeric>Compras</DataTable.Title>
              <DataTable.Title numeric>Valor Total</DataTable.Title>
            </DataTable.Header>
            
            {reportData.topCustomers.slice(0, 5).map((customer, index) => (
              <DataTable.Row key={index}>
                <DataTable.Cell>{customer.name}</DataTable.Cell>
                <DataTable.Cell numeric>{customer.sales}</DataTable.Cell>
                <DataTable.Cell numeric>{formatCurrency(customer.revenue)}</DataTable.Cell>
              </DataTable.Row>
            ))}
          </DataTable>
        </Card.Content>
      </Card>
      
      <Button 
        mode="contained" 
        icon="file-download" 
        style={styles.exportButton}
      >
        Exportar Relatório
      </Button>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16
  },
  periodSelector: {
    marginBottom: 16
  },
  periodLabel: {
    fontSize: 16,
    marginBottom: 8
  },
  segmentedButtons: {
    marginBottom: 8
  },
  summaryCard: {
    marginBottom: 16
  },
  cardTitle: {
    fontSize: 18,
    marginBottom: 8
  },
  periodText: {
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: 12
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  summaryItem: {
    alignItems: 'center',
    paddingVertical: 8
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.primary
  },
  summaryLabel: {
    fontSize: 14,
    color: theme.colors.text
  },
  chartCard: {
    marginBottom: 16
  },
  chartsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16
  },
  halfChart: {
    width: '48%'
  },
  chartTitle: {
    fontSize: 16,
    marginBottom: 8
  },
  chartSubtitle: {
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: 8
  },
  chart: {
    marginTop: 8,
    borderRadius: 8
  },
  tableCard: {
    marginBottom: 16
  },
  noDataText: {
    textAlign: 'center',
    fontSize: 16,
    marginVertical: 24,
    color: theme.colors.text
  },
  exportButton: {
    marginVertical: 16
  }
});

export default SalesReportComponent; 