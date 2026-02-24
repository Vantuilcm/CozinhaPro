/**
 * Componente para visualização de previsão de múltiplos produtos simultaneamente
 * 
 * Este componente permite analisar e comparar previsões de demanda para
 * vários produtos ao mesmo tempo, facilitando o planejamento de produção.
 */

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Dimensions, TouchableOpacity } from 'react-native';
import { Card, Button, Icon, Divider } from 'react-native-elements';
import { LineChart } from 'react-native-chart-kit';
import DropDownPicker from 'react-native-dropdown-picker';
import { captureRef } from 'react-native-view-shot';

// Importar componentes
import PDFReportExporter from './PDFReportExporter';

// Importar serviços
import analyticsService from '../../services/analytics/analyticsService';

const screenWidth = Dimensions.get('window').width;

const MultiProductForecastView = ({ navigation, route }) => {
  // Estados para controle de dados e UI
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [productList, setProductList] = useState([]);
  const [forecastData, setForecastData] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [forecastDays, setForecastDays] = useState(30);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [forecastMethod, setForecastMethod] = useState('seasonal');
  const [chartImageUri, setChartImageUri] = useState(null);
  const [viewMode, setViewMode] = useState('chart'); // 'chart' ou 'table'
  
  // Referência para captura de screenshot do gráfico
  const chartRef = useRef(null);
  
  // Carregar lista de produtos ao iniciar
  useEffect(() => {
    const loadProducts = async () => {
      try {
        // Aqui seria uma chamada para obter produtos do Firestore
        // Implementação simplificada para exemplo
        const productsRef = collection(db, 'products');
        const querySnapshot = await getDocs(productsRef);
        const products = [];
        
        querySnapshot.forEach((doc) => {
          products.push({
            id: doc.id,
            label: doc.data().name, // Para o dropdown
            value: doc.id, // Para o dropdown
            ...doc.data()
          });
        });
        
        setProductList(products);
        
        // Se houver produtos pré-selecionados na rota, usá-los
        if (route.params?.productIds) {
          setSelectedProducts(route.params.productIds);
        }
        // Caso contrário, selecionar os 3 primeiros produtos por padrão (se disponíveis)
        else if (products.length > 0) {
          setSelectedProducts(products.slice(0, Math.min(3, products.length)).map(p => p.id));
        }
      } catch (error) {
        console.error('Erro ao carregar produtos:', error);
        // Implementar tratamento de erro adequado
      }
    };
    
    loadProducts();
  }, []);
  
  // Carregar dados quando produtos são selecionados
  useEffect(() => {
    if (selectedProducts.length > 0) {
      loadForecastData();
    }
  }, [selectedProducts, forecastDays, forecastMethod]);
  
  // Função para carregar previsões para múltiplos produtos
  const loadForecastData = async () => {
    if (selectedProducts.length === 0) return;
    
    setIsLoading(true);
    try {
      // Usar o novo método de previsão para múltiplos produtos
      const forecasts = await analyticsService.forecastMultipleProducts(
        selectedProducts,
        forecastDays,
        forecastMethod
      );
      
      setForecastData(forecasts);
    } catch (error) {
      console.error('Erro ao carregar previsões:', error);
      // Implementar tratamento de erro adequado
    } finally {
      setIsLoading(false);
    }
  };
  
  // Capturar screenshot do gráfico para exportação em PDF
  const captureChart = async () => {
    try {
      if (chartRef.current) {
        const uri = await captureRef(chartRef, {
          format: 'png',
          quality: 0.8,
        });
        setChartImageUri(uri);
        return uri;
      }
    } catch (error) {
      console.error('Erro ao capturar gráfico:', error);
      return null;
    }
  };
  
  // Preparar dados para o gráfico
  const prepareChartData = () => {
    if (!forecastData || Object.keys(forecastData).length === 0) {
      return null;
    }
    
    // Obter datas únicas de todos os produtos
    const allDates = new Set();
    Object.values(forecastData).forEach(productData => {
      productData.forEach(item => {
        allDates.add(new Date(item.date).toISOString().split('T')[0]);
      });
    });
    
    // Ordenar datas
    const sortedDates = Array.from(allDates).sort();
    
    // Limitar a 15 datas para melhor visualização
    const displayDates = sortedDates.length > 15 
      ? sortedDates.filter((_, index) => index % Math.ceil(sortedDates.length / 15) === 0)
      : sortedDates;
    
    // Preparar datasets para cada produto
    const datasets = [];
    const colors = ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40'];
    
    Object.entries(forecastData).forEach(([productId, productData], index) => {
      // Encontrar nome do produto
      const product = productList.find(p => p.id === productId);
      const productName = product ? product.label : `Produto ${index + 1}`;
      
      // Mapear valores para as datas selecionadas
      const data = displayDates.map(date => {
        const dataPoint = productData.find(item => 
          new Date(item.date).toISOString().split('T')[0] === date
        );
        return dataPoint ? dataPoint.quantity : 0;
      });
      
      datasets.push({
        data,
        color: (opacity = 1) => colors[index % colors.length],
        strokeWidth: 2,
        productId,
        productName
      });
    });
    
    return {
      labels: displayDates.map(date => {
        const d = new Date(date);
        return `${d.getDate()}/${d.getMonth() + 1}`;
      }),
      datasets
    };
  };
  
  // Renderizar gráfico de previsão
  const renderChart = () => {
    const chartData = prepareChartData();
    
    if (!chartData) {
      return (
        <View style={styles.messageContainer}>
          <Text style={styles.messageText}>Selecione produtos para visualizar previsões</Text>
        </View>
      );
    }
    
    return (
      <View ref={chartRef} style={styles.chartContainer}>
        <Text style={styles.chartTitle}>Previsão de Demanda - Próximos {forecastDays} dias</Text>
        
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <LineChart
            data={chartData}
            width={Math.max(screenWidth - 40, chartData.labels.length * 50)} // Garantir espaço suficiente
            height={220}
            chartConfig={{
              backgroundColor: '#ffffff',
              backgroundGradientFrom: '#ffffff',
              backgroundGradientTo: '#ffffff',
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(0, 102, 204, ${opacity})`,
              labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
              style: {
                borderRadius: 16,
              },
              propsForDots: {
                r: '5',
                strokeWidth: '1',
                stroke: '#ffa726',
              },
              propsForLabels: {
                fontSize: 10,
              },
            }}
            bezier
            style={styles.chart}
            fromZero
            yAxisLabel=""
            yAxisSuffix=""
            withInnerLines={true}
            withOuterLines={true}
            withVerticalLines={false}
            withHorizontalLines={true}
            withVerticalLabels={true}
            withHorizontalLabels={true}
            withShadow={false}
            segments={5}
          />
        </ScrollView>
        
        <View style={styles.legendContainer}>
          {chartData.datasets.map((dataset, index) => (
            <View key={index} style={styles.legendItem}>
              <View 
                style={[styles.legendColor, { backgroundColor: dataset.color(1) }]} 
              />
              <Text style={styles.legendText}>{dataset.productName}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };
  
  // Renderizar tabela de previsão
  const renderTable = () => {
    if (!forecastData || Object.keys(forecastData).length === 0) {
      return (
        <View style={styles.messageContainer}>
          <Text style={styles.messageText}>Selecione produtos para visualizar previsões</Text>
        </View>
      );
    }
    
    // Obter todos os produtos com previsão
    const productsWithForecast = Object.keys(forecastData).map(productId => {
      const product = productList.find(p => p.id === productId);
      return {
        id: productId,
        name: product ? product.label : `Produto ${productId}`,
        data: forecastData[productId]
      };
    });
    
    return (
      <ScrollView style={styles.tableContainer}>
        {productsWithForecast.map((product, index) => (
          <Card key={product.id} containerStyle={styles.productCard}>
            <Card.Title>{product.name}</Card.Title>
            <Card.Divider />
            
            <ScrollView horizontal showsHorizontalScrollIndicator={true}>
              <View>
                <View style={styles.tableHeader}>
                  <Text style={[styles.tableHeaderCell, { width: 100 }]}>Data</Text>
                  <Text style={[styles.tableHeaderCell, { width: 80 }]}>Quantidade</Text>
                  <Text style={[styles.tableHeaderCell, { width: 80 }]}>Tipo</Text>
                </View>
                
                {product.data.slice(0, 15).map((item, i) => (
                  <View key={i} style={[styles.tableRow, i % 2 === 0 ? styles.evenRow : styles.oddRow]}>
                    <Text style={[styles.tableCell, { width: 100 }]}>
                      {new Date(item.date).toLocaleDateString('pt-BR')}
                    </Text>
                    <Text style={[styles.tableCell, { width: 80 }]}>{item.quantity}</Text>
                    <Text style={[styles.tableCell, { width: 80 }]}>
                      {item.isForecast ? 'Previsão' : 'Histórico'}
                    </Text>
                  </View>
                ))}
              </View>
            </ScrollView>
            
            {product.data.length > 15 && (
              <Text style={styles.moreDataText}>+ {product.data.length - 15} mais dias...</Text>
            )}
          </Card>
        ))}
      </ScrollView>
    );
  };
  
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Previsão de Múltiplos Produtos</Text>
      </View>
      
      <View style={styles.controlsContainer}>
        {/* Seletor de produtos múltiplos */}
        <View style={styles.dropdownContainer}>
          <Text style={styles.dropdownLabel}>Produtos:</Text>
          <DropDownPicker
            open={dropdownOpen}
            value={selectedProducts}
            items={productList}
            setOpen={setDropdownOpen}
            setValue={setSelectedProducts}
            setItems={setProductList}
            placeholder="Selecione produtos"
            style={styles.dropdown}
            dropDownContainerStyle={styles.dropdownList}
            multiple={true}
            min={1}
            max={5}
            mode="BADGE"
            badgeDotColors={['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF']}
          />
        </View>
        
        {/* Controles de previsão */}
        <View style={styles.forecastControls}>
          <View style={styles.controlGroup}>
            <Text style={styles.controlLabel}>Período:</Text>
            <View style={styles.buttonGroup}>
              <TouchableOpacity 
                style={[styles.periodButton, forecastDays === 7 && styles.activeButton]}
                onPress={() => setForecastDays(7)}
              >
                <Text style={styles.buttonText}>7 dias</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.periodButton, forecastDays === 30 && styles.activeButton]}
                onPress={() => setForecastDays(30)}
              >
                <Text style={styles.buttonText}>30 dias</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.periodButton, forecastDays === 90 && styles.activeButton]}
                onPress={() => setForecastDays(90)}
              >
                <Text style={styles.buttonText}>90 dias</Text>
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={styles.controlGroup}>
            <Text style={styles.controlLabel}>Método:</Text>
            <View style={styles.buttonGroup}>
              <TouchableOpacity 
                style={[styles.methodButton, forecastMethod === 'moving' && styles.activeButton]}
                onPress={() => setForecastMethod('moving')}
              >
                <Text style={styles.buttonText}>Média Móvel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.methodButton, forecastMethod === 'seasonal' && styles.activeButton]}
                onPress={() => setForecastMethod('seasonal')}
              >
                <Text style={styles.buttonText}>Sazonal</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
        
        {/* Controles de visualização */}
        <View style={styles.viewControls}>
          <TouchableOpacity 
            style={[styles.viewButton, viewMode === 'chart' && styles.activeViewButton]}
            onPress={() => setViewMode('chart')}
          >
            <Icon name="bar-chart" type="font-awesome" size={16} color={viewMode === 'chart' ? '#fff' : '#0066CC'} />
            <Text style={[styles.viewButtonText, viewMode === 'chart' && styles.activeViewButtonText]}>Gráfico</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.viewButton, viewMode === 'table' && styles.activeViewButton]}
            onPress={() => setViewMode('table')}
          >
            <Icon name="table" type="font-awesome" size={16} color={viewMode === 'table' ? '#fff' : '#0066CC'} />
            <Text style={[styles.viewButtonText, viewMode === 'table' && styles.activeViewButtonText]}>Tabela</Text>
          </TouchableOpacity>
        </View>
      </View>
      
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0066cc" />
          <Text style={styles.loadingText}>Carregando previsões...</Text>
        </View>
      ) : (
        <View style={styles.contentContainer}>
          {viewMode === 'chart' ? renderChart() : renderTable()}
        </View>
      )}
      
      {/* Exportação de PDF */}
      <View style={styles.exportContainer}>
        <PDFReportExporter 
          data={Object.values(forecastData).flat()}
          productName={selectedProducts.length > 1 
            ? `${selectedProducts.length} produtos` 
            : productList.find(p => p.id === selectedProducts[0])?.label || 'Produto'}
          reportType="forecast"
          chartImageUri={chartImageUri}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#0066CC',
    padding: 15,
    alignItems: 'center',
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  controlsContainer: {
    backgroundColor: '#fff',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  dropdownContainer: {
    marginBottom: 15,
    zIndex: 1000,
  },
  dropdownLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  dropdown: {
    borderColor: '#ddd',
  },
  dropdownList: {
    borderColor: '#ddd',
  },
  forecastControls: {
    marginTop: 10,
  },
  controlGroup: {
    marginBottom: 10,
  },
  controlLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  buttonGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  periodButton: {
    backgroundColor: '#f0f0f0',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 5,
    flex: 1,
    marginHorizontal: 2,
    alignItems: 'center',
  },
  methodButton: {
    backgroundColor: '#f0f0f0',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 5,
    flex: 1,
    marginHorizontal: 2,
    alignItems: 'center',
  },
  activeButton: {
    backgroundColor: '#0066CC',
  },
  buttonText: {
    fontSize: 12,
    color: '#333',
  },
  activeButtonText: {
    color: '#fff',
  },
  viewControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 15,
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
    marginHorizontal: 5,
  },
  activeViewButton: {
    backgroundColor: '#0066CC',
  },
  viewButtonText: {
    fontSize: 14,
    color: '#0066CC',
    marginLeft: 5,
  },
  activeViewButtonText: {
    color: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  contentContainer: {
    flex: 1,
    padding: 10,
  },
  messageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  messageText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  chartContainer: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  legendContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 15,
    marginBottom: 5,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 5,
  },
  legendText: {
    fontSize: 12,
    color: '#666',
  },
  tableContainer: {
    flex: 1,
  },
  productCard: {
    borderRadius: 10,
    marginBottom: 10,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f0f0f0',
    paddingVertical: 8,
    paddingHorizontal: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  tableHeaderCell: {
    fontWeight: 'bold',
    fontSize: 14,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  evenRow: {
    backgroundColor: '#fff',
  },
  oddRow: {
    backgroundColor: '#f9f9f9',
  },
  tableCell: {
    fontSize: 14,
  },
  moreDataText: {
    textAlign: 'center',
    color: '#666',
    fontSize: 12,
    marginTop: 10,
  },
  exportContainer: {
    padding: 15,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#ddd',
  },
});

export default MultiProductForecastView;