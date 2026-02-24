import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Text, Card, Title, Chip, Divider, Button, IconButton, DataTable, Menu } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useInventoryHistory } from '../hooks/useInventoryHistory';
import { useTheme } from '../hooks/useTheme';
import InventoryHistoryComponent from '../components/Inventory/InventoryHistoryComponent';

/**
 * Tela detalhada de histórico de movimentações de inventário
 * Permite visualizar, filtrar e analisar todas as movimentações
 */
const InventoryHistoryDetailScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { theme } = useTheme();
  const { productId } = route.params || {};
  
  // Estados para controle de filtros e visualização
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [datePickerMode, setDatePickerMode] = useState('start'); // 'start' ou 'end'
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [exportMenuVisible, setExportMenuVisible] = useState(false);
  
  // Usar o hook de histórico de inventário
  const {
    movements,
    loading,
    error,
    filter,
    dateRange,
    filterByType,
    setDateFilter,
    getMovementStats
  } = useInventoryHistory(productId);
  
  // Configurar título da tela
  useEffect(() => {
    navigation.setOptions({
      title: productId ? 'Histórico do Produto' : 'Histórico de Inventário',
      headerRight: () => (
        <View style={{ flexDirection: 'row' }}>
          <IconButton
            icon="filter-variant"
            size={24}
            onPress={() => setShowFilterMenu(true)}
          />
          <IconButton
            icon="export-variant"
            size={24}
            onPress={() => setExportMenuVisible(true)}
          />
        </View>
      ),
    });
  }, [navigation, productId]);
  
  // Obter estatísticas de movimentações
  const stats = getMovementStats();
  
  // Manipuladores de eventos
  const handleFilterChange = (newFilter) => {
    filterByType(newFilter);
    setShowFilterMenu(false);
  };
  
  const handleDatePickerShow = (mode) => {
    setDatePickerMode(mode);
    setShowDatePicker(true);
  };
  
  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      if (datePickerMode === 'start') {
        setDateFilter(selectedDate, dateRange.endDate);
      } else {
        setDateFilter(dateRange.startDate, selectedDate);
      }
    }
  };
  
  const handleClearFilters = () => {
    filterByType('all');
    setDateFilter(null, null);
    setShowFilterMenu(false);
  };
  
  const handleExport = (format) => {
    // Implementação futura: exportar dados em diferentes formatos
    setExportMenuVisible(false);
    // Mostrar mensagem de funcionalidade em desenvolvimento
    alert('Exportação em ' + format + ' será implementada em breve!');
  };
  
  // Renderizar indicador de carregamento
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.primaryColor} />
        <Text style={styles.loadingText}>Carregando histórico...</Text>
      </View>
    );
  }
  
  return (
    <ScrollView style={styles.container}>
      {/* Menu de filtros */}
      <Menu
        visible={showFilterMenu}
        onDismiss={() => setShowFilterMenu(false)}
        anchor={{ x: 0, y: 0 }}
        style={styles.filterMenu}
      >
        <Menu.Item 
          onPress={() => handleFilterChange('all')} 
          title="Todos os movimentos" 
          leadingIcon="filter-variant"
        />
        <Menu.Item 
          onPress={() => handleFilterChange('in')} 
          title="Entradas" 
          leadingIcon="arrow-down-bold"
        />
        <Menu.Item 
          onPress={() => handleFilterChange('out')} 
          title="Saídas" 
          leadingIcon="arrow-up-bold"
        />
        <Menu.Item 
          onPress={() => handleFilterChange('adjustment')} 
          title="Ajustes" 
          leadingIcon="scale-balance"
        />
        <Divider />
        <Menu.Item 
          onPress={() => handleDatePickerShow('start')} 
          title="Definir data inicial" 
          leadingIcon="calendar-start"
        />
        <Menu.Item 
          onPress={() => handleDatePickerShow('end')} 
          title="Definir data final" 
          leadingIcon="calendar-end"
        />
        <Divider />
        <Menu.Item 
          onPress={handleClearFilters} 
          title="Limpar filtros" 
          leadingIcon="filter-remove"
        />
      </Menu>
      
      {/* Menu de exportação */}
      <Menu
        visible={exportMenuVisible}
        onDismiss={() => setExportMenuVisible(false)}
        anchor={{ x: 0, y: 0 }}
        style={styles.exportMenu}
      >
        <Menu.Item 
          onPress={() => handleExport('pdf')} 
          title="Exportar como PDF" 
          leadingIcon="file-pdf-box"
        />
        <Menu.Item 
          onPress={() => handleExport('excel')} 
          title="Exportar como Excel" 
          leadingIcon="file-excel"
        />
        <Menu.Item 
          onPress={() => handleExport('csv')} 
          title="Exportar como CSV" 
          leadingIcon="file-delimited"
        />
      </Menu>
      
      {/* Seletor de data (quando visível) */}
      {showDatePicker && (
        <DateTimePicker
          value={datePickerMode === 'start' ? (dateRange.startDate || new Date()) : (dateRange.endDate || new Date())}
          mode="date"
          display="default"
          onChange={handleDateChange}
        />
      )}
      
      {/* Filtros ativos */}
      <View style={styles.activeFiltersContainer}>
        <Text style={styles.filtersTitle}>Filtros ativos:</Text>
        <View style={styles.chipContainer}>
          <Chip 
            style={[styles.filterChip, filter === 'all' ? styles.activeChip : {}]}
            onPress={() => filterByType('all')}
            icon="filter-variant"
          >
            Todos
          </Chip>
          <Chip 
            style={[styles.filterChip, filter === 'in' ? styles.activeChip : {}]}
            onPress={() => filterByType('in')}
            icon="arrow-down-bold"
          >
            Entradas
          </Chip>
          <Chip 
            style={[styles.filterChip, filter === 'out' ? styles.activeChip : {}]}
            onPress={() => filterByType('out')}
            icon="arrow-up-bold"
          >
            Saídas
          </Chip>
          <Chip 
            style={[styles.filterChip, filter === 'adjustment' ? styles.activeChip : {}]}
            onPress={() => filterByType('adjustment')}
            icon="scale-balance"
          >
            Ajustes
          </Chip>
        </View>
        
        {(dateRange.startDate || dateRange.endDate) && (
          <View style={styles.dateFilterContainer}>
            {dateRange.startDate && (
              <Chip 
                style={styles.dateChip}
                onPress={() => handleDatePickerShow('start')}
                icon="calendar-start"
              >
                De: {dateRange.startDate.toLocaleDateString()}
              </Chip>
            )}
            {dateRange.endDate && (
              <Chip 
                style={styles.dateChip}
                onPress={() => handleDatePickerShow('end')}
                icon="calendar-end"
              >
                Até: {dateRange.endDate.toLocaleDateString()}
              </Chip>
            )}
            <IconButton 
              icon="close-circle" 
              size={20} 
              onPress={() => setDateFilter(null, null)}
              style={styles.clearDateButton}
            />
          </View>
        )}
      </View>
      
      {/* Card de estatísticas */}
      <Card style={styles.statsCard}>
        <Card.Content>
          <Title style={styles.cardTitle}>Resumo de Movimentações</Title>
          
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, styles.inValue]}>{stats.totalIn}</Text>
              <Text style={styles.statLabel}>Entradas</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, styles.outValue]}>{stats.totalOut}</Text>
              <Text style={styles.statLabel}>Saídas</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, styles.adjustmentValue]}>{stats.totalAdjustments}</Text>
              <Text style={styles.statLabel}>Ajustes</Text>
            </View>
          </View>
          
          {!productId && stats.mostMovedProducts.length > 0 && (
            <>
              <Divider style={styles.divider} />
              
              <View style={styles.productsSection}>
                <Title style={styles.sectionTitle}>Produtos Mais Movimentados</Title>
                
                <DataTable>
                  <DataTable.Header>
                    <DataTable.Title>Produto</DataTable.Title>
                    <DataTable.Title numeric>Movimentações</DataTable.Title>
                  </DataTable.Header>
                  
                  {stats.mostMovedProducts.map((product, index) => (
                    <DataTable.Row key={index}>
                      <DataTable.Cell>{product.name}</DataTable.Cell>
                      <DataTable.Cell numeric>{product.count}</DataTable.Cell>
                    </DataTable.Row>
                  ))}
                </DataTable>
              </View>
            </>
          )}
        </Card.Content>
      </Card>
      
      {/* Lista completa de movimentações */}
      <View style={styles.historyContainer}>
        <Title style={styles.historyTitle}>Histórico Detalhado</Title>
        
        {error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : movements.length === 0 ? (
          <Text style={styles.emptyText}>Nenhuma movimentação encontrada com os filtros atuais.</Text>
        ) : (
          <InventoryHistoryComponent 
            productId={productId}
            limit={100} // Limite maior para a tela detalhada
            hideViewAll={true} // Ocultar botão "Ver todos" nesta tela
          />
        )}
      </View>
    </ScrollView>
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
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  filterMenu: {
    marginTop: 50,
  },
  exportMenu: {
    marginTop: 50,
    right: 20,
  },
  activeFiltersContainer: {
    padding: 16,
  },
  filtersTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  filterChip: {
    margin: 4,
  },
  activeChip: {
    backgroundColor: '#2196F3',
  },
  dateFilterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  dateChip: {
    margin: 4,
  },
  clearDateButton: {
    margin: 0,
  },
  statsCard: {
    margin: 16,
    elevation: 4,
  },
  cardTitle: {
    fontSize: 18,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    padding: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
  },
  inValue: {
    color: '#4CAF50',
  },
  outValue: {
    color: '#F44336',
  },
  adjustmentValue: {
    color: '#FF9800',
  },
  divider: {
    marginVertical: 16,
  },
  productsSection: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 16,
    marginBottom: 12,
  },
  historyContainer: {
    margin: 16,
  },
  historyTitle: {
    fontSize: 20,
    marginBottom: 16,
  },
  errorText: {
    color: '#F44336',
    textAlign: 'center',
    padding: 16,
  },
  emptyText: {
    textAlign: 'center',
    padding: 16,
    color: '#666',
  },
});

export default InventoryHistoryDetailScreen;