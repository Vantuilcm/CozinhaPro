import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { firebase } from '../../firebase/config';
import { useTheme } from '../../hooks/useTheme';

/**
 * Componente de histórico de movimentações de inventário
 * Exibe entradas, saídas e ajustes de estoque com detalhes e filtros
 */
const InventoryHistoryComponent = ({ productId, limit = 10, onViewAllPress, hideViewAll = false }) => {
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all', 'in', 'out', 'adjustment'
  const { theme } = useTheme();

  // Cores baseadas no tema atual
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
    },
    filterButton: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 16,
      marginRight: 8,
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
    movementItem: {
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
    inIconContainer: {
      backgroundColor: `${theme.successColor}20`,
    },
    outIconContainer: {
      backgroundColor: `${theme.dangerColor}20`,
    },
    adjustmentIconContainer: {
      backgroundColor: `${theme.warningColor}20`,
    },
    movementContent: {
      flex: 1,
    },
    movementTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.textColor,
      marginBottom: 4,
    },
    movementDetails: {
      fontSize: 14,
      color: theme.secondaryTextColor,
    },
    movementTime: {
      fontSize: 12,
      color: theme.tertiaryTextColor,
      marginTop: 4,
    },
    quantityContainer: {
      alignItems: 'flex-end',
    },
    quantityText: {
      fontSize: 16,
      fontWeight: 'bold',
    },
    inQuantity: {
      color: theme.successColor,
    },
    outQuantity: {
      color: theme.dangerColor,
    },
    adjustmentQuantity: {
      color: theme.warningColor,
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

  useEffect(() => {
    let movementsRef = firebase.firestore().collection('inventory_movements')
      .orderBy('timestamp', 'desc');
    
    // Filtrar por produto específico se fornecido
    if (productId) {
      movementsRef = movementsRef.where('productId', '==', productId);
    }
    
    // Filtrar por tipo de movimento se não for 'all'
    if (filter !== 'all') {
      movementsRef = movementsRef.where('type', '==', filter);
    }
    
    // Limitar quantidade de resultados
    movementsRef = movementsRef.limit(limit);

    const unsubscribe = movementsRef.onSnapshot(
      async (querySnapshot) => {
        const movementsArray = [];
        
        // Processar documentos
        const promises = querySnapshot.docs.map(async (doc) => {
          const movement = doc.data();
          movement.id = doc.id;
          
          // Buscar informações do produto
          if (movement.productId) {
            try {
              const productDoc = await firebase.firestore()
                .collection('products')
                .doc(movement.productId)
                .get();
                
              if (productDoc.exists) {
                movement.productName = productDoc.data().name;
                movement.productUnit = productDoc.data().unit;
              }
            } catch (error) {
              console.error('Erro ao buscar produto:', error);
            }
          }
          
          // Buscar informações do usuário que realizou a operação
          if (movement.userId) {
            try {
              const userDoc = await firebase.firestore()
                .collection('users')
                .doc(movement.userId)
                .get();
                
              if (userDoc.exists) {
                movement.userName = userDoc.data().fullName || userDoc.data().email;
              }
            } catch (error) {
              console.error('Erro ao buscar usuário:', error);
            }
          }
          
          return movement;
        });
        
        const results = await Promise.all(promises);
        setMovements(results);
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao buscar movimentações:', error);
        setLoading(false);
      }
    );

    // Limpar listener quando o componente for desmontado
    return () => unsubscribe();
  }, [productId, filter, limit]);

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return '';
    
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('pt-BR') + ' ' + date.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getMovementIcon = (type) => {
    switch (type) {
      case 'in':
        return <Ionicons name="arrow-down-outline" size={20} color={theme.successColor} />;
      case 'out':
        return <Ionicons name="arrow-up-outline" size={20} color={theme.dangerColor} />;
      case 'adjustment':
        return <Ionicons name="sync-outline" size={20} color={theme.warningColor} />;
      default:
        return <Ionicons name="swap-vertical-outline" size={20} color={theme.primaryColor} />;
    }
  };

  const getIconContainerStyle = (type) => {
    switch (type) {
      case 'in':
        return styles.inIconContainer;
      case 'out':
        return styles.outIconContainer;
      case 'adjustment':
        return styles.adjustmentIconContainer;
      default:
        return {};
    }
  };

  const getQuantityStyle = (type) => {
    switch (type) {
      case 'in':
        return styles.inQuantity;
      case 'out':
        return styles.outQuantity;
      case 'adjustment':
        return styles.adjustmentQuantity;
      default:
        return {};
    }
  };

  const getMovementTitle = (movement) => {
    switch (movement.type) {
      case 'in':
        return `Entrada de ${movement.productName || 'produto'}`;
      case 'out':
        return `Saída de ${movement.productName || 'produto'}`;
      case 'adjustment':
        return `Ajuste de ${movement.productName || 'produto'}`;
      default:
        return movement.productName || 'Movimentação';
    }
  };

  const getMovementDetails = (movement) => {
    let details = '';
    
    if (movement.userName) {
      details += `Por: ${movement.userName}`;
    }
    
    if (movement.reason) {
      details += details ? ` • ${movement.reason}` : movement.reason;
    }
    
    if (movement.reference) {
      details += details ? ` • Ref: ${movement.reference}` : `Ref: ${movement.reference}`;
    }
    
    return details || 'Sem detalhes adicionais';
  };

  const formatQuantity = (quantity, type, unit) => {
    const prefix = type === 'in' ? '+' : type === 'out' ? '-' : '';
    return `${prefix}${quantity} ${unit || ''}`;
  };

  const renderMovementItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.movementItem} 
      onPress={() => {}}
    >
      <View style={[styles.iconContainer, getIconContainerStyle(item.type)]}>
        {getMovementIcon(item.type)}
      </View>
      <View style={styles.movementContent}>
        <Text style={styles.movementTitle}>
          {getMovementTitle(item)}
        </Text>
        <Text style={styles.movementDetails}>
          {getMovementDetails(item)}
        </Text>
        <Text style={styles.movementTime}>
          {formatTimestamp(item.timestamp)}
        </Text>
      </View>
      <View style={styles.quantityContainer}>
        <Text style={[styles.quantityText, getQuantityStyle(item.type)]}>
          {formatQuantity(item.quantity, item.type, item.productUnit)}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const EmptyMovements = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="list-outline" size={40} color={theme.tertiaryTextColor} />
      <Text style={styles.emptyText}>Nenhuma movimentação encontrada</Text>
    </View>
  );

  const FilterButton = ({ title, value }) => (
    <TouchableOpacity 
      style={[styles.filterButton, filter === value && styles.filterButtonActive]}
      onPress={() => setFilter(value)}
    >
      <Text style={[styles.filterText, filter === value && styles.filterTextActive]}>
        {title}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Histórico de Movimentações</Text>
        {onViewAllPress && !hideViewAll && (
          <TouchableOpacity style={styles.viewAllButton} onPress={onViewAllPress}>
            <Text style={styles.viewAllText}>Ver tudo</Text>
            <Ionicons name="chevron-forward" size={16} color={theme.primaryColor} />
          </TouchableOpacity>
        )}
      </View>
      
      <View style={styles.filterContainer}>
        <FilterButton title="Todos" value="all" />
        <FilterButton title="Entradas" value="in" />
        <FilterButton title="Saídas" value="out" />
        <FilterButton title="Ajustes" value="adjustment" />
      </View>
      
      {loading ? (
        <ActivityIndicator size="small" color={theme.primaryColor} style={{ padding: 20 }} />
      ) : (
        <FlatList
          data={movements}
          renderItem={renderMovementItem}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={EmptyMovements}
          scrollEnabled={false}
        />
      )}
    </View>
  );
};

export default InventoryHistoryComponent;