import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { usePerformanceDiagnostics } from '../hooks/usePerformanceDiagnostics';
import { Card, Title, Paragraph, DataTable, Divider, Button, ProgressBar, Text, Chip, ActivityIndicator, List, Switch, SegmentedButtons } from 'react-native-paper';
import { useTheme } from '../contexts/ThemeContext';
import { useErrorMonitoring } from '../hooks/useErrorMonitoring';
import { usePerformanceMonitoring } from '../hooks/usePerformanceMonitoring';
import useFeedback from '../hooks/useFeedback';

const PerformanceDiagnosticsManager = () => {
  const { theme } = useTheme();
  const { showSuccess, showError } = useFeedback();
  const {
    metrics,
    isCollecting,
    diagnosticsEnabled,
    collectionInterval,
    startCollection,
    stopCollection,
    clearMetrics,
    updateSettings,
    runFullDiagnostics,
    runNetworkTest,
    runRenderingTest,
    isRunningDiagnostics
  } = usePerformanceDiagnostics();

  const { setupGlobalErrorHandler } = useErrorMonitoring();
  const { trackMemoryUsage, trackFrameRate, getPerformanceSummary } = usePerformanceMonitoring();

  const [intervalInput, setIntervalInput] = useState(collectionInterval.toString());
  const [activeTab, setActiveTab] = useState('overview');
  const [testResults, setTestResults] = useState(null);
  const [recommendationIndex, setRecommendationIndex] = useState(0);

  // Executar configuração inicial quando o componente montar
  useEffect(() => {
    // Configurar manipulador global de erros
    const cleanup = setupGlobalErrorHandler();
    
    return () => {
      cleanup();
      if (isCollecting) {
        stopCollection();
      }
    };
  }, []);

  // Iniciar coleta de métricas quando o diagnóstico for ativado
  useEffect(() => {
    if (diagnosticsEnabled && !isCollecting) {
      startCollection();
    }
  }, [diagnosticsEnabled, isCollecting]);

  const toggleDiagnostics = () => {
    const newStatus = !diagnosticsEnabled;
    updateSettings({ diagnosticsEnabled: newStatus });
    
    if (!newStatus && isCollecting) {
      stopCollection();
    }
  };

  const saveInterval = () => {
    const newInterval = parseInt(intervalInput, 10);
    if (!isNaN(newInterval) && newInterval > 0) {
      updateSettings({ collectionInterval: newInterval });
    } else {
      setIntervalInput(collectionInterval.toString());
    }
  };

  const handleRunDiagnostics = async () => {
    try {
      const results = await runFullDiagnostics();
      setTestResults(results);
      showSuccess("Diagnóstico completo realizado com sucesso");
    } catch (error) {
      showError("Erro ao executar diagnóstico completo");
      console.error(error);
    }
  };

  const formatTime = (ms) => {
    if (!ms) return 'N/A';
    return `${ms} ms`;
  };

  const formatBandwidth = (bytes) => {
    if (!bytes) return 'N/A';
    if (bytes < 1024) return `${bytes} B/s`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB/s`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB/s`;
  };

  const getStatusColor = (value, thresholds) => {
    if (value <= thresholds.good) return theme.colors.success;
    if (value <= thresholds.warning) return theme.colors.warning;
    return theme.colors.error;
  };

  const getRecommendations = () => {
    const recommendations = [
      {
        title: "Otimizar Renderização de Componentes",
        description: "Use React.memo para componentes que não mudam frequentemente e evite cálculos complexos durante a renderização.",
        icon: "code-tags"
      },
      {
        title: "Reduzir Tamanho da Bundle",
        description: "Remova dependências não utilizadas e implemente code splitting para carregar recursos sob demanda.",
        icon: "package-variant"
      },
      {
        title: "Implementar Memória Cache Eficiente",
        description: "Melhore o sistema de cache para reduzir chamadas de API e acelerar o carregamento de dados.",
        icon: "database"
      },
      {
        title: "Otimizar Imagens",
        description: "Comprima imagens e considere carregar versões diferentes baseadas na conexão do usuário.",
        icon: "image"
      },
      {
        title: "Melhorar Sincronização Offline",
        description: "Priorize operações essenciais durante a sincronização e implemente fila de operações mais eficiente.",
        icon: "sync"
      }
    ];
    
    return recommendations;
  };

  const renderOverviewTab = () => (
    <>
      <Card style={styles.card}>
        <Card.Content>
          <Title>Diagnóstico Rápido</Title>
          <Paragraph>Execute um diagnóstico completo do aplicativo para identificar possíveis problemas de performance.</Paragraph>
          
          <Button 
            mode="contained" 
            onPress={handleRunDiagnostics}
            loading={isRunningDiagnostics}
            disabled={isRunningDiagnostics}
            icon="speedometer"
            style={styles.actionButton}
          >
            {isRunningDiagnostics ? "Executando..." : "Executar Diagnóstico Completo"}
          </Button>
        </Card.Content>
      </Card>

      {testResults && (
        <Card style={styles.card}>
          <Card.Content>
            <Title>Resultado do Diagnóstico</Title>
            
            <View style={styles.scoreContainer}>
              <View style={styles.scoreCircle}>
                <Text style={styles.scoreValue}>{testResults.overallScore}</Text>
                <Text style={styles.scoreLabel}>Pontuação</Text>
              </View>
            </View>
            
            <Divider style={styles.divider} />
            
            <List.Section>
              <List.Item 
                title="Inicialização" 
                description={`${formatTime(testResults.startupTime)}`}
                left={props => <List.Icon {...props} icon="timer" color={getStatusColor(testResults.startupTime, { good: 500, warning: 1000 })} />}
              />
              <List.Item 
                title="Renderização" 
                description={`${formatTime(testResults.renderingTime)}`}
                left={props => <List.Icon {...props} icon="eye" color={getStatusColor(testResults.renderingTime, { good: 16, warning: 33 })} />}
              />
              <List.Item 
                title="Rede" 
                description={`${formatTime(testResults.networkLatency)}`}
                left={props => <List.Icon {...props} icon="wifi" color={getStatusColor(testResults.networkLatency, { good: 100, warning: 300 })} />}
              />
              <List.Item 
                title="Memória" 
                description={`${testResults.memoryUsage} MB`}
                left={props => <List.Icon {...props} icon="memory" color={getStatusColor(testResults.memoryUsage, { good: 100, warning: 200 })} />}
              />
              <List.Item 
                title="Frame Rate" 
                description={`${testResults.frameRate} FPS`}
                left={props => <List.Icon {...props} icon="video" color={getStatusColor(60 - testResults.frameRate, { good: 10, warning: 20 })} />}
              />
            </List.Section>
          </Card.Content>
        </Card>
      )}

      <Card style={styles.card}>
        <Card.Content>
          <Title>Recomendações</Title>
          
          {getRecommendations().map((recommendation, index) => (
            <Chip
              key={index}
              style={[styles.recommendationChip, index === recommendationIndex && styles.selectedRecommendationChip]}
              icon={recommendation.icon}
              onPress={() => setRecommendationIndex(index)}
              mode={index === recommendationIndex ? "flat" : "outlined"}
            >
              {recommendation.title}
            </Chip>
          ))}
          
          <View style={styles.recommendationContainer}>
            <Paragraph style={styles.recommendationText}>
              {getRecommendations()[recommendationIndex].description}
            </Paragraph>
          </View>
        </Card.Content>
      </Card>
    </>
  );

  const renderMetricsTab = () => (
    <>
      <Card style={styles.card}>
        <Card.Content>
          <Title>Tempo de Inicialização</Title>
          <Paragraph style={styles.metricValue}>
            {formatTime(metrics.startupTime)}
          </Paragraph>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Tempo de Renderização</Title>
          <DataTable>
            <DataTable.Header>
              <DataTable.Title>Componente</DataTable.Title>
              <DataTable.Title numeric>Tempo (ms)</DataTable.Title>
            </DataTable.Header>

            {Object.entries(metrics.renderTimes).length > 0 ? (
              Object.entries(metrics.renderTimes).map(([component, time]) => (
                <DataTable.Row key={component}>
                  <DataTable.Cell>{component}</DataTable.Cell>
                  <DataTable.Cell numeric>{time}</DataTable.Cell>
                </DataTable.Row>
              ))
            ) : (
              <DataTable.Row>
                <DataTable.Cell>Nenhum dado disponível</DataTable.Cell>
                <DataTable.Cell numeric>-</DataTable.Cell>
              </DataTable.Row>
            )}
          </DataTable>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Tempo de Resposta da API</Title>
          <DataTable>
            <DataTable.Header>
              <DataTable.Title>Endpoint</DataTable.Title>
              <DataTable.Title numeric>Tempo (ms)</DataTable.Title>
            </DataTable.Header>

            {Object.entries(metrics.apiResponseTimes).length > 0 ? (
              Object.entries(metrics.apiResponseTimes).map(([endpoint, time]) => (
                <DataTable.Row key={endpoint}>
                  <DataTable.Cell>{endpoint}</DataTable.Cell>
                  <DataTable.Cell numeric>{time}</DataTable.Cell>
                </DataTable.Row>
              ))
            ) : (
              <DataTable.Row>
                <DataTable.Cell>Nenhum dado disponível</DataTable.Cell>
                <DataTable.Cell numeric>-</DataTable.Cell>
              </DataTable.Row>
            )}
          </DataTable>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Uso de Memória</Title>
          {metrics.memoryUsage && metrics.memoryUsage.length > 0 ? (
            <>
              <Paragraph style={styles.memoryAverage}>
                Média: {Math.round(metrics.memoryUsage.reduce((sum, item) => sum + item.value, 0) / metrics.memoryUsage.length)} MB
              </Paragraph>
              <View style={styles.graphContainer}>
                {metrics.memoryUsage.map((item, index) => (
                  <View 
                    key={index} 
                    style={[
                      styles.memoryBar, 
                      { 
                        height: `${Math.min(100, (item.value / 250) * 100)}%`,
                        backgroundColor: getStatusColor(item.value, { good: 100, warning: 200 })
                      }
                    ]} 
                  />
                ))}
              </View>
            </>
          ) : (
            <Paragraph>Nenhum dado disponível</Paragraph>
          )}
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Latência de Rede</Title>
          {metrics.networkLatency && metrics.networkLatency.length > 0 ? (
            <>
              <Paragraph style={styles.memoryAverage}>
                Média: {Math.round(metrics.networkLatency.reduce((sum, item) => sum + item.value, 0) / metrics.networkLatency.length)} ms
              </Paragraph>
              <View style={styles.graphContainer}>
                {metrics.networkLatency.map((item, index) => (
                  <View 
                    key={index} 
                    style={[
                      styles.networkBar, 
                      { 
                        height: `${Math.min(100, (item.value / 500) * 100)}%`,
                        backgroundColor: getStatusColor(item.value, { good: 100, warning: 300 })
                      }
                    ]} 
                  />
                ))}
              </View>
            </>
          ) : (
            <Paragraph>Nenhum dado disponível</Paragraph>
          )}
        </Card.Content>
      </Card>
    </>
  );

  const renderTestsTab = () => (
    <>
      <Card style={styles.card}>
        <Card.Content>
          <Title>Testes de Performance</Title>
          <Paragraph>Execute testes específicos para avaliar diferentes aspectos do aplicativo.</Paragraph>
          
          <View style={styles.testButtonContainer}>
            <Button 
              mode="contained" 
              onPress={() => runNetworkTest()}
              icon="wifi"
              style={styles.testButton}
              disabled={isRunningDiagnostics}
            >
              Teste de Rede
            </Button>
            
            <Button 
              mode="contained" 
              onPress={() => runRenderingTest()}
              icon="eye"
              style={styles.testButton}
              disabled={isRunningDiagnostics}
            >
              Teste de Renderização
            </Button>
            
            <Button 
              mode="contained" 
              onPress={() => trackMemoryUsage()}
              icon="memory"
              style={styles.testButton}
              disabled={isRunningDiagnostics}
            >
              Teste de Memória
            </Button>
            
            <Button 
              mode="contained" 
              onPress={() => trackFrameRate()}
              icon="video"
              style={styles.testButton}
              disabled={isRunningDiagnostics}
            >
              Teste de Frame Rate
            </Button>
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Modo Offline</Title>
          <Paragraph>Teste o comportamento do aplicativo em diferentes condições de conectividade.</Paragraph>
          
          <View style={styles.offlineTestContainer}>
            <Button 
              mode="contained" 
              onPress={() => {
                updateSettings({ simulateOffline: true });
                showSuccess("Modo offline simulado ativado");
              }}
              icon="wifi-off"
              style={styles.offlineButton}
            >
              Simular Modo Offline
            </Button>
            
            <Button 
              mode="contained" 
              onPress={() => {
                updateSettings({ simulateOffline: false });
                showSuccess("Modo offline simulado desativado");
              }}
              icon="wifi"
              style={styles.offlineButton}
            >
              Restaurar Conexão
            </Button>
          </View>
        </Card.Content>
      </Card>
    </>
  );

  const renderSettingsTab = () => (
    <>
      <Card style={styles.card}>
        <Card.Content>
          <Title>Configurações de Diagnóstico</Title>
          
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Diagnóstico ativo:</Text>
            <Switch
              value={diagnosticsEnabled}
              onValueChange={toggleDiagnostics}
            />
          </View>
          
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Intervalo de coleta (ms):</Text>
            <View style={styles.intervalInputContainer}>
              <TextInput
                value={intervalInput}
                onChangeText={setIntervalInput}
                keyboardType="numeric"
                style={styles.intervalInput}
              />
              <Button onPress={saveInterval} mode="text">Salvar</Button>
            </View>
          </View>
          
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Armazenar métricas de memória:</Text>
            <Switch
              value={metrics.collectMemoryMetrics}
              onValueChange={(value) => updateSettings({ collectMemoryMetrics: value })}
            />
          </View>
          
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Armazenar métricas de rede:</Text>
            <Switch
              value={metrics.collectNetworkMetrics}
              onValueChange={(value) => updateSettings({ collectNetworkMetrics: value })}
            />
          </View>
          
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Armazenar métricas de renderização:</Text>
            <Switch
              value={metrics.collectRenderMetrics}
              onValueChange={(value) => updateSettings({ collectRenderMetrics: value })}
            />
          </View>
          
          <View style={styles.buttonContainer}>
            <Button 
              mode="contained" 
              onPress={clearMetrics}
              style={styles.button}
              icon="delete"
            >
              Limpar Métricas
            </Button>
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Exportar Dados</Title>
          <Paragraph>Exporte os dados de diagnóstico para análise detalhada.</Paragraph>
          
          <Button 
            mode="contained" 
            onPress={() => {
              const summary = getPerformanceSummary();
              showSuccess("Dados exportados para o console");
              console.log(summary);
            }}
            style={styles.button}
            icon="export"
          >
            Exportar Dados
          </Button>
        </Card.Content>
      </Card>
    </>
  );

  return (
    <View style={styles.container}>
      <SegmentedButtons
        value={activeTab}
        onValueChange={setActiveTab}
        buttons={[
          { value: 'overview', label: 'Resumo', icon: 'view-dashboard-outline' },
          { value: 'metrics', label: 'Métricas', icon: 'chart-bar' },
          { value: 'tests', label: 'Testes', icon: 'test-tube' },
          { value: 'settings', label: 'Config', icon: 'cog' }
        ]}
        style={styles.tabButtons}
      />
      
      <ScrollView style={styles.scrollContainer}>
        {activeTab === 'overview' && renderOverviewTab()}
        {activeTab === 'metrics' && renderMetricsTab()}
        {activeTab === 'tests' && renderTestsTab()}
        {activeTab === 'settings' && renderSettingsTab()}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContainer: {
    padding: 16,
  },
  card: {
    marginBottom: 16,
    elevation: 2,
  },
  tabButtons: {
    margin: 16,
    marginBottom: 0,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 8,
  },
  settingLabel: {
    fontSize: 16,
  },
  intervalInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  intervalInput: {
    width: 80,
    borderBottomWidth: 1,
    padding: 2,
  },
  buttonContainer: {
    marginTop: 16,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  button: {
    marginHorizontal: 8,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 8,
  },
  divider: {
    marginVertical: 16,
  },
  actionButton: {
    marginTop: 16,
  },
  scoreContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
  },
  scoreCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#3f51b5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreValue: {
    fontSize: 40,
    fontWeight: 'bold',
    color: 'white',
  },
  scoreLabel: {
    fontSize: 14,
    color: 'white',
  },
  graphContainer: {
    height: 150,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  memoryBar: {
    width: 10,
    minHeight: 3,
    backgroundColor: '#3f51b5',
    marginHorizontal: 1,
  },
  networkBar: {
    width: 10,
    minHeight: 3,
    backgroundColor: '#2196f3',
    marginHorizontal: 1,
  },
  memoryAverage: {
    textAlign: 'center',
    marginBottom: 8,
  },
  testButtonContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  testButton: {
    width: '48%',
    marginBottom: 16,
  },
  offlineTestContainer: {
    marginTop: 16,
  },
  offlineButton: {
    marginBottom: 8,
  },
  recommendationChip: {
    margin: 4,
  },
  selectedRecommendationChip: {
    backgroundColor: '#e0e0ff',
  },
  recommendationContainer: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 16,
    marginTop: 16,
  },
  recommendationText: {
    fontSize: 16,
  },
});

export default PerformanceDiagnosticsManager; 