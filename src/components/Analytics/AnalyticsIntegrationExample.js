/**
 * Exemplo de Integração dos Componentes de Análise com Serviços de Otimização
 * 
 * Este arquivo demonstra como integrar os componentes de visualização de análise
 * com os serviços de otimização do Firestore e processamento em lote para
 * melhorar o desempenho com grandes volumes de dados.
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { Card, Button } from 'react-native-elements';

// Importar componentes de análise
import {
  MultiProductForecastView,
  ExternalFactorsAnalysisView,
  PDFReportExporter
} from './index';

// Importar serviços de otimização
import {
  FirestoreOptimizationService,
  BatchProcessingService,
  analyticsService
} from '../../services/analytics';

const AnalyticsIntegrationExample = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [productData, setProductData] = useState([]);
  const [forecastData, setForecastData] = useState(null);
  const [externalFactorsData, setExternalFactorsData] = useState(null);
  
  // Exemplo de uso do FirestoreOptimizationService para carregar dados de produtos
  const loadProductData = async () => {
    setIsLoading(true);
    try {
      // Definir parâmetros de consulta otimizada
      const queryParams = {
        filters: [
          { field: 'active', operator: '==', value: true }
        ],
        orderBy: { field: 'name', direction: 'asc' }
      };
      
      // Usar o serviço de otimização para consulta paginada
      const result = await FirestoreOptimizationService.paginatedQuery(
        'products',
        queryParams,
        50 // tamanho da página
      );
      
      setProductData(result.data);
    } catch (error) {
      console.error('Erro ao carregar dados de produtos:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Exemplo de uso do BatchProcessingService para processar grandes volumes de dados
  const generateForecastForMultipleProducts = async () => {
    setIsLoading(true);
    try {
      // Definir parâmetros para processamento em lote
      const queryParams = {
        filters: [
          { field: 'category', operator: '==', value: 'principais' }
        ],
        orderBy: { field: 'salesVolume', direction: 'desc' }
      };
      
      // Função de processamento para cada lote
      const processFn = async (batch) => {
        // Processar cada item do lote
        const processedItems = await Promise.all(
          batch.map(async (product) => {
            // Gerar previsão para cada produto
            const forecast = await analyticsService.seasonalForecastingARIMA(
              product.id,
              30, // dias de previsão
              true // incluir fatores externos
            );
            
            return {
              productId: product.id,
              productName: product.name,
              forecast
            };
          })
        );
        
        return processedItems;
      };
      
      // Usar o serviço de processamento em lote
      const results = await BatchProcessingService.processBatch(
        'products',
        queryParams,
        10, // tamanho do lote
        processFn
      );
      
      setForecastData(results);
    } catch (error) {
      console.error('Erro ao gerar previsões em lote:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Exemplo de uso do FirestoreOptimizationService para análise de fatores externos
  const loadExternalFactorsData = async (productId) => {
    setIsLoading(true);
    try {
      // Usar consulta otimizada com cache
      const result = await FirestoreOptimizationService.queryWithCache(
        'externalFactors',
        {
          filters: [
            { field: 'productId', operator: '==', value: productId }
          ],
          orderBy: { field: 'date', direction: 'asc' }
        },
        60 * 60 * 1000 // cache por 1 hora
      );
      
      setExternalFactorsData(result);
    } catch (error) {
      console.error('Erro ao carregar dados de fatores externos:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Carregar dados ao iniciar o componente
  useEffect(() => {
    loadProductData();
  }, []);
  
  return (
    <ScrollView style={styles.container}>
      <Card>
        <Card.Title>Integração de Análises com Otimização de Consultas</Card.Title>
        <Card.Divider />
        <Text style={styles.description}>
          Este exemplo demonstra como integrar os componentes de visualização de análise
          com os serviços de otimização do Firestore e processamento em lote.
        </Text>
        
        {isLoading ? (
          <ActivityIndicator size="large" color="#0000ff" />
        ) : (
          <View>
            <Button
              title="Carregar Dados de Produtos"
              onPress={loadProductData}
              containerStyle={styles.buttonContainer}
            />
            
            <Button
              title="Gerar Previsões em Lote"
              onPress={generateForecastForMultipleProducts}
              containerStyle={styles.buttonContainer}
            />
            
            {productData.length > 0 && (
              <Button
                title="Analisar Fatores Externos"
                onPress={() => loadExternalFactorsData(productData[0].id)}
                containerStyle={styles.buttonContainer}
              />
            )}
          </View>
        )}
      </Card>
      
      {forecastData && (
        <Card>
          <Card.Title>Previsão de Múltiplos Produtos</Card.Title>
          <Card.Divider />
          <MultiProductForecastView data={forecastData} />
          
          <Button
            title="Exportar Relatório PDF"
            onPress={() => {
              // Integração com o componente de exportação de PDF
              PDFReportExporter.generateReport({
                title: 'Previsão de Demanda - Múltiplos Produtos',
                data: forecastData,
                type: 'multiProductForecast'
              });
            }}
            containerStyle={styles.buttonContainer}
          />
        </Card>
      )}
      
      {externalFactorsData && productData.length > 0 && (
        <Card>
          <Card.Title>Análise de Fatores Externos</Card.Title>
          <Card.Divider />
          <ExternalFactorsAnalysisView 
            productId={productData[0].id}
            productName={productData[0].name}
            data={externalFactorsData}
          />
        </Card>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 10,
  },
  description: {
    marginBottom: 15,
    textAlign: 'center',
  },
  buttonContainer: {
    marginVertical: 10,
  },
});

export default AnalyticsIntegrationExample;