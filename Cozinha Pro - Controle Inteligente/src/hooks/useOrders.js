import { useState, useEffect, useCallback } from 'react';
import * as firestoreService from '../services/firestoreService';
import useFeedback from './useFeedback';

/**
 * Hook personalizado para gerenciar pedidos
 * @returns {Object} - Dados e funções para gerenciar pedidos
 */
const useOrders = () => {
  const { showSuccess, showError } = useFeedback();
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Buscar dados de pedidos
  const fetchOrdersData = useCallback(async () => {
    try {
      setLoading(true);
      
      // Buscar todos os pedidos
      const result = await firestoreService.getOrders({
        sort: { field: 'createdAt', direction: 'desc' }
      });
      
      setOrders(result.documents);
    } catch (error) {
      console.error('Erro ao buscar pedidos:', error);
      showError('Erro ao carregar pedidos');
      
      // Em caso de falha, carregar dados simulados para não quebrar a interface
      setOrders([
        { 
          id: '1', 
          customer: 'Maria Silva', 
          items: [
            { name: 'Bolo de Chocolate', quantity: 1, price: 45.00 },
            { name: 'Cupcakes', quantity: 12, price: 36.00 }
          ], 
          total: 81.00, 
          status: 'pending', 
          date: '2023-07-15', 
          deliveryDate: '2023-07-20', 
          paymentStatus: 'pending', 
          notes: 'Entregar após as 14h' 
        },
        { 
          id: '2', 
          customer: 'João Pereira', 
          items: [
            { name: 'Torta de Limão', quantity: 1, price: 40.00 }
          ], 
          total: 40.00, 
          status: 'confirmed', 
          date: '2023-07-16', 
          deliveryDate: '2023-07-18', 
          paymentStatus: 'paid', 
          notes: '' 
        },
        { 
          id: '3', 
          customer: 'Restaurante Sabor', 
          items: [
            { name: 'Pão de Queijo', quantity: 50, price: 75.00 },
            { name: 'Pão Francês', quantity: 30, price: 30.00 }
          ], 
          total: 105.00, 
          status: 'delivered', 
          date: '2023-07-10', 
          deliveryDate: '2023-07-10', 
          paymentStatus: 'paid', 
          notes: 'Cliente regular' 
        },
      ]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showError]);
  
  // Adicionar um novo pedido
  const addOrder = useCallback(async (orderData) => {
    try {
      if (!orderData.customer || !orderData.items || orderData.items.length === 0) {
        showError('Preencha os campos obrigatórios');
        return null;
      }
      
      // Calcular o total do pedido se não foi fornecido
      if (!orderData.total) {
        orderData.total = orderData.items.reduce(
          (sum, item) => sum + (item.quantity * item.price), 
          0
        );
      }
      
      // Adicionar data atual se não foi fornecida
      if (!orderData.date) {
        orderData.date = new Date().toISOString().split('T')[0];
      }
      
      // Status padrão
      if (!orderData.status) {
        orderData.status = 'pending';
      }
      
      // Status de pagamento padrão
      if (!orderData.paymentStatus) {
        orderData.paymentStatus = 'pending';
      }
      
      // Criar pedido no Firestore
      const result = await firestoreService.createOrder(orderData);
      
      // Atualizar estado local
      setOrders(prev => [result, ...prev]);
      
      showSuccess('Pedido criado com sucesso');
      return result;
    } catch (error) {
      console.error('Erro ao criar pedido:', error);
      showError('Erro ao criar pedido');
      return null;
    }
  }, [showError, showSuccess]);
  
  // Atualizar um pedido existente
  const updateOrder = useCallback(async (orderId, orderData) => {
    try {
      // Atualizar no Firestore
      await firestoreService.updateOrder(orderId, orderData);
      
      // Atualizar estado local
      setOrders(prev => prev.map(order => 
        order.id === orderId ? { ...order, ...orderData } : order
      ));
      
      showSuccess('Pedido atualizado com sucesso');
      return true;
    } catch (error) {
      console.error('Erro ao atualizar pedido:', error);
      showError('Erro ao atualizar pedido');
      return false;
    }
  }, [showError, showSuccess]);
  
  // Remover um pedido
  const removeOrder = useCallback(async (orderId) => {
    try {
      // Remover do Firestore
      await firestoreService.deleteOrder(orderId);
      
      // Atualizar estado local
      setOrders(prev => prev.filter(order => order.id !== orderId));
      
      showSuccess('Pedido removido com sucesso');
      return true;
    } catch (error) {
      console.error('Erro ao remover pedido:', error);
      showError('Erro ao remover pedido');
      return false;
    }
  }, [showError, showSuccess]);
  
  // Atualizar status do pedido
  const updateOrderStatus = useCallback(async (orderId, status) => {
    try {
      // Atualizar no Firestore
      await firestoreService.updateOrder(orderId, { status });
      
      // Atualizar estado local
      setOrders(prev => prev.map(order => 
        order.id === orderId ? { ...order, status } : order
      ));
      
      showSuccess('Status do pedido atualizado');
      return true;
    } catch (error) {
      console.error('Erro ao atualizar status do pedido:', error);
      showError('Erro ao atualizar status');
      return false;
    }
  }, [showError, showSuccess]);
  
  // Atualizar status de pagamento
  const updatePaymentStatus = useCallback(async (orderId, paymentStatus) => {
    try {
      // Atualizar no Firestore
      await firestoreService.updateOrder(orderId, { paymentStatus });
      
      // Atualizar estado local
      setOrders(prev => prev.map(order => 
        order.id === orderId ? { ...order, paymentStatus } : order
      ));
      
      showSuccess('Status de pagamento atualizado');
      return true;
    } catch (error) {
      console.error('Erro ao atualizar status de pagamento:', error);
      showError('Erro ao atualizar pagamento');
      return false;
    }
  }, [showError, showSuccess]);
  
  // Filtrar pedidos
  const getFilteredOrders = useCallback(() => {
    let filtered = [...orders];
    
    // Aplicar filtro de status
    if (statusFilter !== 'all') {
      filtered = filtered.filter(order => order.status === statusFilter);
    }
    
    // Aplicar filtro de busca
    if (searchQuery) {
      filtered = filtered.filter(order => 
        order.customer?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.id?.includes(searchQuery)
      );
    }
    
    // Ordenar por data (mais recentes primeiro)
    return filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [orders, statusFilter, searchQuery]);
  
  // Obter contagem de pedidos por status
  const getOrderCountByStatus = useCallback((status) => {
    return orders.filter(order => order.status === status).length;
  }, [orders]);
  
  // Atualizar dados (pull-to-refresh)
  const refreshOrders = useCallback(() => {
    setRefreshing(true);
    fetchOrdersData();
  }, [fetchOrdersData]);
  
  // Formatar valores monetários
  const formatCurrency = (value) => {
    return `R$ ${parseFloat(value).toFixed(2)}`;
  };
  
  // Formatar data
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR');
  };
  
  // Obter label do status
  const getStatusLabel = (status) => {
    switch (status) {
      case 'pending':
        return 'Pendente';
      case 'confirmed':
        return 'Confirmado';
      case 'in_production':
        return 'Em Produção';
      case 'ready':
        return 'Pronto';
      case 'delivered':
        return 'Entregue';
      case 'cancelled':
        return 'Cancelado';
      default:
        return status;
    }
  };
  
  // Obter cor do status
  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return '#ff9800'; // warning
      case 'confirmed':
        return '#2196f3'; // info
      case 'in_production':
        return '#9c27b0'; // accent
      case 'ready':
        return '#4caf50'; // success
      case 'delivered':
        return '#3f51b5'; // primary
      case 'cancelled':
        return '#f44336'; // error
      default:
        return '#757575'; // text
    }
  };
  
  // Carregar dados quando o hook for inicializado
  useEffect(() => {
    fetchOrdersData();
  }, [fetchOrdersData]);
  
  return {
    orders,
    loading,
    refreshing,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    refreshOrders,
    addOrder,
    updateOrder,
    removeOrder,
    updateOrderStatus,
    updatePaymentStatus,
    getFilteredOrders,
    getOrderCountByStatus,
    formatCurrency,
    formatDate,
    getStatusLabel,
    getStatusColor
  };
};

export default useOrders; 