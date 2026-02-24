import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ActivityIndicator, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';
import useLogger from '../hooks/useLogger';
import SystemLogsViewer from '../components/SystemLogsViewer';

/**
 * Tela para visualização e gerenciamento de logs do sistema
 * Permite filtrar, buscar e analisar logs para depuração e auditoria
 */
const SystemLogsScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const { getLogs, syncOfflineLogs, categories, levels } = useLogger();
  
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncCount, setSyncCount] = useState(0);
  const [dateRange, setDateRange] = useState({
    startDate: null,
    endDate: null,
  });
  
  // Estilos baseados no tema atual
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.backgroundColor,
    },
    header: {
      backgroundColor: theme.primaryColor,
      paddingTop: 50,
      paddingBottom: 10,
      paddingHorizontal: 20,
    },
    headerTitle: {
      fontSize: 24,
      fontWeight: 'bold',
      color: 'white',
      marginBottom: 5,
    },
    headerSubtitle: {
      fontSize: 14,
      color: 'rgba(255, 255, 255, 0.8)',
    },
    content: {
      flex: 1,
      padding: 16,
    },
    syncButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.primaryColor,
      padding: 12,
      borderRadius: 8,
      marginBottom: 16,
      justifyContent: 'center',
    },
    syncButtonText: {
      color: 'white',
      fontWeight: 'bold',
      marginLeft: 8,
    },
    syncResultContainer: {
      backgroundColor: `${theme.successColor}20`,
      padding: 12,
      borderRadius: 8,
      marginBottom: 16,
      flexDirection: 'row',
      alignItems: 'center',
    },
    syncResultText: {
      color: theme.successColor,
      marginLeft: 8,
    },
    filterSection: {
      marginBottom: 16,
    },
    filterTitle: {
      fontSize: 16,
      fontWeight: 'bold',
      color: theme.textColor,
      marginBottom: 8,
    },
    dateRangeContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 16,
    },
    dateButton: {
      flex: 1,
      padding: 12,
      borderWidth: 1,
      borderColor: theme.borderColor,
      borderRadius: 8,
      marginRight: 8,
      alignItems: 'center',
    },
    dateButtonText: {
      color: theme.textColor,
    },
    clearFiltersButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 12,
      borderWidth: 1,
      borderColor: theme.borderColor,
      borderRadius: 8,
      marginBottom: 16,
    },
    clearFiltersText: {
      color: theme.textColor,
      marginLeft: 8,
    },
    emptyContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    },
    emptyText: {
      fontSize: 16,
      color: theme.secondaryTextColor,
      textAlign: 'center',
    },
  });

  // Buscar logs ao carregar a tela
  useEffect(() => {
    fetchLogs();
  }, [dateRange]);

  // Função para buscar logs
  const fetchLogs = async () => {
    try {
      setLoading(true);
      
      const options = {
        limit: 100,
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
      };
      
      const result = await getLogs(options);
      setLogs(result);
    } catch (error) {
      console.error('Erro ao buscar logs:', error);
    } finally {
      setLoading(false);
    }
  };

  // Sincronizar logs offline
  const handleSyncLogs = async () => {
    try {
      setSyncing(true);
      const count = await syncOfflineLogs();
      setSyncCount(count);
      
      // Atualizar lista de logs após sincronização
      if (count > 0) {
        await fetchLogs();
      }
    } catch (error) {
      console.error('Erro ao sincronizar logs:', error);
    } finally {
      setSyncing(false);
    }
  };

  // Limpar filtros
  const clearFilters = () => {
    setDateRange({
      startDate: null,
      endDate: null,
    });
  };

  // Definir filtro para últimos 7 dias
  const setLastWeekFilter = () => {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);
    
    setDateRange({
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
    });
  };

  // Definir filtro para último mês
  const setLastMonthFilter = () => {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 1);
    
    setDateRange({
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Logs do Sistema</Text>
        <Text style={styles.headerSubtitle}>Visualize e gerencie os registros do sistema</Text>
      </View>
      
      <View style={styles.content}>
        {/* Botão de sincronização */}
        <TouchableOpacity 
          style={styles.syncButton} 
          onPress={handleSyncLogs}
          disabled={syncing}
        >
          {syncing ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Ionicons name="sync" size={20} color="white" />
          )}
          <Text style={styles.syncButtonText}>
            {syncing ? 'Sincronizando...' : 'Sincronizar Logs Offline'}
          </Text>
        </TouchableOpacity>
        
        {/* Resultado da sincronização */}
        {syncCount > 0 && (
          <View style={styles.syncResultContainer}>
            <Ionicons name="checkmark-circle" size={20} color={theme.successColor} />
            <Text style={styles.syncResultText}>
              {syncCount} {syncCount === 1 ? 'log sincronizado' : 'logs sincronizados'} com sucesso
            </Text>
          </View>
        )}
        
        {/* Filtros de data */}
        <View style={styles.filterSection}>
          <Text style={styles.filterTitle}>Filtrar por período</Text>
          
          <View style={styles.dateRangeContainer}>
            <TouchableOpacity style={styles.dateButton} onPress={setLastWeekFilter}>
              <Text style={styles.dateButtonText}>Última Semana</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.dateButton} onPress={setLastMonthFilter}>
              <Text style={styles.dateButtonText}>Último Mês</Text>
            </TouchableOpacity>
          </View>
        </View>
        
        {/* Botão para limpar filtros */}
        {(dateRange.startDate || dateRange.endDate) && (
          <TouchableOpacity style={styles.clearFiltersButton} onPress={clearFilters}>
            <Ionicons name="close-circle" size={20} color={theme.textColor} />
            <Text style={styles.clearFiltersText}>Limpar Filtros</Text>
          </TouchableOpacity>
        )}
        
        {/* Visualizador de logs */}
        {loading ? (
          <ActivityIndicator size="large" color={theme.primaryColor} style={{ marginVertical: 20 }} />
        ) : (
          <SystemLogsViewer hideViewAll={true} />
        )}
      </View>
    </SafeAreaView>
  );
};

export default SystemLogsScreen;