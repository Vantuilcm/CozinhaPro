import { useState, useEffect, useCallback } from 'react';
import * as firestoreService from '../services/firestoreService';
import useFeedback from './useFeedback';

/**
 * Hook personalizado para gerenciar os dados do inventário
 * @returns {Object} - Dados e funções para gerenciar o inventário
 */
const useInventory = () => {
  const { showError, showSuccess } = useFeedback();
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [inventoryItems, setInventoryItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  
  // Buscar dados do inventário
  const fetchInventoryData = useCallback(async () => {
    try {
      setLoading(true);
      
      // Buscar todos os itens do inventário
      const result = await firestoreService.getInventoryItems();
      const items = result.documents;
      
      // Extrair categorias únicas
      const uniqueCategories = [...new Set(items.map(item => item.category))].filter(Boolean);
      setCategories(uniqueCategories);
      setInventoryItems(items);
    } catch (error) {
      console.error('Erro ao buscar dados do inventário:', error);
      showError('Erro ao carregar inventário');
      
      // Em caso de falha, carregar dados simulados para não quebrar a interface
      setInventoryItems([
        { id: '1', name: 'Farinha de Trigo', quantity: 5, unit: 'kg', minQuantity: 2, category: 'Secos', barcode: '7891234567890' },
        { id: '2', name: 'Açúcar Refinado', quantity: 3, unit: 'kg', minQuantity: 1, category: 'Secos', barcode: '7891234567891' },
        { id: '3', name: 'Leite Integral', quantity: 6, unit: 'L', minQuantity: 2, category: 'Refrigerados', barcode: '7891234567892' },
        { id: '4', name: 'Manteiga', quantity: 0.5, unit: 'kg', minQuantity: 1, category: 'Refrigerados', barcode: '7891234567893' },
        { id: '5', name: 'Chocolate em Pó', quantity: 1.2, unit: 'kg', minQuantity: 1, category: 'Secos', barcode: '7891234567894' },
      ]);
      
      setCategories(['Secos', 'Refrigerados']);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showError]);
  
  // Verificar se um código de barras já existe
  const checkBarcodeExists = useCallback((barcode, excludeItemId = null) => {
    if (!barcode) return false;
    
    return inventoryItems.some(item => 
      item.barcode === barcode && (!excludeItemId || item.id !== excludeItemId)
    );
  }, [inventoryItems]);
  
  // Buscar item por código de barras
  const findItemByBarcode = useCallback((barcode) => {
    if (!barcode) return null;
    
    return inventoryItems.find(item => item.barcode === barcode) || null;
  }, [inventoryItems]);
  
  // Adicionar um novo item ao inventário
  const addInventoryItem = useCallback(async (newItem) => {
    try {
      if (!newItem.name || !newItem.quantity || !newItem.unit || !newItem.minQuantity || !newItem.category) {
        showError('Preencha todos os campos obrigatórios');
        return null;
      }
      
      // Verificar se o código de barras já existe (se fornecido)
      if (newItem.barcode && checkBarcodeExists(newItem.barcode)) {
        showError('Este código de barras já está cadastrado para outro item');
        return null;
      }
      
      // Converter valores numéricos
      const itemData = {
        ...newItem,
        quantity: parseFloat(newItem.quantity),
        minQuantity: parseFloat(newItem.minQuantity),
        value: parseFloat(newItem.value || 0)
      };
      
      // Criar item no Firestore
      const result = await firestoreService.createInventoryItem(itemData);
      
      // Atualizar estado local
      setInventoryItems(prev => [...prev, result]);
      
      // Atualizar categorias se necessário
      if (!categories.includes(result.category)) {
        setCategories(prev => [...prev, result.category]);
      }
      
      showSuccess('Item adicionado com sucesso');
      return result;
    } catch (error) {
      console.error('Erro ao adicionar item:', error);
      showError('Erro ao adicionar item ao inventário');
      return null;
    }
  }, [categories, showError, showSuccess, checkBarcodeExists]);
  
  // Atualizar um item existente
  const updateInventoryItem = useCallback(async (id, itemData) => {
    try {
      // Verificar se o código de barras já existe para outro item
      if (itemData.barcode && checkBarcodeExists(itemData.barcode, id)) {
        showError('Este código de barras já está cadastrado para outro item');
        return false;
      }
      
      // Converter valores numéricos
      const updatedData = {
        ...itemData,
        quantity: parseFloat(itemData.quantity),
        minQuantity: parseFloat(itemData.minQuantity),
        value: parseFloat(itemData.value || 0)
      };
      
      // Atualizar no Firestore
      await firestoreService.updateInventoryItem(id, updatedData);
      
      // Atualizar estado local
      setInventoryItems(prev => prev.map(item => 
        item.id === id ? { ...item, ...updatedData } : item
      ));
      
      // Verificar se há nova categoria
      if (updatedData.category && !categories.includes(updatedData.category)) {
        setCategories(prev => [...prev, updatedData.category]);
      }
      
      showSuccess('Item atualizado com sucesso');
      return true;
    } catch (error) {
      console.error('Erro ao atualizar item:', error);
      showError('Erro ao atualizar item');
      return false;
    }
  }, [categories, showError, showSuccess, checkBarcodeExists]);
  
  // Atualizar quantidade de um item rapidamente
  const updateItemQuantity = useCallback(async (id, quantity) => {
    try {
      const item = inventoryItems.find(item => item.id === id);
      if (!item) {
        showError('Item não encontrado');
        return false;
      }
      
      const parsedQuantity = parseFloat(quantity);
      if (isNaN(parsedQuantity)) {
        showError('Quantidade inválida');
        return false;
      }
      
      // Atualizar no Firestore
      await firestoreService.updateInventoryItem(id, { quantity: parsedQuantity });
      
      // Atualizar estado local
      setInventoryItems(prev => prev.map(item => 
        item.id === id ? { ...item, quantity: parsedQuantity } : item
      ));
      
      showSuccess('Quantidade atualizada');
      return true;
    } catch (error) {
      console.error('Erro ao atualizar quantidade:', error);
      showError('Erro ao atualizar quantidade');
      return false;
    }
  }, [inventoryItems, showError, showSuccess]);
  
  // Remover um item
  const removeInventoryItem = useCallback(async (id) => {
    try {
      // Remover do Firestore
      await firestoreService.deleteInventoryItem(id);
      
      // Atualizar estado local
      setInventoryItems(prev => prev.filter(item => item.id !== id));
      
      showSuccess('Item removido com sucesso');
      return true;
    } catch (error) {
      console.error('Erro ao remover item:', error);
      showError('Erro ao remover item');
      return false;
    }
  }, [showError, showSuccess]);
  
  // Gerar relatório de estoque
  const generateInventoryReport = useCallback(() => {
    try {
      // Agrupar por categoria
      const reportByCategory = {};
      
      // Processar itens para o relatório
      inventoryItems.forEach(item => {
        if (!reportByCategory[item.category]) {
          reportByCategory[item.category] = {
            totalItems: 0,
            lowStockItems: 0,
            items: []
          };
        }
        
        reportByCategory[item.category].totalItems++;
        
        if (item.quantity <= item.minQuantity) {
          reportByCategory[item.category].lowStockItems++;
        }
        
        reportByCategory[item.category].items.push(item);
      });
      
      // Total geral
      const totalItems = inventoryItems.length;
      const lowStockItems = inventoryItems.filter(item => item.quantity <= item.minQuantity).length;
      
      return {
        byCategory: reportByCategory,
        totalItems,
        lowStockItems,
        categories: Object.keys(reportByCategory)
      };
    } catch (error) {
      console.error('Erro ao gerar relatório:', error);
      showError('Erro ao gerar relatório de estoque');
      return null;
    }
  }, [inventoryItems, showError]);
  
  // Filtrar itens
  const getFilteredItems = useCallback(() => {
    let filtered = inventoryItems;
    
    // Aplicar filtro de busca
    if (searchQuery) {
      filtered = filtered.filter(item => 
        item.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.barcode?.includes(searchQuery)
      );
    }
    
    // Aplicar filtro de categoria
    if (activeFilter !== 'all') {
      if (activeFilter === 'low') {
        filtered = filtered.filter(item => item.quantity <= item.minQuantity);
      } else {
        filtered = filtered.filter(item => item.category === activeFilter);
      }
    }
    
    return filtered;
  }, [inventoryItems, searchQuery, activeFilter]);
  
  // Obter contagem de itens com estoque baixo
  const getLowStockCount = useCallback(() => {
    return inventoryItems.filter(item => item.quantity <= item.minQuantity).length;
  }, [inventoryItems]);
  
  // Função para atualizar dados (pull-to-refresh)
  const refreshInventory = useCallback(() => {
    setRefreshing(true);
    fetchInventoryData();
  }, [fetchInventoryData]);
  
  // Carregar dados quando o hook for inicializado
  useEffect(() => {
    fetchInventoryData();
  }, [fetchInventoryData]);
  
  return {
    inventoryItems,
    categories,
    searchQuery,
    setSearchQuery,
    activeFilter,
    setActiveFilter,
    loading,
    refreshing,
    refreshInventory,
    addInventoryItem,
    updateInventoryItem,
    updateItemQuantity,
    removeInventoryItem,
    getFilteredItems,
    getLowStockCount,
    checkBarcodeExists,
    findItemByBarcode,
    generateInventoryReport
  };
};

export default useInventory; 