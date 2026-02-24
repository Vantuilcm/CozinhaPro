import { useState, useEffect, useCallback } from 'react';
import * as firestoreService from '../services/firestoreService';
import useFeedback from './useFeedback';
import useCache from './useCache';

/**
 * Hook personalizado para gerenciar os dados de clientes
 * @returns {Object} - Dados e funções para gerenciar clientes
 */
const useCustomers = () => {
  const { showError, showSuccess } = useFeedback();
  const { withCache, clearCache, removeItem } = useCache();
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [purchaseHistory, setPurchaseHistory] = useState({});
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [loyaltyLevels] = useState([
    { id: 'bronze', name: 'Bronze', minPoints: 0, discount: 0, color: '#CD7F32' },
    { id: 'silver', name: 'Prata', minPoints: 100, discount: 5, color: '#C0C0C0' },
    { id: 'gold', name: 'Ouro', minPoints: 250, discount: 10, color: '#FFD700' },
    { id: 'platinum', name: 'Platina', minPoints: 500, discount: 15, color: '#E5E4E2' },
    { id: 'diamond', name: 'Diamante', minPoints: 1000, discount: 20, color: '#B9F2FF' }
  ]);
  
  // Segmentação de clientes
  const [segments, setSegments] = useState([]);
  const [customerSegments, setCustomerSegments] = useState({});
  const [loadingSegments, setLoadingSegments] = useState(false);
  const [selectedSegment, setSelectedSegment] = useState(null);
  
  // Buscar dados de clientes
  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      
      // Usar o cache para buscar clientes
      const { data, fromCache } = await withCache(
        'customers', 
        async () => {
          // Buscar todos os clientes
          const result = await firestoreService.getCustomers({
            sort: { field: 'name', direction: 'asc' }
          });
          
          // Adicionar pontos de fidelidade e nível se não existirem
          return result.documents.map(customer => ({
            ...customer,
            loyaltyPoints: customer.loyaltyPoints || 0,
            loyaltyLevel: customer.loyaltyLevel || 'bronze'
          }));
        },
        { ttl: 300000 } // Cache válido por 5 minutos
      );
      
      // Se temos dados, atualizar o estado
      if (data) {
        setCustomers(data);
        
        // Mostrar feedback se estamos carregando do cache
        if (fromCache && !refreshing) {
          console.log('Dados de clientes carregados do cache');
        }
      } else {
        // Em caso de falha, carregar dados simulados para não quebrar a interface
        setCustomers([
          { id: '1', name: 'Maria Silva', phone: '(11) 98765-4321', email: 'maria@email.com', address: 'Rua das Flores, 123', notes: 'Prefere bolos sem lactose', lastPurchase: '2023-07-01', totalPurchases: 5, loyaltyPoints: 120, loyaltyLevel: 'silver' },
          { id: '2', name: 'João Pereira', phone: '(11) 91234-5678', email: 'joao@email.com', address: 'Av. Principal, 456', notes: 'Cliente desde 2022', lastPurchase: '2023-07-05', totalPurchases: 3, loyaltyPoints: 50, loyaltyLevel: 'bronze' },
          { id: '3', name: 'Ana Souza', phone: '(11) 99876-5432', email: 'ana@email.com', address: 'Rua do Comércio, 789', notes: 'Aniversário em 15/08', lastPurchase: '2023-06-28', totalPurchases: 8, loyaltyPoints: 280, loyaltyLevel: 'gold' },
          { id: '4', name: 'Restaurante Sabor', phone: '(11) 3456-7890', email: 'contato@restaurantesabor.com', address: 'Av. Gastronômica, 100', notes: 'Pedidos semanais de pães', lastPurchase: '2023-07-10', totalPurchases: 12, loyaltyPoints: 540, loyaltyLevel: 'platinum' },
          { id: '5', name: 'Café Central', phone: '(11) 3567-8901', email: 'cafe@cafecentral.com', address: 'Rua do Centro, 50', notes: 'Fornecimento diário de doces', lastPurchase: '2023-07-12', totalPurchases: 20, loyaltyPoints: 750, loyaltyLevel: 'platinum' },
        ]);
        showError('Erro ao carregar dados de clientes');
      }
    } catch (error) {
      console.error('Erro ao buscar clientes:', error);
      showError('Erro ao carregar dados de clientes');
      
      // Em caso de falha, carregar dados simulados para não quebrar a interface
      setCustomers([
        { id: '1', name: 'Maria Silva', phone: '(11) 98765-4321', email: 'maria@email.com', address: 'Rua das Flores, 123', notes: 'Prefere bolos sem lactose', lastPurchase: '2023-07-01', totalPurchases: 5, loyaltyPoints: 120, loyaltyLevel: 'silver' },
        { id: '2', name: 'João Pereira', phone: '(11) 91234-5678', email: 'joao@email.com', address: 'Av. Principal, 456', notes: 'Cliente desde 2022', lastPurchase: '2023-07-05', totalPurchases: 3, loyaltyPoints: 50, loyaltyLevel: 'bronze' },
        { id: '3', name: 'Ana Souza', phone: '(11) 99876-5432', email: 'ana@email.com', address: 'Rua do Comércio, 789', notes: 'Aniversário em 15/08', lastPurchase: '2023-06-28', totalPurchases: 8, loyaltyPoints: 280, loyaltyLevel: 'gold' },
        { id: '4', name: 'Restaurante Sabor', phone: '(11) 3456-7890', email: 'contato@restaurantesabor.com', address: 'Av. Gastronômica, 100', notes: 'Pedidos semanais de pães', lastPurchase: '2023-07-10', totalPurchases: 12, loyaltyPoints: 540, loyaltyLevel: 'platinum' },
        { id: '5', name: 'Café Central', phone: '(11) 3567-8901', email: 'cafe@cafecentral.com', address: 'Rua do Centro, 50', notes: 'Fornecimento diário de doces', lastPurchase: '2023-07-12', totalPurchases: 20, loyaltyPoints: 750, loyaltyLevel: 'platinum' },
      ]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [withCache, showError, refreshing]);
  
  // Adicionar um novo cliente
  const addCustomer = useCallback(async (customerData) => {
    try {
      if (!customerData.name || !customerData.phone) {
        showError('Preencha pelo menos o nome e telefone do cliente');
        return null;
      }
      
      // Adicionar dados de fidelidade iniciais
      const customerWithLoyalty = {
        ...customerData,
        loyaltyPoints: customerData.loyaltyPoints || 0,
        loyaltyLevel: 'bronze',
        totalPurchases: customerData.totalPurchases || 0
      };
      
      // Criar cliente no Firestore
      const result = await firestoreService.createCustomer(customerWithLoyalty);
      
      // Atualizar estado local
      setCustomers(prev => [...prev, result].sort((a, b) => a.name.localeCompare(b.name)));
      
      // Invalidar cache de clientes
      removeItem('customers');
      
      showSuccess('Cliente adicionado com sucesso');
      return result;
    } catch (error) {
      console.error('Erro ao adicionar cliente:', error);
      showError('Erro ao adicionar cliente');
      return null;
    }
  }, [showError, showSuccess, removeItem]);
  
  // Atualizar um cliente existente
  const updateCustomer = useCallback(async (customerId, customerData) => {
    try {
      // Atualizar no Firestore
      await firestoreService.updateCustomer(customerId, customerData);
      
      // Atualizar estado local
      setCustomers(prev => 
        prev.map(customer => 
          customer.id === customerId ? { ...customer, ...customerData } : customer
        ).sort((a, b) => a.name.localeCompare(b.name))
      );
      
      // Invalidar cache de clientes e histórico específico
      removeItem('customers');
      removeItem(`customer_history_${customerId}`);
      
      showSuccess('Cliente atualizado com sucesso');
      return true;
    } catch (error) {
      console.error('Erro ao atualizar cliente:', error);
      showError('Erro ao atualizar cliente');
      return false;
    }
  }, [showError, showSuccess, removeItem]);
  
  // Remover um cliente
  const removeCustomer = useCallback(async (customerId) => {
    try {
      // Remover do Firestore
      await firestoreService.deleteCustomer(customerId);
      
      // Atualizar estado local
      setCustomers(prev => prev.filter(customer => customer.id !== customerId));
      
      // Limpar cache relacionado ao cliente
      removeItem('customers');
      removeItem(`customer_history_${customerId}`);
      removeItem(`customer_stats_${customerId}`);
      
      showSuccess('Cliente removido com sucesso');
      return true;
    } catch (error) {
      console.error('Erro ao remover cliente:', error);
      showError('Erro ao remover cliente');
      return false;
    }
  }, [showError, showSuccess, removeItem]);
  
  // Adicionar pontos de fidelidade
  const addLoyaltyPoints = useCallback(async (customerId, points) => {
    try {
      // Buscar cliente atual
      const customer = customers.find(c => c.id === customerId);
      if (!customer) {
        showError('Cliente não encontrado');
        return false;
      }
      
      // Calcular novos pontos
      const newPoints = (customer.loyaltyPoints || 0) + points;
      
      // Determinar novo nível com base nos pontos
      let newLevel = customer.loyaltyLevel || 'bronze';
      
      for (const level of loyaltyLevels) {
        if (newPoints >= level.minPoints) {
          newLevel = level.id;
        } else {
          break;
        }
      }
      
      // Preparar dados para atualização
      const updatedData = {
        loyaltyPoints: newPoints,
        loyaltyLevel: newLevel
      };
      
      // Verificar se subiu de nível
      const levelChanged = newLevel !== customer.loyaltyLevel;
      
      // Atualizar no Firestore
      await firestoreService.updateCustomer(customerId, updatedData);
      
      // Atualizar estado local
      setCustomers(prev => 
        prev.map(c => 
          c.id === customerId ? { ...c, ...updatedData } : c
        )
      );
      
      // Feedback específico para mudança de nível
      if (levelChanged) {
        const newLevelName = loyaltyLevels.find(l => l.id === newLevel)?.name || newLevel;
        showSuccess(`Cliente subiu para o nível ${newLevelName}!`);
      } else {
        showSuccess(`${points} pontos adicionados com sucesso!`);
      }
      
      return { 
        success: true, 
        newPoints, 
        newLevel, 
        levelChanged 
      };
    } catch (error) {
      console.error('Erro ao adicionar pontos de fidelidade:', error);
      showError('Erro ao adicionar pontos de fidelidade');
      return false;
    }
  }, [customers, loyaltyLevels, showError, showSuccess]);
  
  // Usar pontos de fidelidade (para resgatar recompensas)
  const useLoyaltyPoints = useCallback(async (customerId, pointsToUse) => {
    try {
      // Buscar cliente atual
      const customer = customers.find(c => c.id === customerId);
      if (!customer) {
        showError('Cliente não encontrado');
        return false;
      }
      
      // Verificar se tem pontos suficientes
      if ((customer.loyaltyPoints || 0) < pointsToUse) {
        showError('Pontos insuficientes para esta operação');
        return false;
      }
      
      // Calcular novos pontos
      const newPoints = customer.loyaltyPoints - pointsToUse;
      
      // Determinar novo nível com base nos pontos
      let newLevel = 'bronze';
      
      for (const level of loyaltyLevels) {
        if (newPoints >= level.minPoints) {
          newLevel = level.id;
        } else {
          break;
        }
      }
      
      // Preparar dados para atualização
      const updatedData = {
        loyaltyPoints: newPoints,
        loyaltyLevel: newLevel
      };
      
      // Verificar se desceu de nível
      const levelChanged = newLevel !== customer.loyaltyLevel;
      
      // Atualizar no Firestore
      await firestoreService.updateCustomer(customerId, updatedData);
      
      // Atualizar estado local
      setCustomers(prev => 
        prev.map(c => 
          c.id === customerId ? { ...c, ...updatedData } : c
        )
      );
      
      showSuccess(`${pointsToUse} pontos utilizados com sucesso!`);
      
      return { 
        success: true, 
        newPoints, 
        newLevel, 
        levelChanged 
      };
    } catch (error) {
      console.error('Erro ao usar pontos de fidelidade:', error);
      showError('Erro ao usar pontos de fidelidade');
      return false;
    }
  }, [customers, loyaltyLevels, showError, showSuccess]);
  
  // Retornar dados do nível atual de fidelidade do cliente
  const getCustomerLoyaltyInfo = useCallback((customerId) => {
    const customer = customers.find(c => c.id === customerId);
    if (!customer) return null;
    
    const level = loyaltyLevels.find(l => l.id === customer.loyaltyLevel) || loyaltyLevels[0];
    const nextLevel = loyaltyLevels.find(l => l.id !== level.id && l.minPoints > level.minPoints && 
      (customer.loyaltyPoints < l.minPoints)) || null;
    
    return {
      currentLevel: level,
      pointsToNextLevel: nextLevel ? nextLevel.minPoints - customer.loyaltyPoints : 0,
      nextLevel: nextLevel,
      discount: level.discount
    };
  }, [customers, loyaltyLevels]);
  
  // Calcular as estatísticas de fidelidade
  const getLoyaltyStatistics = useCallback(() => {
    const totalCustomers = customers.length;
    const loyaltyDistribution = {};
    let totalPoints = 0;
    
    // Inicializar contagem para cada nível
    loyaltyLevels.forEach(level => {
      loyaltyDistribution[level.id] = 0;
    });
    
    // Contar clientes por nível e somar pontos
    customers.forEach(customer => {
      const level = customer.loyaltyLevel || 'bronze';
      loyaltyDistribution[level] = (loyaltyDistribution[level] || 0) + 1;
      totalPoints += customer.loyaltyPoints || 0;
    });
    
    return {
      totalCustomers,
      loyaltyDistribution,
      totalPoints,
      averagePoints: totalCustomers > 0 ? totalPoints / totalCustomers : 0
    };
  }, [customers, loyaltyLevels]);
  
  // Filtrar clientes por busca
  const getFilteredCustomers = useCallback(() => {
    // Filtrar por segmento selecionado
    let filtered = customers;
    
    if (selectedSegment) {
      filtered = filtered.filter(customer => 
        customerSegments[customer.id]?.includes(selectedSegment)
      );
    }
    
    // Filtrar por termo de busca
    if (!searchQuery) return filtered;
    
    const query = searchQuery.toLowerCase();
    return filtered.filter(customer => 
      customer.name.toLowerCase().includes(query) ||
      customer.phone.toLowerCase().includes(query) ||
      customer.email?.toLowerCase().includes(query) ||
      customer.address?.toLowerCase().includes(query) ||
      customer.notes?.toLowerCase().includes(query)
    );
  }, [customers, searchQuery, selectedSegment, customerSegments]);
  
  // Formatar data
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR');
  };
  
  // Obter histórico de compras de um cliente específico
  const getCustomerPurchaseHistory = useCallback(async (customerId) => {
    try {
      setLoadingHistory(true);
      
      // Verificar se já temos o histórico em cache
      if (purchaseHistory[customerId]) {
        setLoadingHistory(false);
        return purchaseHistory[customerId];
      }
      
      // Usar o cache para buscar histórico de compras
      const { data } = await withCache(
        `customer_history_${customerId}`,
        async () => {
          // Buscar o cliente para obter o nome
          const customer = customers.find(c => c.id === customerId);
          if (!customer) {
            return [];
          }
          
          // Buscar vendas do cliente pelo nome
          const result = await firestoreService.getSales({
            filters: [
              { field: 'customer', operator: '==', value: customer.name }
            ],
            sort: { field: 'date', direction: 'desc' }
          });
          
          return result.documents || [];
        },
        { ttl: 600000 } // Cache válido por 10 minutos
      );
      
      // Atualizar cache local
      const history = data || [];
      setPurchaseHistory(prev => ({
        ...prev,
        [customerId]: history
      }));
      
      setLoadingHistory(false);
      return history;
    } catch (error) {
      console.error('Erro ao buscar histórico de compras:', error);
      showError('Erro ao carregar histórico de compras');
      setLoadingHistory(false);
      
      // Dados simulados em caso de erro
      const mockHistory = [
        { 
          id: '1', 
          date: '2023-07-12', 
          items: [
            { name: 'Bolo de Chocolate', quantity: 1, price: 45.00 },
            { name: 'Cupcakes', quantity: 6, price: 5.00 }
          ], 
          total: 75.00, 
          paymentMethod: 'Dinheiro', 
          status: 'completed' 
        },
        { 
          id: '2', 
          date: '2023-07-05', 
          items: [
            { name: 'Torta de Limão', quantity: 1, price: 40.00 }
          ], 
          total: 40.00, 
          paymentMethod: 'Cartão de Crédito', 
          status: 'completed' 
        },
        { 
          id: '3', 
          date: '2023-06-28', 
          items: [
            { name: 'Pão de Queijo', quantity: 10, price: 1.50 }
          ], 
          total: 15.00, 
          paymentMethod: 'Pix', 
          status: 'completed' 
        }
      ];
      
      setPurchaseHistory(prev => ({
        ...prev,
        [customerId]: mockHistory
      }));
      
      return mockHistory;
    }
  }, [customers, purchaseHistory, showError, withCache]);
  
  // Obter estatísticas de compras do cliente
  const getCustomerPurchaseStats = useCallback(async (customerId) => {
    try {
      // Usar o cache para estatísticas
      const { data } = await withCache(
        `customer_stats_${customerId}`,
        async () => {
          // Obter histórico de compras
          const history = await getCustomerPurchaseHistory(customerId);
          
          // Calcular estatísticas
          let totalSpent = 0;
          let totalItems = 0;
          let itemCategories = {};
          let favoriteProducts = {};
          let preferredPaymentMethod = {};
          
          history.forEach(purchase => {
            // Somar total gasto
            totalSpent += purchase.total;
            
            // Contar itens e categorias
            purchase.items.forEach(item => {
              totalItems += item.quantity;
              
              // Contar por categoria
              const category = item.category || 'Sem categoria';
              itemCategories[category] = (itemCategories[category] || 0) + (item.quantity * item.price);
              
              // Contar produtos favoritos
              favoriteProducts[item.name] = (favoriteProducts[item.name] || 0) + item.quantity;
            });
            
            // Contar métodos de pagamento
            preferredPaymentMethod[purchase.paymentMethod] = (preferredPaymentMethod[purchase.paymentMethod] || 0) + 1;
          });
          
          // Encontrar categoria favorita
          let favoriteCategory = { name: '', amount: 0 };
          Object.entries(itemCategories).forEach(([name, amount]) => {
            if (amount > favoriteCategory.amount) {
              favoriteCategory = { name, amount };
            }
          });
          
          // Encontrar produto favorito
          let favoriteProduct = { name: '', quantity: 0 };
          Object.entries(favoriteProducts).forEach(([name, quantity]) => {
            if (quantity > favoriteProduct.quantity) {
              favoriteProduct = { name, quantity };
            }
          });
          
          // Encontrar método de pagamento preferido
          let favoritePayment = { method: '', count: 0 };
          Object.entries(preferredPaymentMethod).forEach(([method, count]) => {
            if (count > favoritePayment.count) {
              favoritePayment = { method, count };
            }
          });
          
          return {
            totalPurchases: history.length,
            totalSpent,
            averagePurchase: history.length > 0 ? totalSpent / history.length : 0,
            totalItems,
            favoriteCategory: favoriteCategory.name,
            favoriteProduct: favoriteProduct.name,
            preferredPaymentMethod: favoritePayment.method
          };
        },
        { ttl: 1800000 } // Cache válido por 30 minutos
      );
      
      return data || {
        totalPurchases: 0,
        totalSpent: 0,
        averagePurchase: 0,
        totalItems: 0,
        favoriteCategory: '',
        favoriteProduct: '',
        preferredPaymentMethod: ''
      };
    } catch (error) {
      console.error('Erro ao calcular estatísticas de compras:', error);
      return {
        totalPurchases: 0,
        totalSpent: 0,
        averagePurchase: 0,
        totalItems: 0,
        favoriteCategory: '',
        favoriteProduct: '',
        preferredPaymentMethod: ''
      };
    }
  }, [getCustomerPurchaseHistory, withCache]);
  
  // Limpar cache de histórico de compras
  const clearPurchaseHistory = useCallback(() => {
    setPurchaseHistory({});
    // Limpar todos os caches relacionados à histórico
    clearCache();
  }, [clearCache]);
  
  // Obter segmentos de um cliente
  const getCustomerSegments = useCallback((customerId) => {
    const customerSegmentIds = customerSegments[customerId] || [];
    return segments.filter(segment => customerSegmentIds.includes(segment.id));
  }, [segments, customerSegments]);
  
  // Buscar segmentos
  const fetchSegments = useCallback(async () => {
    try {
      setLoadingSegments(true);
      
      // Usar o cache para buscar segmentos
      const { data: segmentsData } = await withCache(
        'customer_segments',
        async () => {
          // Buscar todos os segmentos
          const result = await firestoreService.getCollection('customer_segments', {
            sort: { field: 'name', direction: 'asc' }
          });
          
          return result.documents || [];
        },
        { ttl: 600000 } // Cache válido por 10 minutos
      );
      
      setSegments(segmentsData || []);
      
      // Usar o cache para buscar mapeamentos
      const { data: mappingsData } = await withCache(
        'customer_segment_mappings',
        async () => {
          // Buscar mapeamento de clientes para segmentos
          const mappingResult = await firestoreService.getCollection('customer_segment_mappings');
          
          // Processar mapeamentos para formato { customerId: [segmentId1, segmentId2, ...] }
          const mappings = {};
          for (const mapping of mappingResult.documents || []) {
            if (mapping.customerId && mapping.segmentId) {
              if (!mappings[mapping.customerId]) {
                mappings[mapping.customerId] = [];
              }
              mappings[mapping.customerId].push(mapping.segmentId);
            }
          }
          
          return mappings;
        },
        { ttl: 600000 } // Cache válido por 10 minutos
      );
      
      setCustomerSegments(mappingsData || {});
      
    } catch (error) {
      console.error('Erro ao buscar segmentos:', error);
      showError('Erro ao carregar segmentos de clientes');
      
      // Em caso de falha, carregar dados simulados para não quebrar a interface
      setSegments([
        { id: '1', name: 'VIP', description: 'Clientes de alto valor', color: '#FFD700', criteria: 'Mais de 10 compras' },
        { id: '2', name: 'Padarias', description: 'Estabelecimentos de revenda', color: '#C0C0C0', criteria: 'Compras semanais' },
        { id: '3', name: 'Eventos', description: 'Clientes de festas e eventos', color: '#CD7F32', criteria: 'Compras sazonais' },
        { id: '4', name: 'Bolos', description: 'Compradores frequentes de bolos', color: '#E5E4E2', criteria: 'Prefere bolos' },
        { id: '5', name: 'Novos', description: 'Clientes recentes', color: '#B9F2FF', criteria: 'Menos de 3 meses' }
      ]);
      
      setCustomerSegments({
        '1': ['1', '4'],
        '2': ['3'],
        '3': ['1', '5'],
        '4': ['2'],
        '5': ['2', '4']
      });
    } finally {
      setLoadingSegments(false);
    }
  }, [withCache, showError]);
  
  // Criar um novo segmento
  const createSegment = useCallback(async (segmentData) => {
    try {
      if (!segmentData.name) {
        showError('É necessário fornecer um nome para o segmento');
        return null;
      }
      
      // Criar segmento no Firestore
      const result = await firestoreService.createDocument('customer_segments', segmentData);
      
      // Atualizar estado local
      setSegments(prev => [...prev, result].sort((a, b) => a.name.localeCompare(b.name)));
      
      // Invalidar cache de segmentos
      removeItem('customer_segments');
      
      showSuccess('Segmento criado com sucesso');
      return result;
    } catch (error) {
      console.error('Erro ao criar segmento:', error);
      showError('Erro ao criar segmento');
      return null;
    }
  }, [showError, showSuccess, removeItem]);
  
  // Atualizar um segmento
  const updateSegment = useCallback(async (segmentId, segmentData) => {
    try {
      // Atualizar no Firestore
      await firestoreService.updateDocument('customer_segments', segmentId, segmentData);
      
      // Atualizar estado local
      setSegments(prev => 
        prev.map(segment => 
          segment.id === segmentId ? { ...segment, ...segmentData } : segment
        ).sort((a, b) => a.name.localeCompare(b.name))
      );
      
      // Invalidar cache de segmentos
      removeItem('customer_segments');
      
      showSuccess('Segmento atualizado com sucesso');
      return true;
    } catch (error) {
      console.error('Erro ao atualizar segmento:', error);
      showError('Erro ao atualizar segmento');
      return false;
    }
  }, [showError, showSuccess, removeItem]);
  
  // Remover um segmento
  const deleteSegment = useCallback(async (segmentId) => {
    try {
      // Remover do Firestore
      await firestoreService.deleteDocument('customer_segments', segmentId);
      
      // Remover mapeamentos deste segmento
      const mappingsToDelete = await firestoreService.getCollection('customer_segment_mappings', {
        where: { field: 'segmentId', operator: '==', value: segmentId }
      });
      
      for (const mapping of mappingsToDelete.documents || []) {
        await firestoreService.deleteDocument('customer_segment_mappings', mapping.id);
      }
      
      // Atualizar estado local
      setSegments(prev => prev.filter(segment => segment.id !== segmentId));
      
      // Atualizar mapeamentos locais
      const updatedMappings = { ...customerSegments };
      for (const customerId in updatedMappings) {
        updatedMappings[customerId] = updatedMappings[customerId].filter(id => id !== segmentId);
      }
      setCustomerSegments(updatedMappings);
      
      // Invalidar cache de segmentos e mapeamentos
      removeItem('customer_segments');
      removeItem('customer_segment_mappings');
      
      showSuccess('Segmento removido com sucesso');
      return true;
    } catch (error) {
      console.error('Erro ao remover segmento:', error);
      showError('Erro ao remover segmento');
      return false;
    }
  }, [customerSegments, showError, showSuccess, removeItem]);
  
  // Adicionar cliente a um segmento
  const addCustomerToSegment = useCallback(async (customerId, segmentId) => {
    try {
      // Verificar se já existe este mapeamento
      if (customerSegments[customerId]?.includes(segmentId)) {
        return true; // Já existe, não precisa fazer nada
      }
      
      // Criar mapeamento no Firestore
      const mappingData = { customerId, segmentId };
      await firestoreService.createDocument('customer_segment_mappings', mappingData);
      
      // Atualizar estado local
      setCustomerSegments(prev => ({
        ...prev,
        [customerId]: [...(prev[customerId] || []), segmentId]
      }));
      
      // Invalidar cache de mapeamentos
      removeItem('customer_segment_mappings');
      
      showSuccess('Cliente adicionado ao segmento');
      return true;
    } catch (error) {
      console.error('Erro ao adicionar cliente ao segmento:', error);
      showError('Erro ao adicionar cliente ao segmento');
      return false;
    }
  }, [customerSegments, showError, showSuccess, removeItem]);
  
  // Remover cliente de um segmento
  const removeCustomerFromSegment = useCallback(async (customerId, segmentId) => {
    try {
      // Buscar o mapeamento específico
      const mappingsResult = await firestoreService.getCollection('customer_segment_mappings', {
        where: [
          { field: 'customerId', operator: '==', value: customerId },
          { field: 'segmentId', operator: '==', value: segmentId }
        ]
      });
      
      // Remover cada mapeamento encontrado (deveria ser apenas um)
      for (const mapping of mappingsResult.documents || []) {
        await firestoreService.deleteDocument('customer_segment_mappings', mapping.id);
      }
      
      // Atualizar estado local
      setCustomerSegments(prev => {
        if (!prev[customerId]) return prev;
        
        const updatedSegments = prev[customerId].filter(id => id !== segmentId);
        
        return {
          ...prev,
          [customerId]: updatedSegments
        };
      });
      
      // Invalidar cache de mapeamentos
      removeItem('customer_segment_mappings');
      
      showSuccess('Cliente removido do segmento');
      return true;
    } catch (error) {
      console.error('Erro ao remover cliente do segmento:', error);
      showError('Erro ao remover cliente do segmento');
      return false;
    }
  }, [showError, showSuccess, removeItem]);
  
  // Buscar clientes por segmento
  const getCustomersBySegment = useCallback((segmentId) => {
    return customers.filter(customer => 
      customerSegments[customer.id]?.includes(segmentId)
    );
  }, [customers, customerSegments]);
  
  // Obter estatísticas de segmentação
  const getSegmentStatistics = useCallback(() => {
    const totalSegments = segments.length;
    const customersWithSegments = Object.keys(customerSegments).length;
    const customersWithoutSegments = customers.length - customersWithSegments;
    
    const segmentDistribution = segments.map(segment => {
      const customerCount = getCustomersBySegment(segment.id).length;
      const percentage = customers.length > 0 
        ? Math.round((customerCount / customers.length) * 100) 
        : 0;
        
      return {
        ...segment,
        customerCount,
        percentage
      };
    });
    
    // Ordenar por quantidade de clientes (do maior para o menor)
    segmentDistribution.sort((a, b) => b.customerCount - a.customerCount);
    
    return {
      totalSegments,
      customersWithSegments,
      customersWithoutSegments,
      segmentDistribution
    };
  }, [customers, segments, customerSegments, getCustomersBySegment]);
  
  // Forçar uma atualização completa: limpar cache e recarregar dados
  const forceRefresh = useCallback(() => {
    // Limpar todo o cache relacionado a clientes
    clearCache();
    
    // Buscar dados atualizados
    refreshCustomers();
    fetchSegments();
    
    showSuccess('Dados atualizados com sucesso');
  }, [clearCache, refreshCustomers, fetchSegments, showSuccess]);
  
  // Função para atualizar dados (pull-to-refresh)
  const refreshCustomers = useCallback(() => {
    setRefreshing(true);
    
    // Invalidar cache de clientes (ainda mantém outros caches)
    removeItem('customers');
    
    // Refetch
    fetchCustomers();
  }, [fetchCustomers, removeItem]);
  
  // Carregar dados quando o hook for inicializado
  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);
  
  return {
    customers,
    segments,
    customerSegments,
    loading,
    loadingSegments,
    refreshing,
    searchQuery,
    setSearchQuery,
    selectedSegment,
    setSelectedSegment,
    loyaltyLevels,
    loadingHistory,
    refreshCustomers,
    forceRefresh,
    addCustomer,
    updateCustomer,
    removeCustomer,
    addLoyaltyPoints,
    useLoyaltyPoints,
    getCustomerLoyaltyInfo,
    getLoyaltyStatistics,
    getFilteredCustomers,
    formatDate,
    getCustomerPurchaseHistory,
    getCustomerPurchaseStats,
    clearPurchaseHistory,
    fetchSegments,
    createSegment,
    updateSegment,
    deleteSegment,
    addCustomerToSegment,
    removeCustomerFromSegment,
    getCustomerSegments,
    getCustomersBySegment,
    getSegmentStatistics
  };
};

export default useCustomers; 