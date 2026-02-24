/**
 * Componente para visualização de correlações entre produtos
 * 
 * Este componente exibe análises de produtos frequentemente vendidos juntos,
 * ajudando a identificar oportunidades de cross-selling e promoções.
 */

import React, { useRef } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { Card, ListItem, Icon } from 'react-native-elements';
import ResponsiveChartView from './ResponsiveChartView';
import AnalyticsExportIntegration from './AnalyticsExportIntegration';

const ProductCorrelationView = ({ data, productName, period = 90 }) => {
  // Referência para o componente de gráfico para captura de imagem
  const chartRef = useRef(null);
  // Verificar se há dados disponíveis
  if (!data || data.length === 0) {
    return (
      <View style={styles.messageContainer}>
        <Text style={styles.messageText}>Não há dados suficientes para análise de correlações</Text>
      </View>
    );
  }
  
  // Filtrar apenas produtos com correlação significativa (> 5%)
  const significantCorrelations = data.filter(item => item.correlation >= 0.05);
  
  // Agrupar correlações por força
  const strongCorrelations = data.filter(item => item.correlation >= 0.3);
  const mediumCorrelations = data.filter(item => item.correlation >= 0.15 && item.correlation < 0.3);
  const weakCorrelations = data.filter(item => item.correlation >= 0.05 && item.correlation < 0.15);
  
  // Preparar dados para o gráfico de pizza
  const pieChartData = {
    labels: ['Forte', 'Média', 'Fraca'],
    datasets: [{
      data: [
        strongCorrelations.length,
        mediumCorrelations.length,
        weakCorrelations.length
      ]
    }]
  };
  
  // Renderizar item de correlação
  const renderCorrelationItem = ({ item }) => (
    <ListItem bottomDivider>
      <Icon 
        name="shopping-basket" 
        type="material" 
        color="#0066cc" 
      />
      <ListItem.Content>
        <ListItem.Title>{item.name}</ListItem.Title>
        <ListItem.Subtitle>
          Vendido junto em {(item.correlation * 100).toFixed(0)}% das vendas
        </ListItem.Subtitle>
      </ListItem.Content>
      <View style={[styles.correlationIndicator, 
        item.correlation >= 0.3 ? styles.strongCorrelation :
        item.correlation >= 0.15 ? styles.mediumCorrelation :
        styles.weakCorrelation
      ]} />
    </ListItem>
  );
  
  return (
    <View style={styles.container}>
      <Card containerStyle={styles.mainCard}>
        <Card.Title>Correlações de Produtos: {productName}</Card.Title>
        <Card.Divider />
        
        {significantCorrelations.length > 0 ? (
          <>
            <Text style={styles.explanationText}>
              Esta análise mostra produtos frequentemente vendidos junto com {productName}.
              Use estas informações para criar promoções combinadas e estratégias de cross-selling.
            </Text>
            
            <View style={styles.chartContainer} ref={chartRef}>
              <ResponsiveChartView
                data={pieChartData}
                type="pie"
                height={200}
                showLegend={true}
                colors={['#2ecc71', '#f39c12', '#e74c3c']}
              />
            </View>
            
            <View style={styles.legendContainer}>
              <View style={styles.legendItem}>
                <View style={[styles.legendIndicator, styles.strongCorrelation]} />
                <Text style={styles.legendText}>Forte (>30%)</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendIndicator, styles.mediumCorrelation]} />
                <Text style={styles.legendText}>Média (15-30%)</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendIndicator, styles.weakCorrelation]} />
                <Text style={styles.legendText}>Fraca (5-15%)</Text>
              </View>
            </View>
            
            <FlatList
              data={significantCorrelations}
              renderItem={renderCorrelationItem}
              keyExtractor={item => item.id}
              style={styles.correlationList}
            />
            
            <AnalyticsExportIntegration
              chartRef={chartRef}
              productName={productName}
              analysisType="correlação"
              data={data}
              period={period}
              recommendations={[
                `Foram identificadas ${significantCorrelations.length} correlações significativas com ${productName}.`,
                strongCorrelations.length > 0 ? 
                  `Recomendamos criar pacotes promocionais combinando ${productName} com ${strongCorrelations[0].name} (correlação de ${(strongCorrelations[0].correlation * 100).toFixed(1)}%).` : 
                  'Não foram encontradas correlações fortes para este produto.',
                mediumCorrelations.length > 0 ? 
                  `Posicione ${productName} próximo a ${mediumCorrelations[0].name} para aumentar vendas cruzadas.` : 
                  'Considere analisar mais dados de vendas para identificar correlações mais significativas.'
              ]}
            />
          </>
        ) : (
          <View style={styles.noDataContainer}>
            <Icon 
              name="info-outline" 
              type="material" 
              size={48} 
              color="#999" 
              style={styles.noDataIcon} 
            />
            <Text style={styles.noDataText}>
              Não foram encontradas correlações significativas para este produto.
              Isso pode ocorrer quando o produto é geralmente vendido sozinho ou possui poucas vendas registradas.
            </Text>
          </View>
        )}
      </Card>
      
      {significantCorrelations.length > 0 && (
        <Card containerStyle={styles.recommendationCard}>
          <Card.Title>Recomendações de Marketing</Card.Title>
          <Card.Divider />
          
          <View style={styles.recommendationContainer}>
            {strongCorrelations.length > 0 && (
              <View style={styles.recommendationItem}>
                <Icon 
                  name="star" 
                  type="material" 
                  size={24} 
                  color="#f39c12" 
                  style={styles.recommendationIcon} 
                />
                <View style={styles.recommendationContent}>
                  <Text style={styles.recommendationTitle}>Crie pacotes promocionais</Text>
                  <Text style={styles.recommendationText}>
                    Ofereça {productName} junto com {strongCorrelations[0].name}
                    {strongCorrelations.length > 1 ? ` ou ${strongCorrelations[1].name}` : ''} 
                    com desconto para aumentar o valor médio de venda.
                  </Text>
                </View>
              </View>
            )}
            
            {mediumCorrelations.length > 0 && (
              <View style={styles.recommendationItem}>
                <Icon 
                  name="local-offer" 
                  type="material" 
                  size={24} 
                  color="#3498db" 
                  style={styles.recommendationIcon} 
                />
                <View style={styles.recommendationContent}>
                  <Text style={styles.recommendationTitle}>Implemente cross-selling</Text>
                  <Text style={styles.recommendationText}>
                    Configure seu sistema para sugerir {mediumCorrelations.map(c => c.name).slice(0, 2).join(' ou ')} 
                    quando {productName} for adicionado ao carrinho.
                  </Text>
                </View>
              </View>
            )}
            
            <View style={styles.recommendationItem}>
              <Icon 
                name="store" 
                type="material" 
                size={24} 
                color="#27ae60" 
                style={styles.recommendationIcon} 
              />
              <View style={styles.recommendationContent}>
                <Text style={styles.recommendationTitle}>Otimize o layout da loja</Text>
                <Text style={styles.recommendationText}>
                  Posicione {productName} próximo aos produtos correlacionados para 
                  incentivar compras combinadas e aumentar as vendas.
                </Text>
              </View>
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
  mainCard: {
    borderRadius: 8,
    marginBottom: 16,
    padding: 16,
  },
  explanationText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    lineHeight: 20,
  },
  chartContainer: {
    alignItems: 'center',
    marginVertical: 15,
  },
  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
    backgroundColor: '#f9f9f9',
    padding: 8,
    borderRadius: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 4,
  },
  legendText: {
    fontSize: 12,
    color: '#666',
  },
  correlationList: {
    maxHeight: 300,
  },
  correlationIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  strongCorrelation: {
    backgroundColor: '#e74c3c',
  },
  mediumCorrelation: {
    backgroundColor: '#f39c12',
  },
  weakCorrelation: {
    backgroundColor: '#3498db',
  },
  noDataContainer: {
    alignItems: 'center',
    padding: 24,
  },
  noDataIcon: {
    marginBottom: 16,
  },
  noDataText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  recommendationCard: {
    borderRadius: 8,
    marginBottom: 16,
    padding: 16,
  },
  recommendationContainer: {
    marginTop: 8,
  },
  recommendationItem: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  recommendationIcon: {
    marginRight: 12,
    marginTop: 2,
  },
  recommendationContent: {
    flex: 1,
  },
  recommendationTitle: {
    fontSize: 16,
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

export default ProductCorrelationView;