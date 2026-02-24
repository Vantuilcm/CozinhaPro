/**
 * Tela principal de Análise de Dados
 * 
 * Esta tela serve como ponto de entrada para o sistema de análise de dados
 * e previsão de demanda do Cozinha Pro.
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator, Text } from 'react-native';
import { Card, Button, Icon, ListItem } from 'react-native-elements';
import { SafeAreaView } from 'react-native-safe-area-context';

// Importar componentes de análise
import AdvancedAnalyticsView from '../components/Analytics/AdvancedAnalyticsView';

// Importar serviços
import analyticsService from '../services/analytics';

const AnalyticsScreen = ({ navigation }) => {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Carregar lista de produtos ao iniciar
  useEffect(() => {
    const loadProducts = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        // Obter produtos do Firestore (implementação simplificada)
        const productsRef = collection(db, 'products');
        const querySnapshot = await getDocs(productsRef);
        
        const productsList = [];
        querySnapshot.forEach((doc) => {
          productsList.push({
            id: doc.id,
            name: doc.data().name,
            category: doc.data().category || 'Sem categoria',
            ...doc.data()
          });
        });
        
        setProducts(productsList);
      } catch (err) {
        console.error('Erro ao carregar produtos:', err);
        setError('Falha ao carregar lista de produtos. ' + err.message);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadProducts();
  }, []);
  
  // Agrupar produtos por categoria
  const groupedProducts = products.reduce((groups, product) => {
    const category = product.category;
    if (!groups[category]) {
      groups[category] = [];
    }
    groups[category].push(product);
    return groups;
  }, {});
  
  // Renderizar indicador de carregamento
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0066CC" />
        <Text style={styles.loadingText}>Carregando produtos...</Text>
      </View>
    );
  }
  
  // Renderizar mensagem de erro
  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error}</Text>
        <Button 
          title="Tentar Novamente" 
          onPress={() => navigation.replace('Analytics')} 
          buttonStyle={styles.retryButton}
        />
      </View>
    );
  }
  
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <Card containerStyle={styles.headerCard}>
          <Card.Title h4>Análise de Dados e Previsões</Card.Title>
          <Card.Divider />
          <Text style={styles.headerText}>
            Selecione um produto para visualizar análises detalhadas, previsões de demanda e recomendações.
          </Text>
          
          <View style={styles.quickActionsContainer}>
            <Button
              title="Análise Geral"
              icon={<Icon name="analytics" type="material" color="#fff" size={16} style={styles.buttonIcon} />}
              buttonStyle={[styles.actionButton, { backgroundColor: '#3498db' }]}
              onPress={() => navigation.navigate('AdvancedAnalytics')}
            />
            
            <Button
              title="Tendências"
              icon={<Icon name="trending-up" type="material" color="#fff" size={16} style={styles.buttonIcon} />}
              buttonStyle={[styles.actionButton, { backgroundColor: '#2ecc71' }]}
              onPress={() => navigation.navigate('SalesTrends')}
            />
            
            <Button
              title="Anomalias"
              icon={<Icon name="warning" type="material" color="#fff" size={16} style={styles.buttonIcon} />}
              buttonStyle={[styles.actionButton, { backgroundColor: '#e74c3c' }]}
              onPress={() => navigation.navigate('AnomalyDetection')}
            />
          </View>
          
          <View style={styles.quickActionsContainer}>
            <Button
              title="Multi-Produtos"
              icon={<Icon name="compare" type="material" color="#fff" size={16} style={styles.buttonIcon} />}
              buttonStyle={[styles.actionButton, { backgroundColor: '#9b59b6' }]}
              onPress={() => navigation.navigate('MultiProductForecast')}
            />
            
            <Button
              title="Fatores Externos"
              icon={<Icon name="cloud" type="material" color="#fff" size={16} style={styles.buttonIcon} />}
              buttonStyle={[styles.actionButton, { backgroundColor: '#f39c12' }]}
              onPress={() => navigation.navigate('ExternalFactorsAnalysis')}
            />
            
            <Button
              title="Exportar PDF"
              icon={<Icon name="file-download" type="material" color="#fff" size={16} style={styles.buttonIcon} />}
              buttonStyle={[styles.actionButton, { backgroundColor: '#16a085' }]}
              onPress={() => {
                // Navegar para análise avançada com flag para mostrar opções de exportação
                navigation.navigate('AdvancedAnalytics', { showExportOptions: true });
              }}
            />
          </View>
        </Card>
        
        {/* Lista de produtos agrupados por categoria */}
        {Object.keys(groupedProducts).map((category) => (
          <Card key={category} containerStyle={styles.categoryCard}>
            <Card.Title>{category}</Card.Title>
            <Card.Divider />
            
            {groupedProducts[category].map((product) => (
              <ListItem 
                key={product.id} 
                bottomDivider
                onPress={() => navigation.navigate('AdvancedAnalytics', { 
                  productId: product.id,
                  productName: product.name 
                })}
              >
                <Icon name="shopping-basket" type="material" />
                <ListItem.Content>
                  <ListItem.Title>{product.name}</ListItem.Title>
                  <ListItem.Subtitle>
                    {product.description ? product.description.substring(0, 50) + '...' : 'Sem descrição'}
                  </ListItem.Subtitle>
                </ListItem.Content>
                <ListItem.Chevron />
              </ListItem>
            ))}
          </Card>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    color: 'red',
    fontSize: 16,
    marginBottom: 20,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#0066CC',
    paddingHorizontal: 30,
  },
  headerCard: {
    borderRadius: 10,
    marginBottom: 16,
  },
  headerText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 16,
    textAlign: 'center',
  },
  quickActionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
  },
  actionButton: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 8,
  },
  buttonIcon: {
    marginRight: 8,
  },
  categoryCard: {
    borderRadius: 10,
    marginBottom: 16,
  },
});

export default AnalyticsScreen;