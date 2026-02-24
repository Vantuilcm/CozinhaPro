import AsyncStorage from '@react-native-async-storage/async-storage';
import { firestoreService } from './firestoreService';
import { useLogger } from '../hooks/useLogger';

/**
 * Serviço de Integração com Fornecedores
 * 
 * Este serviço fornece métodos para integração com diferentes fornecedores,
 * gerenciamento de pedidos de compra, rastreamento de entregas e sincronização de estoque.
 */
class SupplierIntegrationService {
  constructor() {
    this.logger = useLogger('SupplierIntegrationService');
    this.apiKeys = {};
    this.initialized = false;
    this.supportedSuppliers = [
      { id: 'direct_supplier', name: 'Fornecedor Direto', enabled: true },
      { id: 'distributor', name: 'Distribuidor', enabled: true },
      { id: 'marketplace', name: 'Marketplace', enabled: true },
      { id: 'manufacturer', name: 'Fabricante', enabled: true },
    ];
    this.orderStatus = {
      DRAFT: 'draft',
      PENDING: 'pending',
      CONFIRMED: 'confirmed',
      PROCESSING: 'processing',
      SHIPPED: 'shipped',
      DELIVERED: 'delivered',
      CANCELLED: 'cancelled',
      RETURNED: 'returned'
    };
  }

  /**
   * Inicializa o serviço carregando as configurações salvas
   */
  async initialize() {
    try {
      // Carregar configurações salvas
      const savedConfig = await AsyncStorage.getItem('supplier_integration_config');
      if (savedConfig) {
        const config = JSON.parse(savedConfig);
        this.apiKeys = config.apiKeys || {};
        this.supportedSuppliers = config.supportedSuppliers || this.supportedSuppliers;
      }
      
      this.initialized = true;
      this.logger.info('Serviço de integração de fornecedores inicializado');
      return true;
    } catch (error) {
      this.logger.error('Erro ao inicializar serviço de fornecedores', error);
      return false;
    }
  }

  /**
   * Verifica se o serviço está inicializado
   */
  checkInitialized() {
    if (!this.initialized) {
      throw new Error('O serviço de fornecedores não foi inicializado. Chame initialize() primeiro.');
    }
  }

  /**
   * Configura as chaves de API para um fornecedor específico
   * @param {string} supplierId - ID do fornecedor
   * @param {Object} keys - Chaves de API
   */
  async configureSupplier(supplierId, keys) {
    try {
      this.checkInitialized();
      
      // Verificar se o fornecedor é suportado
      const supplier = this.supportedSuppliers.find(s => s.id === supplierId);
      if (!supplier) {
        throw new Error(`Fornecedor '${supplierId}' não suportado`);
      }
      
      // Atualizar chaves de API
      this.apiKeys[supplierId] = keys;
      
      // Salvar configuração
      await this.saveConfig();
      
      this.logger.info(`Fornecedor ${supplierId} configurado com sucesso`);
      return true;
    } catch (error) {
      this.logger.error(`Erro ao configurar fornecedor ${supplierId}`, error);
      throw error;
    }
  }

  /**
   * Salva a configuração atual
   */
  async saveConfig() {
    try {
      const config = {
        apiKeys: this.apiKeys,
        supportedSuppliers: this.supportedSuppliers,
      };
      
      await AsyncStorage.setItem('supplier_integration_config', JSON.stringify(config));
      return true;
    } catch (error) {
      this.logger.error('Erro ao salvar configuração de fornecedores', error);
      throw error;
    }
  }

  /**
   * Cria um novo pedido de compra
   * @param {string} supplierId - ID do fornecedor
   * @param {Object} orderData - Dados do pedido
   */
  async createPurchaseOrder(supplierId, orderData) {
    try {
      this.checkInitialized();
      
      // Validar dados do pedido
      if (!orderData.items || orderData.items.length === 0) {
        throw new Error('O pedido deve conter pelo menos um item');
      }
      
      // Verificar se o fornecedor está configurado ou é direto
      if (!this.apiKeys[supplierId] && supplierId !== 'direct_supplier') {
        throw new Error(`Fornecedor ${supplierId} não está configurado`);
      }
      
      // Criar pedido no Firestore
      const newOrder = {
        supplierId,
        supplierOrderId: orderData.supplierOrderId || `PO-${Date.now()}`,
        items: orderData.items,
        total: orderData.items.reduce((sum, item) => sum + (item.price * item.quantity), 0),
        status: this.orderStatus.DRAFT,
        createdAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
        expectedDeliveryDate: orderData.expectedDeliveryDate,
        notes: orderData.notes,
        paymentTerms: orderData.paymentTerms,
        contactPerson: orderData.contactPerson,
        shippingAddress: orderData.shippingAddress || {},
        metadata: orderData.metadata || {}
      };
      
      const orderId = await firestoreService.addDocument('purchase_orders', newOrder);
      
      // Se não for fornecedor direto, enviar pedido para API do fornecedor
      if (supplierId !== 'direct_supplier') {
        await this.sendOrderToSupplier(supplierId, newOrder);
      }
      
      this.logger.info(`Pedido de compra criado com ID ${orderId}`);
      
      return {
        success: true,
        orderId,
        supplierOrderId: newOrder.supplierOrderId,
        status: newOrder.status
      };
    } catch (error) {
      this.logger.error('Erro ao criar pedido de compra', error);
      throw error;
    }
  }

  /**
   * Envia pedido para o fornecedor (simulado)
   * @param {string} supplierId - ID do fornecedor
   * @param {Object} order - Dados do pedido
   */
  async sendOrderToSupplier(supplierId, order) {
    // Simulação - em produção, usaria a API real do fornecedor
    this.logger.info(`Enviando pedido para fornecedor ${supplierId}`);
    
    // Simular atraso de rede
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Simular resposta bem-sucedida
    return {
      success: true,
      supplierReference: `REF-${Date.now()}`,
      message: 'Pedido recebido com sucesso'
    };
  }

  /**
   * Atualiza o status de um pedido de compra
   * @param {string} orderId - ID do pedido
   * @param {string} status - Novo status
   */
  async updatePurchaseOrderStatus(orderId, status) {
    try {
      this.checkInitialized();
      
      // Verificar se o status é válido
      if (!Object.values(this.orderStatus).includes(status)) {
        throw new Error(`Status inválido: ${status}`);
      }
      
      // Buscar pedido no Firestore
      const order = await firestoreService.getDocument('purchase_orders', orderId);
      
      if (!order) {
        throw new Error(`Pedido com ID ${orderId} não encontrado`);
      }
      
      // Atualizar status no Firestore
      await firestoreService.updateDocument('purchase_orders', orderId, {
        status,
        lastUpdated: new Date().toISOString(),
      });
      
      // Se não for fornecedor direto, sincronizar com o fornecedor externo
      if (order.supplierId !== 'direct_supplier') {
        await this.syncStatusWithSupplier(order.supplierId, order.supplierOrderId, status);
      }
      
      this.logger.info(`Status do pedido ${orderId} atualizado para ${status}`);
      
      return {
        success: true,
        orderId,
        previousStatus: order.status,
        newStatus: status,
      };
    } catch (error) {
      this.logger.error(`Erro ao atualizar status do pedido ${orderId}`, error);
      throw error;
    }
  }

  /**
   * Sincroniza o status de um pedido com o fornecedor externo
   * @param {string} supplierId - ID do fornecedor
   * @param {string} supplierOrderId - ID do pedido no fornecedor
   * @param {string} status - Novo status
   */
  async syncStatusWithSupplier(supplierId, supplierOrderId, status) {
    // Simulação - em produção, usaria a API real do fornecedor
    this.logger.info(`Sincronizando status ${status} com o fornecedor ${supplierId} para o pedido ${supplierOrderId}`);
    
    // Simular atraso de rede
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Simular resposta bem-sucedida
    return {
      success: true,
      supplierId,
      supplierOrderId,
      status,
    };
  }

  /**
   * Busca informações de rastreamento de um pedido de compra
   * @param {string} orderId - ID do pedido
   */
  async getOrderTracking(orderId) {
    try {
      this.checkInitialized();
      
      // Buscar pedido no Firestore
      const order = await firestoreService.getDocument('purchase_orders', orderId);
      
      if (!order) {
        throw new Error(`Pedido com ID ${orderId} não encontrado`);
      }
      
      // Se for fornecedor direto, retornar informações locais
      if (order.supplierId === 'direct_supplier') {
        return {
          orderId,
          status: order.status,
          expectedDeliveryDate: order.expectedDeliveryDate,
          trackingNumber: order.trackingNumber || null,
          lastUpdate: order.lastUpdated,
        };
      }
      
      // Para fornecedores externos, buscar informações de rastreamento
      const trackingInfo = await this.fetchTrackingFromSupplier(
        order.supplierId,
        order.supplierOrderId
      );
      
      return {
        orderId,
        supplierOrderId: order.supplierOrderId,
        status: trackingInfo.status || order.status,
        expectedDeliveryDate: trackingInfo.expectedDeliveryDate || order.expectedDeliveryDate,
        trackingNumber: trackingInfo.trackingNumber || order.trackingNumber,
        shippingCarrier: trackingInfo.shippingCarrier,
        currentLocation: trackingInfo.currentLocation,
        lastUpdate: trackingInfo.lastUpdate || order.lastUpdated,
      };
    } catch (error) {
      this.logger.error(`Erro ao buscar rastreamento do pedido ${orderId}`, error);
      throw error;
    }
  }

  /**
   * Busca informações de rastreamento de um pedido no fornecedor externo
   * @param {string} supplierId - ID do fornecedor
   * @param {string} supplierOrderId - ID do pedido no fornecedor
   */
  async fetchTrackingFromSupplier(supplierId, supplierOrderId) {
    // Simulação - em produção, usaria a API real do fornecedor
    this.logger.info(`Buscando rastreamento no fornecedor ${supplierId} para o pedido ${supplierOrderId}`);
    
    // Simular atraso de rede
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Gerar dados simulados de rastreamento
    const statuses = Object.values(this.orderStatus);
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    
    // Calcular data estimada de entrega (entre 3 e 15 dias a partir de hoje)
    const deliveryDate = new Date();
    deliveryDate.setDate(deliveryDate.getDate() + Math.floor(Math.random() * 12) + 3);
    
    return {
      status,
      expectedDeliveryDate: deliveryDate.toISOString(),
      trackingNumber: `TRK${Math.floor(Math.random() * 1000000)}`,
      shippingCarrier: this.getRandomShippingCarrier(),
      currentLocation: {
        city: 'São Paulo',
        state: 'SP',
        country: 'Brasil',
        description: 'Em trânsito',
        timestamp: new Date().toISOString(),
      },
      lastUpdate: new Date().toISOString(),
    };
  }

  /**
   * Retorna uma transportadora aleatória para simulação
   */
  getRandomShippingCarrier() {
    const carriers = ['Transportadora Rápida', 'Entrega Express', 'LogiRápido', 'TransportaBR', 'Correios'];
    return carriers[Math.floor(Math.random() * carriers.length)];
  }

  /**
   * Sincroniza níveis de estoque com fornecedores
   * @param {Array} productIds - IDs dos produtos para sincronizar (opcional)
   */
  async syncInventoryLevels(productIds = null) {
    try {
      this.checkInitialized();
      
      this.logger.info('Iniciando sincronização de níveis de estoque com fornecedores');
      
      // Obter fornecedores ativos
      const activeSuppliers = this.supportedSuppliers.filter(s => s.enabled && s.id !== 'direct_supplier');
      
      // Para cada fornecedor, buscar informações de estoque
      const results = [];
      
      for (const supplier of activeSuppliers) {
        // Verificar se o fornecedor está configurado
        if (!this.apiKeys[supplier.id]) {
          this.logger.warn(`Fornecedor ${supplier.id} não está configurado, pulando sincronização`);
          continue;
        }
        
        // Buscar informações de estoque do fornecedor
        const inventoryData = await this.fetchInventoryFromSupplier(supplier.id, productIds);
        
        // Processar cada item de estoque
        for (const item of inventoryData) {
          // Buscar produto no Firestore
          const products = await firestoreService.queryCollection('products', [
            ['sku', '==', item.sku]
          ]);
          
          if (products && products.length > 0) {
            const product = products[0];
            
            // Atualizar informações de fornecedor no produto
            const supplierInfo = product.suppliers || [];
            const existingSupplierIndex = supplierInfo.findIndex(s => s.supplierId === supplier.id);
            
            if (existingSupplierIndex >= 0) {
              // Atualizar fornecedor existente
              supplierInfo[existingSupplierIndex] = {
                ...supplierInfo[existingSupplierIndex],
                price: item.price,
                available: item.available,
                leadTime: item.leadTime,
                minimumOrder: item.minimumOrder,
                lastUpdated: new Date().toISOString(),
              };
            } else {
              // Adicionar novo fornecedor
              supplierInfo.push({
                supplierId: supplier.id,
                supplierName: supplier.name,
                supplierSku: item.supplierSku,
                price: item.price,
                available: item.available,
                leadTime: item.leadTime,
                minimumOrder: item.minimumOrder,
                lastUpdated: new Date().toISOString(),
              });
            }
            
            // Atualizar produto no Firestore
            await firestoreService.updateDocument('products', product.id, {
              suppliers: supplierInfo,
              lastUpdated: new Date().toISOString(),
            });
            
            results.push({
              productId: product.id,
              sku: item.sku,
              supplierId: supplier.id,
              action: existingSupplierIndex >= 0 ? 'updated' : 'added',
            });
          }
        }
      }
      
      this.logger.info(`Sincronização de estoque concluída: ${results.length} produtos atualizados`);
      
      return {
        success: true,
        productsUpdated: results.length,
        results,
      };
    } catch (error) {
      this.logger.error('Erro ao sincronizar níveis de estoque', error);
      throw error;
    }
  }

  /**
   * Busca informações de estoque de um fornecedor (simulado)
   * @param {string} supplierId - ID do fornecedor
   * @param {Array} productIds - IDs dos produtos para buscar (opcional)
   */
  async fetchInventoryFromSupplier(supplierId, productIds = null) {
    // Simulação - em produção, usaria a API real do fornecedor
    this.logger.info(`Buscando informações de estoque do fornecedor ${supplierId}`);
    
    // Simular atraso de rede
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Buscar produtos no Firestore (para simulação)
    let products = [];
    
    if (productIds && productIds.length > 0) {
      // Buscar apenas produtos específicos
      for (const productId of productIds) {
        const product = await firestoreService.getDocument('products', productId);
        if (product) {
          products.push(product);
        }
      }
    } else {
      // Buscar todos os produtos
      products = await firestoreService.getCollection('products');
    }
    
    // Gerar dados simulados de estoque
    return products.map(product => ({
      sku: product.sku,
      supplierSku: `${supplierId}-${product.sku}`,
      price: parseFloat((product.cost * (0.7 + Math.random() * 0.2)).toFixed(2)), // 70-90% do custo
      available: Math.floor(Math.random() * 100) + 1,
      leadTime: Math.floor(Math.random() * 14) + 1, // 1-15 dias
      minimumOrder: Math.floor(Math.random() * 5) + 1,
    }));
  }

  /**
   * Verifica preços e disponibilidade de um produto em todos os fornecedores
   * @param {string} productId - ID do produto
   */
  async checkProductAvailability(productId) {
    try {
      this.checkInitialized();
      
      // Buscar produto no Firestore
      const product = await firestoreService.getDocument('products', productId);
      
      if (!product) {
        throw new Error(`Produto com ID ${productId} não encontrado`);
      }
      
      // Obter fornecedores ativos
      const activeSuppliers = this.supportedSuppliers.filter(s => s.enabled);
      
      // Para cada fornecedor, buscar disponibilidade
      const availability = [];
      
      for (const supplier of activeSuppliers) {
        // Se for fornecedor direto, usar informações locais
        if (supplier.id === 'direct_supplier') {
          const directSupplier = product.suppliers?.find(s => s.supplierId === 'direct_supplier');
          
          if (directSupplier) {
            availability.push({
              supplierId: 'direct_supplier',
              supplierName: 'Fornecedor Direto',
              price: directSupplier.price,
              available: directSupplier.available,
              leadTime: directSupplier.leadTime,
              minimumOrder: directSupplier.minimumOrder,
              lastUpdated: directSupplier.lastUpdated,
            });
          }
          
          continue;
        }
        
        // Verificar se o fornecedor está configurado
        if (!this.apiKeys[supplier.id]) {
          continue;
        }
        
        // Buscar disponibilidade do fornecedor
        const supplierData = await this.checkProductWithSupplier(supplier.id, product.sku);
        
        if (supplierData) {
          availability.push({
            supplierId: supplier.id,
            supplierName: supplier.name,
            price: supplierData.price,
            available: supplierData.available,
            leadTime: supplierData.leadTime,
            minimumOrder: supplierData.minimumOrder,
            lastUpdated: new Date().toISOString(),
          });
        }
      }
      
      return {
        productId,
        sku: product.sku,
        name: product.name,
        availability,
      };
    } catch (error) {
      this.logger.error(`Erro ao verificar disponibilidade do produto ${productId}`, error);
      throw error;
    }
  }

  /**
   * Verifica disponibilidade de um produto em um fornecedor específico (simulado)
   * @param {string} supplierId - ID do fornecedor
   * @param {string} sku - SKU do produto
   */
  async checkProductWithSupplier(supplierId, sku) {
    // Simulação - em produção, usaria a API real do fornecedor
    this.logger.info(`Verificando disponibilidade do produto ${sku} com fornecedor ${supplierId}`);
    
    // Simular atraso de rede
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Simular resposta (80% de chance de ter o produto)
    if (Math.random() > 0.2) {
      return {
        price: parseFloat((Math.random() * 50 + 10).toFixed(2)),
        available: Math.floor(Math.random() * 100) + 1,
        leadTime: Math.floor(Math.random() * 14) + 1, // 1-15 dias
        minimumOrder: Math.floor(Math.random() * 5) + 1,
      };
    }
    
    return null; // Produto não disponível
  }

  /**
   * Retorna a lista de fornecedores suportados
   */
  getSupportedSuppliers() {
    this.checkInitialized();
    return this.supportedSuppliers;
  }

  /**
   * Ativa ou desativa um fornecedor
   * @param {string} supplierId - ID do fornecedor
   * @param {boolean} enabled - Status de ativação
   */
  async toggleSupplier(supplierId, enabled) {
    try {
      this.checkInitialized();
      
      const supplierIndex = this.supportedSuppliers.findIndex(s => s.id === supplierId);
      
      if (supplierIndex === -1) {
        throw new Error(`Fornecedor ${supplierId} não encontrado`);
      }
      
      this.supportedSuppliers[supplierIndex].enabled = enabled;
      
      await this.saveConfig();
      
      return true;
    } catch (error) {
      this.logger.error(`Erro ao ${enabled ? 'ativar' : 'desativar'} fornecedor ${supplierId}`, error);
      throw error;
    }
  }

  /**
   * Adiciona um novo fornecedor personalizado
   * @param {Object} supplierData - Dados do fornecedor
   */
  async addCustomSupplier(supplierData) {
    try {
      this.checkInitialized();
      
      // Validar dados do fornecedor
      if (!supplierData.name) {
        throw new Error('Nome do fornecedor é obrigatório');
      }
      
      // Gerar ID único para o fornecedor
      const supplierId = `custom_${Date.now()}`;
      
      // Adicionar à lista de fornecedores suportados
      this.supportedSuppliers.push({
        id: supplierId,
        name: supplierData.name,
        enabled: true,
        custom: true,
      });
      
      // Salvar configuração
      await this.saveConfig();
      
      // Adicionar informações detalhadas no Firestore
      await firestoreService.addDocument('suppliers', {
        id: supplierId,
        name: supplierData.name,
        contactName: supplierData.contactName,
        email: supplierData.email,
        phone: supplierData.phone,
        address: supplierData.address,
        notes: supplierData.notes,
        categories: supplierData.categories || [],
        paymentTerms: supplierData.paymentTerms,
        createdAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
      });
      
      this.logger.info(`Fornecedor personalizado ${supplierData.name} adicionado com ID ${supplierId}`);
      
      return {
        success: true,
        supplierId,
        name: supplierData.name,
      };
    } catch (error) {
      this.logger.error('Erro ao adicionar fornecedor personalizado', error);
      throw error;
    }
  }
}

// Exportar instância única do serviço
export const supplierIntegrationService = new SupplierIntegrationService();