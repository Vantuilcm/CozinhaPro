import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';
import useLogger from '../hooks/useLogger';

/**
 * Componente para visualização de logs do sistema
 * Permite filtrar, buscar e analisar logs para depuração e auditoria
 */
const SystemLogsViewer = ({ limit = 50, onViewAllPress, hideViewAll = false }) => {
  const { theme } = useTheme();
  const { getLogs, categories, levels } = useLogger();
  
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all', 'info', 'warning', 'error'
  const [categoryFilter, setCategoryFilter] = useState('all');
  
  // Estilos baseados no tema atual
  const styles = StyleSheet.create({
    container: {
      backgroundColor: theme.cardBackground,
      borderRadius: 8,
      padding: 16,
      marginBottom: 16,
      shadowColor: theme.shadowColor,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 2,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    title: {
      fontSize: 18,
      fontWeight: 'bold',
      color: theme.textColor,
    },
    viewAllButton: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    viewAllText: {
      fontSize: 14,
      color: theme.primaryColor,
      marginRight: 4,
    },
    filterContainer: {
      flexDirection: 'row',
      marginBottom: 16,
      flexWrap: 'wrap',
    },
    filterButton: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 16,
      marginRight: 8,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: theme.borderColor,
    },
    filterButtonActive: {
      backgroundColor: theme.primaryColor,
      borderColor: theme.primaryColor,
    },
    filterText: {
      fontSize: 14,
      color: theme.secondaryTextColor,
    },
    filterTextActive: {
      color: 'white',
    },
    logItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.borderColor,
    },
    iconContainer: {
      width: 40,
      height: 40,
      borderRadius: 20,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
    },
    infoIconContainer: {
      backgroundColor: `${theme.infoColor}20`,
    },
    warningIconContainer: {
      backgroundColor: `${theme.warningColor}20`,
    },
    errorIconContainer: {
      backgroundColor: `${theme.dangerColor}20`,
    },
    debugIconContainer: {
      backgroundColor: `${theme.secondaryColor}20`,
    },
    logContent: {
      flex: 1,
    },
    logTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.textColor,
      marginBottom: 4,
    },
    logMessage: {
      fontSize: 14,
      color: theme.secondaryTextColor,
    },
    logTime: {
      fontSize: 12,
      color: theme.tertiaryTextColor,
      marginTop: 4,
    },
    categoryTag: {
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 12,
      backgroundColor: `${theme.primaryColor}20`,
      alignSelf: 'flex-start',
      marginTop: 4,
    },
    categoryText: {
      fontSize: 12,
      color: theme.primaryColor,
    },
    emptyContainer: {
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

  // Buscar logs com base nos filtros
  useEffect(() => {
    const fetchLogs = async () => {
      try {
        setLoading(true);
        
        const options = {
          limit,
          level: filter !== 'all' ? filter : null,
          category: categoryFilter !== 'all' ? categoryFilter : null,
        };
        
        const result = await getLogs(options);
        setLogs(result);
      } catch (error) {
        console.error('Erro ao buscar logs:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchLogs();
  }, [getLogs, limit, filter, categoryFilter]);

  // Renderizar ícone com base no nível do log
  const renderLogIcon = (level) => {
    let iconName = 'information-circle';
    let containerStyle = styles.infoIconContainer;
    let iconColor = theme.infoColor;
    
    switch (level) {
      case levels.WARNING:
        iconName = 'warning';
        containerStyle = styles.warningIconContainer;
        iconColor = theme.warningColor;
        break;
      case levels.ERROR:
        iconName = 'alert-circle';
        containerStyle = styles.errorIconContainer;
        iconColor = theme.dangerColor;
        break;
      case levels.DEBUG:
        iconName = 'code-working';
        containerStyle = styles.debugIconContainer;
        iconColor = theme.secondaryColor;
        break;
    }
    
    return (
      <View style={[styles.iconContainer, containerStyle]}>
        <Ionicons name={iconName} size={24} color={iconColor} />
      </View>
    );
  };

  // Formatar data para exibição
  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    
    const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
    return date.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  // Renderizar item de log
  const renderLogItem = ({ item }) => (
    <TouchableOpacity style={styles.logItem}>
      {renderLogIcon(item.level)}
      <View style={styles.logContent}>
        <Text style={styles.logTitle}>
          {item.message}
        </Text>
        <View style={styles.categoryTag}>
          <Text style={styles.categoryText}>{item.category}</Text>
        </View>
        <Text style={styles.logTime}>{formatDate(item.timestamp)}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Logs do Sistema</Text>
        {!hideViewAll && (
          <TouchableOpacity style={styles.viewAllButton} onPress={onViewAllPress}>
            <Text style={styles.viewAllText}>Ver Todos</Text>
            <Ionicons name="chevron-forward" size={16} color={theme.primaryColor} />
          </TouchableOpacity>
        )}
      </View>
      
      {/* Filtros de nível */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterButton, filter === 'all' && styles.filterButtonActive]}
          onPress={() => setFilter('all')}
        >
          <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>
            Todos
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.filterButton, filter === levels.INFO && styles.filterButtonActive]}
          onPress={() => setFilter(levels.INFO)}
        >
          <Text style={[styles.filterText, filter === levels.INFO && styles.filterTextActive]}>
            Info
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.filterButton, filter === levels.WARNING && styles.filterButtonActive]}
          onPress={() => setFilter(levels.WARNING)}
        >
          <Text style={[styles.filterText, filter === levels.WARNING && styles.filterTextActive]}>
            Avisos
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.filterButton, filter === levels.ERROR && styles.filterButtonActive]}
          onPress={() => setFilter(levels.ERROR)}
        >
          <Text style={[styles.filterText, filter === levels.ERROR && styles.filterTextActive]}>
            Erros
          </Text>
        </TouchableOpacity>
      </View>
      
      {/* Filtros de categoria */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterButton, categoryFilter === 'all' && styles.filterButtonActive]}
          onPress={() => setCategoryFilter('all')}
        >
          <Text style={[styles.filterText, categoryFilter === 'all' && styles.filterTextActive]}>
            Todas Categorias
          </Text>
        </TouchableOpacity>
        
        {Object.values(categories).map(category => (
          <TouchableOpacity
            key={category}
            style={[styles.filterButton, categoryFilter === category && styles.filterButtonActive]}
            onPress={() => setCategoryFilter(category)}
          >
            <Text style={[styles.filterText, categoryFilter === category && styles.filterTextActive]}>
              {category.charAt(0).toUpperCase() + category.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      
      {loading ? (
        <ActivityIndicator size="large" color={theme.primaryColor} style={{ marginVertical: 20 }} />
      ) : logs.length > 0 ? (
        <FlatList
          data={logs}
          renderItem={renderLogItem}
          keyExtractor={item => item.id}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Nenhum log encontrado com os filtros atuais.</Text>
        </View>
      )}
    </View>
  );
};

export default SystemLogsViewer;