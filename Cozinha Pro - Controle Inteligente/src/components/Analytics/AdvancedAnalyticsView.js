/**
 * Componente principal para visualização de análises avançadas e previsões
 * 
 * Este componente exibe dashboards interativos com análises de tendências,
 * previsões de demanda e correlações de produtos.
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Card, Button, Icon } from 'react-native-elements';
import { Dimensions } from 'react-native';
import DropDownPicker from 'react-native-dropdown-picker';
import ResponsiveChartView from './ResponsiveChartView';

// Importar serviços de análise
import analyticsService from '../../services/analytics/analyticsService';

// Importar componentes de análise
import DemandForecastChart from './DemandForecastChart';
import ProductCorrelationView from './ProductCorrelationView';
import SalesTrendAnalysis from './SalesTrendAnalysis';

const screenWidth = Dimensions.get('window').width;

const AdvancedAnalyticsView = ({ navigation }) => {
  // Estados para controle de dados e UI
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [productList, setProductList] = useState([]);
  const [forecastData, setForecastData] = useState(null);
  const [trendData, setTrendData] = useState(null);
  const [correlationData, setCorrelationData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('forecast');
  const [forecastDays, setForecastDays] = useState(30);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [forecastMethod, setForecastMethod] = useState('seasonal');
  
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
        
        // Se houver produtos, selecionar o primeiro por padrão
        if (products.length > 0) {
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
      loadAnalyticsData();
    }
  }, [selectedProduct, forecastDays, forecastMethod]);
  
  // Função para carregar todos os dados de análise
  const loadAnalyticsData = async () => {
    setIsLoading(true);
    try {
      // Carregar dados históricos
      const historicalData = await analyticsService.getProductHistoricalData(selectedProduct, 90);
      
      // Gerar previsão com base no método selecionado
      let forecast;
      if (forecastMethod === 'moving') {
        forecast = analyticsService.movingAverageForecasting(historicalData, 7, forecastDays);
      } else {
        forecast = analyticsService.seasonalForecastingARIMA(historicalData, forecastDays);
      }
      
      // Combinar dados históricos e previsão para visualização
      const combinedData = [...historicalData, ...forecast];
      setForecastData(combinedData);
      
      // Carregar tendências de vendas
      const trends = await analyticsService.analyzeSalesTrends(selectedProduct, 180, 'week');
      setTrendData(trends);
      
      // Carregar correlações de produtos
      const correlations = await analyticsService.analyzeProductCorrelations(selectedProduct, 90);
      setCorrelationData(correlations);
    } catch (error) {
      console.error('Erro ao carregar dados de análise:', error);
      // Implementar tratamento de erro adequado
    } finally {
      setIsLoading(false);
    }
  };
  
  // Renderizar conteúdo com base na aba ativa
  const renderContent = () => {
    if (isLoading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0066cc" />
          <Text style={styles.loadingText}>Carregando análises...</Text>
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
    
    switch (activeTab) {
      case 'forecast':
        return (
          <DemandForecastChart 
            data={forecastData} 
            productName={productList.find(p => p.id === selectedProduct)?.label || 'Produto'}
          />
        );
      case 'trends':
        return (
          <SalesTrendAnalysis 
            data={trendData} 
            productName={productList.find(p => p.id === selectedProduct)?.label || 'Produto'}
          />
        );
      case 'correlations':
        return (
          <ProductCorrelationView 
            data={correlationData} 
            productName={productList.find(p => p.id === selectedProduct)?.label || 'Produto'}
          />
        );
      default:
        return null;
    }
  };
  
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Análise Avançada de Dados</Text>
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
        
        {/* Controles de previsão (visíveis apenas na aba de previsão) */}
        {activeTab === 'forecast' && (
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
        )}
      </View>
      
      {/* Abas de navegação */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'forecast' && styles.activeTab]}
          onPress={() => setActiveTab('forecast')}
        >
          <Icon name="trending-up" type="material" size={20} color={activeTab === 'forecast' ? '#0066cc' : '#666'} />
          <Text style={[styles.tabText, activeTab === 'forecast' && styles.activeTabText]}>Previsão</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'trends' && styles.activeTab]}
          onPress={() => setActiveTab('trends')}
        >
          <Icon name="show-chart" type="material" size={20} color={activeTab === 'trends' ? '#0066cc' : '#666'} />
          <Text style={[styles.tabText, activeTab === 'trends' && styles.activeTabText]}>Tendências</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'correlations' && styles.activeTab]}
          onPress={() => setActiveTab('correlations')}
        >
          <Icon name="bubble-chart" type="material" size={20} color={activeTab === 'correlations' ? '#0066cc' : '#666'} />
          <Text style={[styles.tabText, activeTab === 'correlations' && styles.activeTabText]}>Correlações</Text>
        </TouchableOpacity>
      </View>
      
      {/* Conteúdo principal */}
      <ScrollView style={styles.contentContainer}>
        {renderContent()}
      </ScrollView>
      
      {/* Botão de atualização */}
      <TouchableOpacity 
        style={styles.refreshButton}
        onPress={loadAnalyticsData}
        disabled={isLoading}
      >
        <Icon name="refresh" type="material" size={24} color="#fff" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#0066cc',
    padding: 16,
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  controlsContainer: {
    backgroundColor: '#fff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  dropdownContainer: {
    marginBottom: 12,
  },
  dropdownLabel: {
    fontSize: 16,
    marginBottom: 8,
    color: '#333',
  },
  dropdown: {
    borderColor: '#ccc',
    height: 40,
  },
  dropdownList: {
    borderColor: '#ccc',
  },
  forecastControls: {
    marginTop: 12,
  },
  controlGroup: {
    marginBottom: 12,
  },
  controlLabel: {
    fontSize: 16,
    marginBottom: 8,
    color: '#333',
  },
  buttonGroup: {
    flexDirection: 'row',
  },
  periodButton: {
    backgroundColor: '#eee',
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginRight: 8,
    borderRadius: 4,
  },
  methodButton: {
    backgroundColor: '#eee',
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginRight: 8,
    borderRadius: 4,
  },
  activeButton: {
    backgroundColor: '#0066cc',
  },
  buttonText: {
    color: '#333',
    fontWeight: '500',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#0066cc',
  },
  tabText: {
    marginLeft: 4,
    color: '#666',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#0066cc',
  },
  contentContainer: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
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
  refreshButton: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: '#0066cc',
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
});

export default AdvancedAnalyticsView;