import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Text, Card, Title, Paragraph, Switch, List, Divider, Button } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import useFeedback from '../hooks/useFeedback';
import useOfflineSync from '../hooks/useOfflineSync';
import CacheManager from '../components/CacheManager';
import OfflineBanner from '../components/OfflineBanner';
import useCustomers from '../hooks/useCustomers';
import { useTheme } from '../contexts/ThemeContext';
import { usePerformanceDiagnostics } from '../hooks/usePerformanceDiagnostics';
import { useErrorMonitoring } from '../hooks/useErrorMonitoring';
import PerformanceDiagnosticsManager from '../components/PerformanceDiagnosticsManager';
import PerformanceOptimizerView from '../components/PerformanceOptimizerView';

const PerformanceScreen = () => {
  const navigation = useNavigation();
  const { feedback, showSuccess, hideFeedback } = useFeedback();
  const { forceRefresh } = useCustomers();
  const { 
    isOnline, 
    offlineMode, 
    isSyncing, 
    pendingOperations, 
    syncStats,
    toggleOfflineMode,
    forceSync,
    clearPendingOperations
  } = useOfflineSync();

  const { diagnosticsEnabled, toggleErrorMonitoring } = useErrorMonitoring();
  const { theme } = useTheme();
  const { runFullDiagnostics, isRunningDiagnostics } = usePerformanceDiagnostics();
  
  const [refreshing, setRefreshing] = useState(false);
  const [dataSaver, setDataSaver] = useState(false);
  const [autoSync, setAutoSync] = useState(true);
  const [errorMonitoring, setErrorMonitoring] = useState(true);
  const [activeTab, setActiveTab] = useState('diagnostics');
  
  // Configurar a navegação
  useEffect(() => {
    navigation.setOptions({
      title: 'Performance e Cache'
    });
  }, [navigation]);
  
  // Manipular atualização (pull-to-refresh)
  const handleRefresh = async () => {
    setRefreshing(true);
    await forceRefresh();
    setRefreshing(false);
  };
  
  // Manipular limpeza de cache
  const handleClearCache = async () => {
    await forceRefresh();
    showSuccess('Cache limpo e dados atualizados com sucesso');
  };
  
  // Manipular alteração no modo offline
  const handleToggleOfflineMode = async () => {
    const newMode = await toggleOfflineMode();
    
    // Não precisamos mostrar feedback aqui pois o hook já mostra
  };
  
  // Manipular sincronização manual
  const handleSync = async () => {
    await forceSync();
    
    // Não precisamos mostrar feedback aqui pois o hook já mostra
  };
  
  // Manipular alteração no economizador de dados
  const handleToggleDataSaver = () => {
    setDataSaver(!dataSaver);
    showSuccess(`Economizador de dados ${!dataSaver ? 'ativado' : 'desativado'}`);
  };
  
  // Manipular alteração na sincronização automática
  const handleToggleAutoSync = () => {
    setAutoSync(!autoSync);
    showSuccess(`Sincronização automática ${!autoSync ? 'ativada' : 'desativada'}`);
  };

  // Manipular alteração no monitoramento de erros
  const handleToggleErrorMonitoring = () => {
    const newState = !errorMonitoring;
    setErrorMonitoring(newState);
    toggleErrorMonitoring(newState);
    showSuccess(`Monitoramento de erros ${newState ? 'ativado' : 'desativado'}`);
  };
  
  // Formatar a data da última sincronização
  const formatLastSync = () => {
    if (!syncStats.lastSync) return 'Nunca';
    return syncStats.lastSync.toLocaleString();
  };

  // Navegar para a tela de diagnóstico completo
  const navigateToDiagnostics = () => {
    navigation.navigate('PerformanceDiagnostics');
  };

  // Executar diagnóstico rápido
  const handleQuickDiagnostic = async () => {
    setRefreshing(true);
    try {
      const results = await runFullDiagnostics();
      showSuccess(`Diagnóstico concluído. Pontuação: ${results.overallScore}/100`);
    } catch (error) {
      console.error('Erro no diagnóstico:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'diagnostics':
        return <PerformanceDiagnosticsManager />;
      case 'optimizer':
        return <PerformanceOptimizerView />;
      default:
        return <PerformanceDiagnosticsManager />;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { backgroundColor: theme.colors.primary }]}>
        <Text style={[styles.headerTitle, { color: '#fff' }]}>Performance</Text>
      </View>

      <View style={styles.tabsContainer}>
        <Button 
          mode={activeTab === 'diagnostics' ? 'contained' : 'outlined'} 
          onPress={() => setActiveTab('diagnostics')}
          style={styles.tabButton}
        >
          Diagnósticos
        </Button>
        <Button 
          mode={activeTab === 'optimizer' ? 'contained' : 'outlined'} 
          onPress={() => setActiveTab('optimizer')}
          style={styles.tabButton}
        >
          Otimização
        </Button>
      </View>

      <View style={styles.content}>
        {renderActiveTab()}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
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
  },
  card: {
    margin: 16,
    marginTop: 0,
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    marginBottom: 16,
    color: '#3f51b5',
  },
  paragraph: {
    marginBottom: 16,
  },
  button: {
    marginTop: 8,
  },
  buttonGroup: {
    marginTop: 16,
  },
  buttonSecondary: {
    marginTop: 8,
    borderColor: '#f44336',
  },
  footer: {
    padding: 16,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#757575',
    marginBottom: 4,
  },
});

export default PerformanceScreen; 