import { useState, useEffect } from 'react';
import { Alert } from 'react-native';
import { firebase } from '../firebase/config';
import inventoryMovementService from '../services/inventoryMovementService';

/**
 * Hook para gerenciar o histórico de movimentações de inventário
 * Fornece funções para buscar, filtrar e analisar movimentações
 */
export const useInventoryHistory = (productId = null) => {
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all'); // 'all', 'in', 'out', 'adjustment'
  const [dateRange, setDateRange] = useState({
    startDate: null,
    endDate: null,
  });

  // Buscar movimentações com base nos filtros
  useEffect(() => {
    const fetchMovements = async () => {
      try {
        setLoading(true);
        setError(null);

        const options = {
          type: filter !== 'all' ? filter : null,
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
          limit: 50,
        };

        let result;
        if (productId) {
          // Buscar movimentações de um produto específico
          result = await inventoryMovementService.getProductMovements(productId, options.limit);
        } else {
          // Buscar todas as movimentações com filtros
          result = await inventoryMovementService.getAllMovements(options);
        }

        setMovements(result);
      } catch (err) {
        console.error('Erro ao buscar movimentações:', err);
        setError('Não foi possível carregar o histórico de movimentações.');
      } finally {
        setLoading(false);
      }
    };

    fetchMovements();
  }, [productId, filter, dateRange]);

  // Registrar uma nova movimentação
  const registerMovement = async (movementData) => {
    try {
      await inventoryMovementService.registerMovement(movementData);
      return true;
    } catch (err) {
      console.error('Erro ao registrar movimentação:', err);
      Alert.alert('Erro', 'Não foi possível registrar a movimentação.');
      return false;
    }
  };

  // Filtrar movimentações por tipo
  const filterByType = (type) => {
    setFilter(type);
  };

  // Definir intervalo de datas para filtro
  const setDateFilter = (startDate, endDate) => {
    setDateRange({ startDate, endDate });
  };

  // Calcular estatísticas de movimentações
  const getMovementStats = () => {
    if (movements.length === 0) {
      return {
        totalIn: 0,
        totalOut: 0,
        totalAdjustments: 0,
        mostMovedProducts: [],
      };
    }

    // Inicializar contadores
    let totalIn = 0;
    let totalOut = 0;
    let totalAdjustments = 0;
    const productCounts = {};

    // Calcular totais
    movements.forEach(movement => {
      if (movement.type === 'in') {
        totalIn += movement.quantity;
      } else if (movement.type === 'out') {
        totalOut += movement.quantity;
      } else if (movement.type === 'adjustment') {
        totalAdjustments++;
      }

      // Contar movimentações por produto
      if (movement.productId) {
        const productName = movement.productName || movement.productId;
        if (!productCounts[productName]) {
          productCounts[productName] = {
            name: productName,
            count: 0,
          };
        }
        productCounts[productName].count++;
      }
    });

    // Encontrar produtos mais movimentados
    const mostMovedProducts = Object.values(productCounts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      totalIn,
      totalOut,
      totalAdjustments,
      mostMovedProducts,
    };
  };

  return {
    movements,
    loading,
    error,
    filter,
    dateRange,
    registerMovement,
    filterByType,
    setDateFilter,
    getMovementStats,
  };
};