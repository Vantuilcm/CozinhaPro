import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { Card, Title, Text, Chip, Divider, List, DataTable, Button, IconButton } from 'react-native-paper';
import theme from '../theme';

/**
 * Componente para exibir o histórico de compras de um cliente específico
 */
const PurchaseHistoryComponent = ({ 
  customerId,
  customerName, 
  getCustomerPurchaseHistory,
  getCustomerPurchaseStats,
  loadingHistory,
  formatCurrency,
  formatDate
}) => {
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [expanded, setExpanded] = useState({});
  
  // Carregar histórico de compras
  useEffect(() => {
    const fetchData = async () => {
      const purchaseHistory = await getCustomerPurchaseHistory(customerId);
      setHistory(purchaseHistory);
      
      const purchaseStats = await getCustomerPurchaseStats(customerId);
      setStats(purchaseStats);
    };
    
    fetchData();
  }, [customerId, getCustomerPurchaseHistory, getCustomerPurchaseStats]);
  
  // Alternar a expansão de um item
  const toggleExpand = (id) => {
    setExpanded(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };
  
  // Renderizar se não houver dados
  if (loadingHistory) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loaderText}>Carregando histórico de compras...</Text>
      </View>
    );
  }
  
  if (history.length === 0 && !loadingHistory) {
    return (
      <Card style={styles.emptyCard}>
        <Card.Content>
          <Text style={styles.emptyText}>
            Não há histórico de compras para este cliente.
          </Text>
        </Card.Content>
      </Card>
    );
  }
  
  return (
    <View style={styles.container}>
      {/* Estatísticas gerais */}
      {stats && (
        <Card style={styles.statsCard}>
          <Card.Content>
            <Title style={styles.cardTitle}>Resumo de Compras</Title>
            
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.totalPurchases}</Text>
                <Text style={styles.statLabel}>Compras</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{formatCurrency(stats.totalSpent)}</Text>
                <Text style={styles.statLabel}>Total Gasto</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{formatCurrency(stats.averagePurchase)}</Text>
                <Text style={styles.statLabel}>Média por Compra</Text>
              </View>
            </View>
            
            <Divider style={styles.divider} />
            
            <View style={styles.preferenceSection}>
              <Title style={styles.sectionTitle}>Preferências</Title>
              
              {stats.favoriteProduct && (
                <View style={styles.preferenceRow}>
                  <Text style={styles.preferenceLabel}>Produto favorito:</Text>
                  <Text style={styles.preferenceValue}>{stats.favoriteProduct}</Text>
                </View>
              )}
              
              {stats.favoriteCategory && (
                <View style={styles.preferenceRow}>
                  <Text style={styles.preferenceLabel}>Categoria favorita:</Text>
                  <Text style={styles.preferenceValue}>{stats.favoriteCategory}</Text>
                </View>
              )}
              
              {stats.preferredPaymentMethod && (
                <View style={styles.preferenceRow}>
                  <Text style={styles.preferenceLabel}>Pagamento preferido:</Text>
                  <Text style={styles.preferenceValue}>{stats.preferredPaymentMethod}</Text>
                </View>
              )}
            </View>
          </Card.Content>
        </Card>
      )}
      
      {/* Histórico detalhado */}
      <Title style={styles.historyTitle}>Histórico de Compras</Title>
      
      {history.map(purchase => (
        <Card key={purchase.id} style={styles.purchaseCard}>
          <Card.Content>
            <View style={styles.purchaseHeader}>
              <View>
                <Text style={styles.purchaseDate}>{formatDate(purchase.date)}</Text>
                <Text style={styles.purchaseTotal}>{formatCurrency(purchase.total)}</Text>
              </View>
              
              <View style={styles.purchaseStatusContainer}>
                <Chip 
                  style={[
                    styles.statusChip, 
                    { backgroundColor: purchase.status === 'completed' ? theme.colors.success + '20' : theme.colors.warning + '20' }
                  ]}
                  textStyle={{ 
                    color: purchase.status === 'completed' ? theme.colors.success : theme.colors.warning 
                  }}
                >
                  {purchase.status === 'completed' ? 'Concluída' : 'Pendente'}
                </Chip>
                <Text style={styles.paymentMethod}>{purchase.paymentMethod}</Text>
              </View>
              
              <IconButton 
                icon={expanded[purchase.id] ? 'chevron-up' : 'chevron-down'} 
                size={24} 
                onPress={() => toggleExpand(purchase.id)}
              />
            </View>
            
            {expanded[purchase.id] && (
              <>
                <Divider style={styles.divider} />
                
                <View style={styles.itemsContainer}>
                  <Text style={styles.itemsTitle}>Itens da Compra:</Text>
                  
                  <DataTable>
                    <DataTable.Header>
                      <DataTable.Title>Produto</DataTable.Title>
                      <DataTable.Title numeric>Qtd</DataTable.Title>
                      <DataTable.Title numeric>Preço</DataTable.Title>
                      <DataTable.Title numeric>Total</DataTable.Title>
                    </DataTable.Header>
                    
                    {purchase.items.map((item, index) => (
                      <DataTable.Row key={index}>
                        <DataTable.Cell>{item.name}</DataTable.Cell>
                        <DataTable.Cell numeric>{item.quantity}</DataTable.Cell>
                        <DataTable.Cell numeric>{formatCurrency(item.price)}</DataTable.Cell>
                        <DataTable.Cell numeric>{formatCurrency(item.quantity * item.price)}</DataTable.Cell>
                      </DataTable.Row>
                    ))}
                  </DataTable>
                </View>
              </>
            )}
          </Card.Content>
        </Card>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingBottom: 16
  },
  loaderContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center'
  },
  loaderText: {
    marginTop: 16,
    color: theme.colors.primary,
    fontSize: 16
  },
  emptyCard: {
    marginVertical: 16
  },
  emptyText: {
    textAlign: 'center',
    color: theme.colors.placeholder
  },
  statsCard: {
    marginBottom: 16
  },
  cardTitle: {
    fontSize: 18,
    marginBottom: 8
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  statItem: {
    alignItems: 'center',
    paddingVertical: 8
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.primary
  },
  statLabel: {
    fontSize: 14,
    color: theme.colors.text
  },
  divider: {
    marginVertical: 12
  },
  preferenceSection: {
    marginTop: 8
  },
  sectionTitle: {
    fontSize: 16,
    marginBottom: 8
  },
  preferenceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8
  },
  preferenceLabel: {
    fontSize: 14,
    color: theme.colors.text
  },
  preferenceValue: {
    fontSize: 14,
    fontWeight: 'bold'
  },
  historyTitle: {
    fontSize: 18,
    marginVertical: 8
  },
  purchaseCard: {
    marginBottom: 12
  },
  purchaseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  purchaseDate: {
    fontSize: 14,
    color: theme.colors.text
  },
  purchaseTotal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.primary
  },
  purchaseStatusContainer: {
    alignItems: 'center'
  },
  statusChip: {
    marginBottom: 4
  },
  paymentMethod: {
    fontSize: 12,
    color: theme.colors.text
  },
  itemsContainer: {
    marginTop: 8
  },
  itemsTitle: {
    fontSize: 16,
    marginBottom: 8,
    fontWeight: 'bold'
  }
});

export default PurchaseHistoryComponent; 