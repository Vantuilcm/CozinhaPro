import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import InventoryHistoryComponent from './InventoryHistoryComponent';
import { useTheme } from '../../hooks/useTheme';
import { useInventoryHistory } from '../../hooks/useInventoryHistory';

/**
 * Componente de seção de histórico para a tela de Inventário
 * Integra o componente de histórico de movimentações na tela de inventário
 */
const InventoryHistorySection = ({ productId = null }) => {
  const navigation = useNavigation();
  const { theme } = useTheme();

  const styles = StyleSheet.create({
    container: {
      marginHorizontal: 16,
      marginBottom: 16,
    },
  });

  const handleViewAllPress = () => {
    // Navegar para uma tela detalhada de histórico
    if (productId) {
      navigation.navigate('InventoryHistoryDetail', { productId });
    } else {
      navigation.navigate('InventoryHistoryDetail');
    }
  };

  return (
    <View style={styles.container}>
      <InventoryHistoryComponent 
        productId={productId} 
        limit={5} 
        onViewAllPress={handleViewAllPress} 
      />
    </View>
  );
};

export default InventoryHistorySection;