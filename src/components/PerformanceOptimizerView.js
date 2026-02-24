import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Card, Title, Paragraph, Button, Switch, List, Divider, Text, Chip } from 'react-native-paper';
import { usePerformanceOptimizer } from '../hooks/usePerformanceOptimizer';
import { useTheme } from '../contexts/ThemeContext';

/**
 * Componente para gerenciar configurações de otimização de performance
 */
const PerformanceOptimizerView = () => {
  const { theme } = useTheme();
  const {
    isEnabled,
    config,
    analyzing,
    optimizing,
    analysisResult,
    updateConfig,
    toggleOptimization,
    analyzePerformance,
    applyRecommendedOptimizations
  } = usePerformanceOptimizer();
  
  const [activeTab, setActiveTab] = useState('status');
  
  const handleToggleSwitch = async (configKey) => {
    await updateConfig({ [configKey]: !config[configKey] });
  };
  
  const handleRunAnalysis = async () => {
    await analyzePerformance();
  };
  
  const handleApplyOptimizations = async () => {
    await applyRecommendedOptimizations();
  };
  
  const renderStatusTab = () => (
    <>
      <Card style={styles.card}>
        <Card.Content>
          <Title>Status da Otimização</Title>
          <View style={styles.switchContainer}>
            <Text>Otimização de Performance</Text>
            <Switch
              value={isEnabled}
              onValueChange={toggleOptimization}
              color={theme.colors.primary}
            />
          </View>
          
          <Paragraph style={styles.description}>
            Quando ativada, a otimização de performance aplica automaticamente técnicas para melhorar a velocidade e eficiência do aplicativo.
          </Paragraph>
          
          <View style={styles.optimizationStatus}>
            <Chip
              icon={isEnabled ? "check-circle" : "alert-circle"}
              style={{ backgroundColor: isEnabled ? '#DEFBE6' : '#FFF1F1' }}
            >
              {isEnabled ? 'Otimizações Ativas' : 'Otimizações Desativadas'}
            </Chip>
          </View>
        </Card.Content>
      </Card>
      
      <Card style={styles.card}>
        <Card.Content>
          <Title>Diagnóstico Rápido</Title>
          <Paragraph>
            Execute uma análise de performance para identificar áreas de otimização no aplicativo.
          </Paragraph>
          
          <Button
            mode="contained"
            icon="speed-high"
            onPress={handleRunAnalysis}
            loading={analyzing}
            disabled={analyzing}
            style={styles.actionButton}
          >
            {analyzing ? 'Analisando...' : 'Analisar Performance'}
          </Button>
          
          {analysisResult && (
            <View style={styles.analysisResults}>
              <Text style={styles.resultsTitle}>Resultados da Análise:</Text>
              
              <View style={styles.possibleImprovements}>
                <Text style={styles.improvementsTitle}>Possíveis Melhorias:</Text>
                <View style={styles.improvementItem}>
                  <Text>Redução de Memória:</Text>
                  <Text style={styles.improvementValue}>{analysisResult.possibleImprovements.memoryReduction}</Text>
                </View>
                <View style={styles.improvementItem}>
                  <Text>Velocidade de Renderização:</Text>
                  <Text style={styles.improvementValue}>{analysisResult.possibleImprovements.renderingSpeed}</Text>
                </View>
              </View>
              
              <Button
                mode="outlined"
                icon="auto-fix"
                onPress={handleApplyOptimizations}
                loading={optimizing}
                disabled={optimizing}
                style={styles.optimizeButton}
              >
                Aplicar Otimizações Recomendadas
              </Button>
            </View>
          )}
        </Card.Content>
      </Card>
    </>
  );
  
  const renderConfigTab = () => (
    <Card style={styles.card}>
      <Card.Content>
        <Title>Configurações de Otimização</Title>
        <Paragraph style={styles.description}>
          Configure quais otimizações você deseja ativar ou desativar.
        </Paragraph>
        
        <List.Section>
          <List.Item
            title="Cache de Imagens"
            description="Reduz o consumo de rede e melhora o tempo de carregamento"
            left={props => <List.Icon {...props} icon="image" />}
            right={() => (
              <Switch
                value={config.imageCachingEnabled}
                onValueChange={() => handleToggleSwitch('imageCachingEnabled')}
                disabled={!isEnabled}
              />
            )}
          />
          
          <Divider />
          
          <List.Item
            title="Carregamento Lazy"
            description="Carrega componentes apenas quando necessário"
            left={props => <List.Icon {...props} icon="clock-outline" />}
            right={() => (
              <Switch
                value={config.lazyLoadingEnabled}
                onValueChange={() => handleToggleSwitch('lazyLoadingEnabled')}
                disabled={!isEnabled}
              />
            )}
          />
          
          <Divider />
          
          <List.Item
            title="Memoização"
            description="Evita renderizações desnecessárias"
            left={props => <List.Icon {...props} icon="memory" />}
            right={() => (
              <Switch
                value={config.memoizationEnabled}
                onValueChange={() => handleToggleSwitch('memoizationEnabled')}
                disabled={!isEnabled}
              />
            )}
          />
        </List.Section>
      </Card.Content>
    </Card>
  );
  
  return (
    <View style={styles.container}>
      <View style={styles.tabsContainer}>
        <Button 
          mode={activeTab === 'status' ? 'contained' : 'outlined'} 
          onPress={() => setActiveTab('status')}
          style={styles.tabButton}
        >
          Status
        </Button>
        <Button 
          mode={activeTab === 'config' ? 'contained' : 'outlined'} 
          onPress={() => setActiveTab('config')}
          style={styles.tabButton}
        >
          Configurações
        </Button>
      </View>
      
      <ScrollView style={styles.content}>
        {activeTab === 'status' ? renderStatusTab() : renderConfigTab()}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabsContainer: {
    flexDirection: 'row',
    padding: 16,
  },
  tabButton: {
    flex: 1,
    marginHorizontal: 4,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  card: {
    marginBottom: 16,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 16,
  },
  description: {
    marginTop: 8,
    marginBottom: 16,
  },
  optimizationStatus: {
    marginTop: 16,
    alignItems: 'flex-start',
  },
  actionButton: {
    marginTop: 16,
  },
  analysisResults: {
    marginTop: 16,
  },
  resultsTitle: {
    fontWeight: 'bold',
    marginVertical: 16,
  },
  possibleImprovements: {
    backgroundColor: '#F0F8FF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  improvementsTitle: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  improvementItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  improvementValue: {
    fontWeight: 'bold',
    color: '#1E88E5',
  },
  optimizeButton: {
    marginTop: 8,
  },
});

export default PerformanceOptimizerView; 