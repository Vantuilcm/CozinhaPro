/**
 * Navegador para o módulo de Análise de Dados
 * 
 * Este arquivo configura as rotas de navegação para o sistema de análise
 * de dados e previsão de demanda do Cozinha Pro.
 * Inclui novas funcionalidades como previsão de múltiplos produtos e
 * análise de fatores externos.
 */

import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';

// Importar telas
import AnalyticsScreen from '../screens/AnalyticsScreen';
import AdvancedAnalyticsView from '../components/Analytics/AdvancedAnalyticsView';
import SalesTrendAnalysis from '../components/Analytics/SalesTrendAnalysis';
import DemandForecastChart from '../components/Analytics/DemandForecastChart';
import ProductCorrelationView from '../components/Analytics/ProductCorrelationView';
import MultiProductForecastView from '../components/Analytics/MultiProductForecastView';
import ExternalFactorsAnalysisView from '../components/Analytics/ExternalFactorsAnalysisView';
import PDFReportExporter from '../components/Analytics/PDFReportExporter';

// Criar navegador de pilha
const Stack = createStackNavigator();

const AnalyticsNavigator = () => {
  return (
    <Stack.Navigator
      initialRouteName="AnalyticsHome"
      screenOptions={{
        headerStyle: {
          backgroundColor: '#0066CC',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    >
      <Stack.Screen 
        name="AnalyticsHome" 
        component={AnalyticsScreen} 
        options={{
          title: 'Análise de Dados',
        }}
      />
      
      <Stack.Screen 
        name="AdvancedAnalytics" 
        component={AdvancedAnalyticsView} 
        options={({ route }) => ({
          title: route.params?.productName 
            ? `Análise: ${route.params.productName}` 
            : 'Análise Avançada',
        })}
      />
      
      <Stack.Screen 
        name="SalesTrends" 
        component={SalesTrendAnalysisScreen} 
        options={{
          title: 'Tendências de Vendas',
        }}
      />
      
      <Stack.Screen 
        name="DemandForecast" 
        component={DemandForecastScreen} 
        options={({ route }) => ({
          title: route.params?.productName 
            ? `Previsão: ${route.params.productName}` 
            : 'Previsão de Demanda',
        })}
      />
      
      <Stack.Screen 
        name="ProductCorrelation" 
        component={ProductCorrelationScreen} 
        options={({ route }) => ({
          title: route.params?.productName 
            ? `Correlações: ${route.params.productName}` 
            : 'Correlações de Produtos',
        })}
      />
      
      <Stack.Screen 
        name="AnomalyDetection" 
        component={AnomalyDetectionScreen} 
        options={{
          title: 'Detecção de Anomalias',
        }}
      />
      
      <Stack.Screen 
        name="MultiProductForecast" 
        component={MultiProductForecastScreen} 
        options={{
          title: 'Previsão Múltipla',
        }}
      />
      
      <Stack.Screen 
        name="ExternalFactorsAnalysis" 
        component={ExternalFactorsAnalysisScreen} 
        options={{
          title: 'Análise de Fatores Externos',
        }}
      />
    </Stack.Navigator>
  );
};

// Telas auxiliares para componentes individuais
const SalesTrendAnalysisScreen = ({ route }) => {
  const { productId, productName, data } = route.params || {};
  return (
    <SalesTrendAnalysis 
      productId={productId}
      productName={productName}
      data={data}
    />
  );
};

const DemandForecastScreen = ({ route }) => {
  const { productId, productName, data } = route.params || {};
  return (
    <DemandForecastChart 
      productId={productId}
      productName={productName}
      data={data}
    />
  );
};

const ProductCorrelationScreen = ({ route }) => {
  const { productId, productName, data } = route.params || {};
  return (
    <ProductCorrelationView 
      productId={productId}
      productName={productName}
      data={data}
    />
  );
};

// Tela de detecção de anomalias
const AnomalyDetectionScreen = ({ route, navigation }) => {
  // Esta tela seria implementada como um componente separado
  // Por enquanto, usamos um wrapper simples que redireciona para a análise avançada
  React.useEffect(() => {
    navigation.replace('AdvancedAnalytics', { 
      showAnomaliesTab: true,
      ...route.params
    });
  }, []);
  
  return null;
};

// Tela de previsão para múltiplos produtos
const MultiProductForecastScreen = ({ route, navigation }) => {
  return (
    <MultiProductForecastView 
      route={route}
      navigation={navigation}
    />
  );
};

// Tela de análise de fatores externos
const ExternalFactorsAnalysisScreen = ({ route, navigation }) => {
  const { productId, productName } = route.params || {};
  
  return (
    <ExternalFactorsAnalysisView 
      route={route}
      navigation={navigation}
      productId={productId}
      productName={productName}
    />
  );
};

export default AnalyticsNavigator;