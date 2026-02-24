import { useState, useEffect, useCallback } from 'react';
import * as firestoreService from '../services/firestoreService';
import useFeedback from './useFeedback';

/**
 * Hook personalizado para gerenciar os dados de vendas
 * @returns {Object} - Dados e funções para gerenciar vendas
 */
const useSales = () => {
  const { showError, showSuccess } = useFeedback();
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sales, setSales] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [reportPeriod, setReportPeriod] = useState('month');
  
  // Buscar dados de vendas
  const fetchSalesData = useCallback(async () => {
    try {
      setLoading(true);
      
      // Buscar todas as vendas
      const result = await firestoreService.getSales({
        sort: { field: 'date', direction: 'desc' }
      });
      
      setSales(result.documents);
    } catch (error) {
      console.error('Erro ao buscar vendas:', error);
      showError('Erro ao carregar dados de vendas');
      
      // Em caso de falha, carregar dados simulados para não quebrar a interface
      setSales([
        { id: '1', date: '2023-07-12', customer: 'Maria Silva', items: [
          { name: 'Bolo de Chocolate', quantity: 1, price: 45.00, category: 'Bolos' },
          { name: 'Cupcakes', quantity: 6, price: 30.00, category: 'Doces' }
        ], total: 75.00, paymentMethod: 'Dinheiro', status: 'completed' },
        { id: '2', date: '2023-07-11', customer: 'João Pereira', items: [
          { name: 'Torta de Limão', quantity: 1, price: 40.00, category: 'Tortas' }
        ], total: 40.00, paymentMethod: 'Cartão de Crédito', status: 'completed' },
        { id: '3', date: '2023-07-10', customer: 'Restaurante Sabor', items: [
          { name: 'Pão de Queijo', quantity: 50, price: 75.00, category: 'Pães' },
          { name: 'Pão Francês', quantity: 30, price: 45.00, category: 'Pães' }
        ], total: 120.00, paymentMethod: 'Transferência', status: 'pending' },
        { id: '4', date: '2023-07-09', customer: 'Café Central', items: [
          { name: 'Cookies', quantity: 30, price: 60.00, category: 'Doces' },
          { name: 'Brownies', quantity: 20, price: 80.00, category: 'Doces' }
        ], total: 140.00, paymentMethod: 'Cartão de Débito', status: 'completed' },
        { id: '5', date: '2023-07-08', customer: 'Ana Souza', items: [
          { name: 'Bolo de Cenoura', quantity: 1, price: 35.00, category: 'Bolos' }
        ], total: 35.00, paymentMethod: 'Pix', status: 'completed' },
      ]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showError]);
  
  // Adicionar uma nova venda
  const addSale = useCallback(async (saleData) => {
    try {
      if (!saleData.customer || !saleData.items || saleData.items.length === 0) {
        showError('Preencha os campos de cliente e itens');
        return null;
      }
      
      // Calcular o total da venda se não foi fornecido
      if (!saleData.total) {
        saleData.total = saleData.items.reduce(
          (sum, item) => sum + (parseFloat(item.quantity) * parseFloat(item.price)), 
          0
        );
      }
      
      // Adicionar data atual se não foi fornecida
      if (!saleData.date) {
        saleData.date = new Date().toISOString().split('T')[0];
      }
      
      // Status padrão
      if (!saleData.status) {
        saleData.status = 'completed';
      }
      
      // Método de pagamento padrão
      if (!saleData.paymentMethod) {
        saleData.paymentMethod = 'Dinheiro';
      }
      
      // Criar venda no Firestore
      const result = await firestoreService.createSale(saleData);
      
      // Atualizar estado local
      setSales(prev => [result, ...prev]);
      
      showSuccess('Venda registrada com sucesso');
      return result;
    } catch (error) {
      console.error('Erro ao registrar venda:', error);
      showError('Erro ao registrar venda');
      return null;
    }
  }, [showError, showSuccess]);
  
  // Atualizar uma venda existente
  const updateSale = useCallback(async (saleId, saleData) => {
    try {
      // Atualizar no Firestore
      await firestoreService.updateSale(saleId, saleData);
      
      // Atualizar estado local
      setSales(prev => prev.map(sale => 
        sale.id === saleId ? { ...sale, ...saleData } : sale
      ));
      
      showSuccess('Venda atualizada com sucesso');
      return true;
    } catch (error) {
      console.error('Erro ao atualizar venda:', error);
      showError('Erro ao atualizar venda');
      return false;
    }
  }, [showError, showSuccess]);
  
  // Remover uma venda
  const removeSale = useCallback(async (saleId) => {
    try {
      // Remover do Firestore
      await firestoreService.deleteSale(saleId);
      
      // Atualizar estado local
      setSales(prev => prev.filter(sale => sale.id !== saleId));
      
      showSuccess('Venda removida com sucesso');
      return true;
    } catch (error) {
      console.error('Erro ao remover venda:', error);
      showError('Erro ao remover venda');
      return false;
    }
  }, [showError, showSuccess]);
  
  // Atualizar status da venda
  const updateSaleStatus = useCallback(async (saleId, status) => {
    try {
      // Atualizar no Firestore
      await firestoreService.updateSale(saleId, { status });
      
      // Atualizar estado local
      setSales(prev => prev.map(sale => 
        sale.id === saleId ? { ...sale, status } : sale
      ));
      
      showSuccess('Status da venda atualizado');
      return true;
    } catch (error) {
      console.error('Erro ao atualizar status da venda:', error);
      showError('Erro ao atualizar status');
      return false;
    }
  }, [showError, showSuccess]);
  
  // Obter métodos de pagamento únicos
  const getPaymentMethods = useCallback(() => {
    const methods = new Set(sales.map(sale => sale.paymentMethod));
    return ['all', ...Array.from(methods)];
  }, [sales]);
  
  // Obter categorias de produtos únicos
  const getProductCategories = useCallback(() => {
    const categories = new Set();
    sales.forEach(sale => {
      sale.items.forEach(item => {
        if (item.category) categories.add(item.category);
      });
    });
    return Array.from(categories);
  }, [sales]);
  
  // Filtrar vendas por data, método de pagamento e busca
  const getFilteredSales = useCallback(() => {
    let filtered = [...sales];
    
    // Aplicar filtro de data
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const thisWeekStart = new Date(today);
    thisWeekStart.setDate(thisWeekStart.getDate() - thisWeekStart.getDay());
    
    const thisMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    
    if (dateFilter === 'today') {
      filtered = filtered.filter(sale => {
        const saleDate = new Date(sale.date);
        saleDate.setHours(0, 0, 0, 0);
        return saleDate.getTime() === today.getTime();
      });
    } else if (dateFilter === 'yesterday') {
      filtered = filtered.filter(sale => {
        const saleDate = new Date(sale.date);
        saleDate.setHours(0, 0, 0, 0);
        return saleDate.getTime() === yesterday.getTime();
      });
    } else if (dateFilter === 'week') {
      filtered = filtered.filter(sale => {
        const saleDate = new Date(sale.date);
        return saleDate >= thisWeekStart;
      });
    } else if (dateFilter === 'month') {
      filtered = filtered.filter(sale => {
        const saleDate = new Date(sale.date);
        return saleDate >= thisMonthStart;
      });
    }
    
    // Aplicar filtro de método de pagamento
    if (paymentFilter !== 'all') {
      filtered = filtered.filter(sale => sale.paymentMethod === paymentFilter);
    }
    
    // Aplicar filtro de busca
    if (searchQuery) {
      filtered = filtered.filter(sale => 
        sale.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        sale.items.some(item => item.name.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }
    
    // Ordenar por data (mais recentes primeiro)
    return filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [sales, dateFilter, paymentFilter, searchQuery]);
  
  // Calcular resumo de vendas
  const getSalesSummary = useCallback(() => {
    const filteredSales = getFilteredSales();
    const totalSales = filteredSales.length;
    const totalRevenue = filteredSales.reduce((sum, sale) => sum + sale.total, 0);
    const averageSale = totalSales > 0 ? totalRevenue / totalSales : 0;
    
    return { totalSales, totalRevenue, averageSale };
  }, [getFilteredSales]);
  
  // Gerar dados para relatórios
  const generateReportData = useCallback(() => {
    // Filtrar vendas baseado no período do relatório
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let startDate;
    if (reportPeriod === 'week') {
      startDate = new Date(today);
      startDate.setDate(startDate.getDate() - 7);
    } else if (reportPeriod === 'month') {
      startDate = new Date(today);
      startDate.setMonth(startDate.getMonth() - 1);
    } else if (reportPeriod === 'year') {
      startDate = new Date(today);
      startDate.setFullYear(startDate.getFullYear() - 1);
    } else {
      // Default para período de 30 dias se um período inválido for fornecido
      startDate = new Date(today);
      startDate.setDate(startDate.getDate() - 30);
    }
    
    const filteredSales = sales.filter(sale => {
      const saleDate = new Date(sale.date);
      return saleDate >= startDate;
    });
    
    // Vendas por categoria
    const salesByCategory = {};
    filteredSales.forEach(sale => {
      sale.items.forEach(item => {
        const category = item.category || 'Outros';
        if (!salesByCategory[category]) {
          salesByCategory[category] = 0;
        }
        salesByCategory[category] += item.quantity * item.price;
      });
    });
    
    // Vendas por método de pagamento
    const salesByPayment = {};
    filteredSales.forEach(sale => {
      if (!salesByPayment[sale.paymentMethod]) {
        salesByPayment[sale.paymentMethod] = 0;
      }
      salesByPayment[sale.paymentMethod] += sale.total;
    });
    
    // Vendas diárias para o período
    const dailySales = {};
    const dateLabels = [];
    
    // Criar intervalo de datas
    let currentDate = new Date(startDate);
    while (currentDate <= today) {
      const dateStr = currentDate.toISOString().split('T')[0];
      dailySales[dateStr] = 0;
      dateLabels.push(dateStr);
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    // Preencher dados de vendas
    filteredSales.forEach(sale => {
      if (dailySales[sale.date] !== undefined) {
        dailySales[sale.date] += sale.total;
      }
    });
    
    // Produtos mais vendidos
    const topProducts = {};
    filteredSales.forEach(sale => {
      sale.items.forEach(item => {
        if (!topProducts[item.name]) {
          topProducts[item.name] = { quantity: 0, revenue: 0 };
        }
        topProducts[item.name].quantity += item.quantity;
        topProducts[item.name].revenue += item.quantity * item.price;
      });
    });
    
    // Converter para array e ordenar
    const topProductsArray = Object.entries(topProducts).map(([name, data]) => ({
      name,
      quantity: data.quantity,
      revenue: data.revenue
    })).sort((a, b) => b.revenue - a.revenue);
    
    // Clientes mais valiosos
    const topCustomers = {};
    filteredSales.forEach(sale => {
      if (!topCustomers[sale.customer]) {
        topCustomers[sale.customer] = { sales: 0, revenue: 0 };
      }
      topCustomers[sale.customer].sales++;
      topCustomers[sale.customer].revenue += sale.total;
    });
    
    // Converter para array e ordenar
    const topCustomersArray = Object.entries(topCustomers).map(([name, data]) => ({
      name,
      sales: data.sales,
      revenue: data.revenue
    })).sort((a, b) => b.revenue - a.revenue);
    
    return {
      salesByCategory,
      salesByPayment,
      dateLabels,
      dailySales,
      totalRevenue: filteredSales.reduce((sum, sale) => sum + sale.total, 0),
      totalSales: filteredSales.length,
      averageSale: filteredSales.length > 0 ? 
        filteredSales.reduce((sum, sale) => sum + sale.total, 0) / filteredSales.length : 0,
      topProducts: topProductsArray.slice(0, 10), // Top 10 produtos
      topCustomers: topCustomersArray.slice(0, 10), // Top 10 clientes
      periodStart: startDate.toISOString().split('T')[0],
      periodEnd: today.toISOString().split('T')[0]
    };
  }, [sales, reportPeriod]);
  
  // Formatar valores monetários
  const formatCurrency = (value) => {
    return `R$ ${parseFloat(value).toFixed(2)}`;
  };
  
  // Formatar data
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR');
  };
  
  // Função para atualizar dados (pull-to-refresh)
  const refreshSales = useCallback(() => {
    setRefreshing(true);
    fetchSalesData();
  }, [fetchSalesData]);
  
  // Exportar dados de vendas para formato CSV
  const exportSalesData = useCallback(() => {
    try {
      const filteredSales = getFilteredSales();
      let csvContent = 'ID,Data,Cliente,Total,Método de Pagamento,Status,Itens\n';
      
      filteredSales.forEach(sale => {
        const itemsText = sale.items.map(item => `${item.quantity}x ${item.name}`).join('; ');
        const status = sale.status === 'completed' ? 'Concluída' : 'Pendente';
        csvContent += `${sale.id},${sale.date},"${sale.customer}",${sale.total},${sale.paymentMethod},${status},"${itemsText}"\n`;
      });
      
      // Em uma aplicação real, usaríamos expo-sharing ou react-native-fs para salvar este arquivo
      // Por enquanto, retornamos apenas o conteúdo
      return {
        content: csvContent,
        filename: `vendas_${new Date().toISOString().split('T')[0]}.csv`
      };
    } catch (error) {
      console.error('Erro ao exportar dados:', error);
      showError('Erro ao exportar dados de vendas');
      return null;
    }
  }, [getFilteredSales, showError]);
  
  // Carregar dados quando o hook for inicializado
  useEffect(() => {
    fetchSalesData();
  }, [fetchSalesData]);
  
  return {
    sales,
    loading,
    refreshing,
    searchQuery,
    setSearchQuery,
    dateFilter,
    setDateFilter,
    paymentFilter,
    setPaymentFilter,
    reportPeriod,
    setReportPeriod,
    refreshSales,
    addSale,
    updateSale,
    removeSale,
    updateSaleStatus,
    getPaymentMethods,
    getProductCategories,
    getFilteredSales,
    getSalesSummary,
    generateReportData,
    formatCurrency,
    formatDate,
    exportSalesData
  };
};

export default useSales; 