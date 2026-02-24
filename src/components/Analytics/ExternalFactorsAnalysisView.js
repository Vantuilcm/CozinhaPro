/**
 * Componente para análise de impacto de fatores externos
 * 
 * Este componente permite analisar como fatores externos como clima,
 * feriados e eventos especiais afetam a demanda de produtos.
 */

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Dimensions, TouchableOpacity } from 'react-native';
import { Card, Button, Icon, Divider } from 'react-native-elements';
import { BarChart, LineChart } from 'react-native-chart-kit';
import DropDownPicker from 'react-native-dropdown-picker';
import { captureRef } from 'react-native-view-shot';

// Importar componentes
import PDFReportExporter from './PDFReportExporter';

// Importar serviços
import analyticsService from '../../services/analytics/analyticsService';

const screenWidth = Dimensions.get('window').width;

const ExternalFactorsAnalysisView = ({ navigation, route, productId: propProductId, productName: propProductName }) => {
  // Estados para controle de dados e UI
  const [selectedProduct, setSelectedProduct] = useState(propProductId || null);
  const [productList, setProductList] = useState([]);
  const [externalFactorsData, setExternalFactorsData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [chartImageUri, setChartImageUri] = useState(null);
  const [activeFactorType, setActiveFactorType] = useState('weather'); // 'weather', 'holidays', 'events'
  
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
        
        // Se houver produto pré-selecionado na rota ou nas props, usá-lo
        const routeProductId = route?.params?.productId;
        if (routeProductId || propProductId) {
          setSelectedProduct(routeProductId || propProductId);
        }
        // Caso contrário, selecionar o primeiro produto por padrão (se disponível)
        else if (products.length > 0) {
          setSelectedProduct(products[0].id);
        }
      } catch (error) {
        console.error('Erro ao carregar produtos:', error);
        // Implementar tratamento de erro adequado
      }
    };
    
    loadProducts();
  }, []);
  
  // Carregar dados quando um produto é selecionado
  useEffect(() => {
    if (selectedProduct) {
      loadExternalFactorsData();
    }
  }, [selectedProduct, activeFactorType]);
  
  // Função para carregar dados de fatores externos
  const loadExternalFactorsData = async () => {
    if (!selectedProduct) return;
    
    setIsLoading(true);
    try {
      // Dados simulados para demonstração
      // Em produção, estes dados viriam de APIs externas ou do banco de dados
      const weatherData = generateMockWeatherData();
      const holidaysData = generateMockHolidaysData();
      const eventsData = generateMockEventsData();
      
      // Analisar impacto dos fatores externos usando o serviço de análise
      const externalFactors = {
        weather: weatherData,
        holidays: holidaysData,
        events: eventsData
      };
      
      const analysis = await analyticsService.analyzeExternalFactors(
        selectedProduct,
        externalFactors
      );
      
      setExternalFactorsData(analysis);
    } catch (error) {
      console.error('Erro ao carregar análise de fatores externos:', error);
      // Implementar tratamento de erro adequado
    } finally {
      setIsLoading(false);
    }
  };
  
  // Gerar dados simulados de clima para demonstração
  const generateMockWeatherData = () => {
    const today = new Date();
    const weatherData = [];
    
    for (let i = 0; i < 90; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      
      weatherData.push({
        date: date.toISOString().split('T')[0],
        temperature: Math.round(15 + 15 * Math.sin(i / 30 * Math.PI) + Math.random() * 5), // 10-35°C com variação sazonal
        precipitation: Math.random() > 0.7 ? Math.random() * 25 : 0, // 70% de chance de não chover
        humidity: Math.round(50 + 30 * Math.random()), // 50-80%
        windSpeed: Math.round(5 + 15 * Math.random()) // 5-20 km/h
      });
    }
    
    return weatherData.reverse(); // Ordenar do mais antigo para o mais recente
  };
  
  // Gerar dados simulados de feriados para demonstração
  const generateMockHolidaysData = () => {
    return [
      { date: '2023-01-01', name: 'Ano Novo', type: 'national' },
      { date: '2023-02-20', name: 'Carnaval', type: 'national' },
      { date: '2023-02-21', name: 'Carnaval', type: 'national' },
      { date: '2023-04-07', name: 'Sexta-feira Santa', type: 'national' },
      { date: '2023-04-21', name: 'Tiradentes', type: 'national' },
      { date: '2023-05-01', name: 'Dia do Trabalho', type: 'national' },
      { date: '2023-06-08', name: 'Corpus Christi', type: 'national' },
      { date: '2023-09-07', name: 'Independência', type: 'national' },
      { date: '2023-10-12', name: 'Nossa Senhora Aparecida', type: 'national' },
      { date: '2023-11-02', name: 'Finados', type: 'national' },
      { date: '2023-11-15', name: 'Proclamação da República', type: 'national' },
      { date: '2023-12-25', name: 'Natal', type: 'national' }
    ];
  };
  
  // Gerar dados simulados de eventos para demonstração
  const generateMockEventsData = () => {
    return [
      { date: '2023-03-15', name: 'Festival Gastronômico', type: 'local', impact: 'high' },
      { date: '2023-05-12', name: 'Feira de Negócios', type: 'local', impact: 'medium' },
      { date: '2023-07-20', name: 'Evento Corporativo', type: 'local', impact: 'medium' },
      { date: '2023-08-05', name: 'Festival de Inverno', type: 'local', impact: 'high' },
      { date: '2023-10-25', name: 'Convenção Anual', type: 'local', impact: 'high' },
      { date: '2023-12-10', name: 'Feira de Fim de Ano', type: 'local', impact: 'high' }
    ];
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
  
  // Renderizar gráfico de impacto do clima
  const renderWeatherImpactChart = () => {
    if (!externalFactorsData || !externalFactorsData.weatherImpact) {
      return (
        <View style={styles.messageContainer}>
          <Text style={styles.messageText}>Dados de clima não disponíveis</Text>
        </View>
      );
    }
    
    const impact = externalFactorsData.weatherImpact;
    
    // Preparar dados para o gráfico
    const data = {
      labels: ['Baixa', 'Média', 'Alta'],
      datasets: [
        {
          data: [
            impact.temperature.low * 100,
            impact.temperature.medium * 100,
            impact.temperature.high * 100
          ],
          color: (opacity = 1) => `rgba(255, 99, 132, ${opacity})`,
          strokeWidth: 2
        }
      ]
    };
    
    return (
      <View ref={chartRef} style={styles.chartContainer}>
        <Text style={styles.chartTitle}>Impacto da Temperatura nas Vendas (%)</Text>
        
        <BarChart
          data={data}
          width={screenWidth - 40}
          height={220}
          chartConfig={{
            backgroundColor: '#ffffff',
            backgroundGradientFrom: '#ffffff',
            backgroundGradientTo: '#ffffff',
            decimalPlaces: 1,
            color: (opacity = 1) => `rgba(0, 102, 204, ${opacity})`,
            labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
            style: {
              borderRadius: 16,
            },
            barPercentage: 0.7,
          }}
          style={styles.chart}
          fromZero
          showValuesOnTopOfBars
        />
        
        <Text style={styles.impactSummary}>
          Impacto geral do clima: {(impact.overall * 100).toFixed(1)}%
        </Text>
        
        <View style={styles.impactDetails}>
          <Text style={styles.impactDetailTitle}>Análise Detalhada:</Text>
          <Text style={styles.impactDetailText}>
            • Temperatura baixa: {(impact.temperature.low * 100).toFixed(1)}% nas vendas
          </Text>
          <Text style={styles.impactDetailText}>
            • Temperatura média: {(impact.temperature.medium * 100).toFixed(1)}% nas vendas
          </Text>
          <Text style={styles.impactDetailText}>
            • Temperatura alta: {(impact.temperature.high * 100).toFixed(1)}% nas vendas
          </Text>
        </View>
      </View>
    );
  };
  
  // Renderizar gráfico de impacto de feriados
  const renderHolidayImpactChart = () => {
    if (!externalFactorsData || !externalFactorsData.holidayImpact) {
      return (
        <View style={styles.messageContainer}>
          <Text style={styles.messageText}>Dados de feriados não disponíveis</Text>
        </View>
      );
    }
    
    const impact = externalFactorsData.holidayImpact;
    
    // Preparar dados para o gráfico
    const data = {
      labels: ['Antes', 'Durante', 'Após'],
      datasets: [
        {
          data: [
            impact.beforeHoliday * 100,
            impact.duringHoliday * 100,
            impact.afterHoliday * 100
          ],
          color: (opacity = 1) => `rgba(54, 162, 235, ${opacity})`,
          strokeWidth: 2
        }
      ]
    };
    
    return (
      <View ref={chartRef} style={styles.chartContainer}>
        <Text style={styles.chartTitle}>Impacto de Feriados nas Vendas (%)</Text>
        
        <BarChart
          data={data}
          width={screenWidth - 40}
          height={220}
          chartConfig={{
            backgroundColor: '#ffffff',
            backgroundGradientFrom: '#ffffff',
            backgroundGradientTo: '#ffffff',
            decimalPlaces: 1,
            color: (opacity = 1) => `rgba(0, 102, 204, ${opacity})`,
            labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
            style: {
              borderRadius: 16,
            },
            barPercentage: 0.7,
          }}
          style={styles.chart}
          fromZero
          showValuesOnTopOfBars
        />
        
        <Text style={styles.impactSummary}>
          Impacto geral dos feriados: {(impact.overall * 100).toFixed(1)}%
        </Text>
        
        <View style={styles.impactDetails}>
          <Text style={styles.impactDetailTitle}>Análise Detalhada:</Text>
          <Text style={styles.impactDetailText}>
            • 3 dias antes do feriado: {(impact.beforeHoliday * 100).toFixed(1)}% nas vendas
          </Text>
          <Text style={styles.impactDetailText}>
            • Durante o feriado: {(impact.duringHoliday * 100).toFixed(1)}% nas vendas
          </Text>
          <Text style={styles.impactDetailText}>
            • 3 dias após o feriado: {(impact.afterHoliday * 100).toFixed(1)}% nas vendas
          </Text>
        </View>
      </View>
    );
  };
  
  // Renderizar gráfico de impacto de eventos
  const renderEventImpactChart = () => {
    if (!externalFactorsData || !externalFactorsData.eventImpact) {
      return (
        <View style={styles.messageContainer}>
          <Text style={styles.messageText}>Dados de eventos não disponíveis</Text>
        </View>
      );
    }
    
    const impact = externalFactorsData.eventImpact;
    
    // Preparar dados para o gráfico
    const data = {
      labels: ['Antes', 'Durante', 'Após'],
      datasets: [
        {
          data: [
            impact.beforeEvent * 100,
            impact.duringEvent * 100,
            impact.afterEvent * 100
          ],
          color: (opacity = 1) => `rgba(255, 206, 86, ${opacity})`,
          strokeWidth: 2
        }
      ]
    };
    
    return (
      <View ref={chartRef} style={styles.chartContainer}>
        <Text style={styles.chartTitle}>Impacto de Eventos nas Vendas (%)</Text>
        
        <BarChart
          data={data}
          width={screenWidth - 40}
          height={220}
          chartConfig={{
            backgroundColor: '#ffffff',
            backgroundGradientFrom: '#ffffff',
            backgroundGradientTo: '#ffffff',
            decimalPlaces: 1,
            color: (opacity = 1) => `rgba(0, 102, 204, ${opacity})`,
            labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
            style: {
              borderRadius: 16,
            },
            barPercentage: 0.7,
          }}
          style={styles.chart}
          fromZero
          showValuesOnTopOfBars
        />
        
        <Text style={styles.impactSummary}>
          Impacto geral dos eventos: {(impact.overall * 100).toFixed(1)}%
        </Text>
        
        <View style={styles.impactDetails}>
          <Text style={styles.impactDetailTitle}>Análise Detalhada:</Text>
          <Text style={styles.impactDetailText}>
            • Antes do evento: {(impact.beforeEvent * 100).toFixed(1)}% nas vendas
          </Text>
          <Text style={styles.impactDetailText}>
            • Durante o evento: {(impact.duringEvent * 100).toFixed(1)}% nas vendas
          </Text>
          <Text style={styles.impactDetailText}>
            • Após o evento: {(impact.afterEvent * 100).toFixed(1)}% nas vendas
          </Text>
        </View>
      </View>
    );
  };
  
  // Renderizar gráfico de impacto combinado
  const renderCombinedImpactChart = () => {
    if (!externalFactorsData || !externalFactorsData.combinedImpact) {
      return (
        <View style={styles.messageContainer}>
          <Text style={styles.messageText}>Dados de impacto combinado não disponíveis</Text>
        </View>
      );
    }
    
    const impact = externalFactorsData.combinedImpact;
    
    // Preparar dados para o gráfico
    const data = {
      labels: impact.factors.map(f => f.name),
      datasets: [
        {
          data: impact.factors.map(f => f.impact * 100),
          color: (opacity = 1) => `rgba(75, 192, 192, ${opacity})`,
          strokeWidth: 2
        }
      ]
    };
    
    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>Impacto Combinado de Fatores Externos (%)</Text>
        
        <BarChart
          data={data}
          width={screenWidth - 40}
          height={220}
          chartConfig={{
            backgroundColor: '#ffffff',
            backgroundGradientFrom: '#ffffff',
            backgroundGradientTo: '#ffffff',
            decimalPlaces: 1,
            color: (opacity = 1) => `rgba(0, 102, 204, ${opacity})`,
            labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
            style: {
              borderRadius: 16,
            },
            barPercentage: 0.7,
          }}
          style={styles.chart}
          fromZero
          showValuesOnTopOfBars
        />
        
        <Text style={styles.impactSummary}>
          Impacto geral combinado: {(impact.overall * 100).toFixed(1)}%
        </Text>
        
        <View style={styles.impactDetails}>
          <Text style={styles.impactDetailTitle}>Recomendações:</Text>
          <Text style={styles.impactDetailText}>
            • Ajuste o estoque considerando o impacto de {impact.factors[0].name.toLowerCase()} ({(impact.factors[0].impact * 100).toFixed(1)}%)
          </Text>
          <Text style={styles.impactDetailText}>
            • Planeje promoções durante {impact.factors[1].name.toLowerCase()} para maximizar vendas
          </Text>
          <Text style={styles.impactDetailText}>
            • Monitore o impacto de {impact.factors[2].name.toLowerCase()} para ajustes futuros
          </Text>
        </View>
      </View>
    );
  };
  
  // Renderizar conteúdo com base no tipo de fator selecionado
  const renderContent = () => {
    if (isLoading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0066cc" />
          <Text style={styles.loadingText}>Carregando análise...</Text>
        </View>
      );
    }
    
    if (!selectedProduct) {
      return (
        <View style={styles.messageContainer}>
          <Text style={styles.messageText}>Selecione um produto para visualizar análises</Text>
        </View>
      );
    }
    
    switch (activeFactorType) {
      case 'weather':
        return renderWeatherImpactChart();
      case 'holidays':
        return renderHolidayImpactChart();
      case 'events':
        return renderEventImpactChart();
      case 'combined':
        return renderCombinedImpactChart();
      default:
        return renderWeatherImpactChart();
    }
  };
  
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Análise de Fatores Externos</Text>
      </View>
      
      <View style={styles.controlsContainer}>
        {/* Seletor de produto */}
        <View style={styles.dropdownContainer}>
          <Text style={styles.dropdownLabel}>Produto:</Text>
          <DropDownPicker
            open={dropdownOpen}
            value={selectedProduct}
            items={productList}
            setOpen={setDropdownOpen}
            setValue={setSelectedProduct}
            setItems={setProductList}
            placeholder="Selecione um produto"
            style={styles.dropdown}
            dropDownContainerStyle={styles.dropdownList}
          />
        </View>
        
        {/* Seletor de tipo de fator */}
        <View style={styles.factorTypeContainer}>
          <TouchableOpacity 
            style={[styles.factorTypeButton, activeFactorType === 'weather' && styles.activeFactorButton]}
            onPress={() => setActiveFactorType('weather')}
          >
            <Icon name="cloud" type="font-awesome" size={16} color={activeFactorType === 'weather' ? '#fff' : '#0066CC'} />
            <Text style={[styles.factorTypeText, activeFactorType === 'weather' && styles.activeFactorText]}>Clima</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.factorTypeButton, activeFactorType === 'holidays' && styles.activeFactorButton]}
            onPress={() => setActiveFactorType('holidays')}
          >
            <Icon name="calendar" type="font-awesome" size={16} color={activeFactorType === 'holidays' ? '#fff' : '#0066CC'} />
            <Text style={[styles.factorTypeText, activeFactorType === 'holidays' && styles.activeFactorText]}>Feriados</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.factorTypeButton, activeFactorType === 'events' && styles.activeFactorButton]}
            onPress={() => setActiveFactorType('events')}
          >
            <Icon name="ticket" type="font-awesome" size={16} color={activeFactorType === 'events' ? '#fff' : '#0066CC'} />
            <Text style={[styles.factorTypeText, activeFactorType === 'events' && styles.activeFactorText]}>Eventos</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.factorTypeButton, activeFactorType === 'combined' && styles.activeFactorButton]}
            onPress={() => setActiveFactorType('combined')}
          >
            <Icon name="pie-chart" type="font-awesome" size={16} color={activeFactorType === 'combined' ? '#fff' : '#0066CC'} />
            <Text style={[styles.factorTypeText, activeFactorType === 'combined' && styles.activeFactorText]}>Combinado</Text>
          </TouchableOpacity>
        </View>
      </View>
      
      <ScrollView style={styles.contentContainer}>
        {renderContent()}
        
        {/* Exportação de PDF */}
        {!isLoading && selectedProduct && externalFactorsData && (
          <View style={styles.exportContainer}>
            <PDFReportExporter 
              data={externalFactorsData[`${activeFactorType}Impact`] || externalFactorsData.combinedImpact}
              productName={productList.find(p => p.id === selectedProduct)?.label || 'Produto'}
              reportType="externalFactors"
              chartImageUri={chartImageUri}
            />
          </View>
        )}
      </ScrollView>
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
  factorTypeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  factorTypeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 20,
    flex: 1,
    marginHorizontal: 2,
    justifyContent: 'center',
  },
  activeFactorButton: {
    backgroundColor: '#0066CC',
  },
  factorTypeText: {
    fontSize: 12,
    color: '#0066CC',
    marginLeft: 5,
  },
  activeFactorText: {
    color: '#fff',
  },
  contentContainer: {
    flex: 1,
    padding: 10,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 50,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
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
  impactSummary: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 10,
    color: '#0066CC',
  },
  impactDetails: {
    marginTop: 15,
    padding: 10,
    backgroundColor: '#f9f9f9',
    borderRadius: 5,
    borderLeftWidth: 3,
    borderLeftColor: '#0066CC',
  },
  impactDetailTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  impactDetailText: {
    fontSize: 14,
    marginBottom: 3,
  },
  exportContainer: {
    padding: 15,
    backgroundColor: '#fff',
    borderRadius: 10,
    marginBottom: 20,
  },
});

export default ExternalFactorsAnalysisView;