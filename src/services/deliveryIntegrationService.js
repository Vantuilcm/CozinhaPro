import AsyncStorage from '@react-native-async-storage/async-storage';
import { firestoreService } from './firestoreService';
import { useLogger } from '../hooks/useLogger';

/**
 * Serviço de Integração com Sistemas de Delivery
 * 
 * Este serviço fornece métodos para integração com diferentes plataformas de delivery,
 * gerenciamento de pedidos, rastreamento de entregas e sincronização de dados.
 */
class DeliveryIntegrationService {
  constructor() {
    this.logger = useLogger('DeliveryIntegrationService');
    this.apiKeys = {};
    this.initialized = false;
    this.supportedPlatforms = [
      { id: 'ifood', name: 'iFood', enabled: true },
      { id: 'uber_eats', name: 'Uber Eats', enabled: true },
      { id: 'rappi', name: 'Rappi', enabled: true },
      { id: 'custom', name: 'Entrega Própria', enabled: true },
    ];
    this.deliveryStatus = {
      PENDING: 'pending',
      CONFIRMED: 'confirmed',
      PREPARING: 'preparing',
      READY: 'ready',
      OUT_FOR_DELIVERY: 'out_for_delivery',
      DELIVERED: 'delivered',
      CANCELLED: 'cancelled',
    };
  }

  /**
   * Inicializa o serviço carregando as configurações salvas
   */
  async initialize() {
    try {
      // Carregar configurações salvas
      const savedConfig = await AsyncStorage.getItem('delivery_integration_config');
      if (savedConfig) {
        const config = JSON.parse(savedConfig);
        this.apiKeys = config.apiKeys || {};
        this.supportedPlatforms = config.supportedPlatforms || this.supportedPlatforms;
      }
      
      this.initialized = true;
      this.logger.info('Serviço de integração de delivery inicializado');
      return true;
    } catch (error) {
      this.logger.error('Erro ao inicializar serviço de delivery', error);
      return false;
    }
  }

  /**
   * Verifica se o serviço está inicializado
   */
  checkInitialized() {
    if (!this.initialized) {
      throw new Error('O serviço de delivery não foi inicializado. Chame initialize() primeiro.');
    }
  }

  /**
   * Configura as chaves de API para uma plataforma específica
   * @param {string} platformId - ID da plataforma de delivery
   * @param {Object} keys - Chaves de API
   */
  async configurePlatform(platformId, keys) {
    try {
      this.checkInitialized();
      
      // Verificar se a plataforma é suportada
      const platform = this.supportedPlatforms.find(p => p.id === platformId);
      if (!platform) {
        throw new Error(`Plataforma de delivery '${platformId}' não suportada`);
      }
      
      // Atualizar chaves de API
      this.apiKeys[platformId] = keys;
      
      // Salvar configuração
      await this.saveConfig();
      
      this.logger.info(`Plataforma ${platformId} configurada com sucesso`);
      return true;
    } catch (error) {
      this.logger.error(`Erro ao configurar plataforma ${platformId}`, error);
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
        supportedPlatforms: this.supportedPlatforms,
      };
      
      await AsyncStorage.setItem('delivery_integration_config', JSON.stringify(config));
      return true;
    } catch (error) {
      this.logger.error('Erro ao salvar configuração de delivery', error);
      throw error;
    }
  }

  /**
   * Sincroniza pedidos de uma plataforma específica
   * @param {string} platformId - ID da plataforma de delivery
   */
  async syncOrders(platformId) {
    try {
      this.checkInitialized();
      
      // Verificar se a plataforma está configurada
      if (!this.apiKeys[platformId] && platformId !== 'custom') {
        throw new Error(`Plataforma ${platformId} não está configurada`);
      }
      
      // Registrar início da sincronização
      this.logger.info(`Iniciando sincronização de pedidos da plataforma ${platformId}`);
      
      // Buscar pedidos da plataforma (simulado)
      const platformOrders = await this.fetchOrdersFromPlatform(platformId);
      
      // Processar cada pedido
      const results = [];
      for (const order of platformOrders) {
        // Verificar se o pedido já existe no Firestore
        const existingOrder = await firestoreService.queryCollection('orders', [
          ['platformId', '==', platformId],
          ['platformOrderId', '==', order.platformOrderId],
        ]);
        
        if (existingOrder && existingOrder.length > 0) {
          // Atualizar pedido existente
          await firestoreService.updateDocument('orders', existingOrder[0].id, {
            status: order.status,
            lastUpdated: new Date().toISOString(),
            platformData: order.platformData,
          });
          
          results.push({
            orderId: existingOrder[0].id,
            platformOrderId: order.platformOrderId,
            action: 'updated',
          });
        } else {
          // Criar novo pedido
          const newOrder = {
            platformId,
            platformOrderId: order.platformOrderId,
            customerId: order.customerId,
            items: order.items,
            total: order.total,
            deliveryAddress: order.deliveryAddress,
            status: order.status,
            createdAt: new Date().toISOString(),
            lastUpdated: new Date().toISOString(),
            platformData: order.platformData,
          };
          
          const orderId = await firestoreService.addDocument('orders', newOrder);
          
          results.push({
            orderId,
            platformOrderId: order.platformOrderId,
            action: 'created',
          });
        }
      }
      
      // Registrar conclusão da sincronização
      this.logger.info(`Sincronização concluída: ${results.length} pedidos processados`);
      
      return {
        success: true,
        platform: platformId,
        ordersProcessed: results.length,
        results,
      };
    } catch (error) {
      this.logger.error(`Erro ao sincronizar pedidos da plataforma ${platformId}`, error);
      throw error;
    }
  }

  /**
   * Busca pedidos de uma plataforma (simulado)
   * @param {string} platformId - ID da plataforma
   */
  async fetchOrdersFromPlatform(platformId) {
    // Simulação - em produção, usaria a API real da plataforma
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Gerar pedidos simulados
    const orders = [];
    const numOrders = Math.floor(Math.random() * 5) + 1; // 1 a 5 pedidos
    
    for (let i = 0; i < numOrders; i++) {
      const orderId = `${platformId}-${Date.now()}-${i}`;
      const status = this.getRandomStatus();
      
      orders.push({
        platformOrderId: orderId,
        customerId: `customer-${Math.floor(Math.random() * 1000)}`,
        items: this.generateRandomItems(),
        total: parseFloat((Math.random() * 200 + 20).toFixed(2)),
        deliveryAddress: {
          street: 'Rua Exemplo',
          number: `${Math.floor(Math.random() * 1000)}`,
          complement: 'Apto 101',
          neighborhood: 'Centro',
          city: 'São Paulo',
          state: 'SP',
          zipCode: '01001-000',
        },
        status,
        platformData: {
          estimatedDeliveryTime: Math.floor(Math.random() * 60) + 30, // 30 a 90 minutos
          deliveryFee: parseFloat((Math.random() * 15).toFixed(2)),
          paymentMethod: this.getRandomPaymentMethod(),
        },
      });
    }
    
    return orders;
  }

  /**
   * Gera itens aleatórios para pedidos simulados
   */
  generateRandomItems() {
    const items = [];
    const numItems = Math.floor(Math.random() * 5) + 1; // 1 a 5 itens
    
    const possibleItems = [
      { name: 'Bolo de Chocolate', price: 45.90 },
      { name: 'Torta de Limão', price: 40.50 },
      { name: 'Brigadeiro (caixa com 20)', price: 35.00 },
      { name: 'Pudim', price: 30.00 },
      { name: 'Cupcake (6 unidades)', price: 25.00 },
      { name: 'Pão de Mel (10 unidades)', price: 28.00 },
      { name: 'Brownie (5 unidades)', price: 22.50 },
    ];
    
    for (let i = 0; i < numItems; i++) {
      const item = possibleItems[Math.floor(Math.random() * possibleItems.length)];
      const quantity = Math.floor(Math.random() * 3) + 1; // 1 a 3 unidades
      
      items.push({
        name: item.name,
        price: item.price,
        quantity,
        total: parseFloat((item.price * quantity).toFixed(2)),
      });
    }
    
    return items;
  }

  /**
   * Retorna um status aleatório para pedidos simulados
   */
  getRandomStatus() {
    const statuses = Object.values(this.deliveryStatus);
    return statuses[Math.floor(Math.random() * statuses.length)];
  }

  /**
   * Retorna um método de pagamento aleatório para pedidos simulados
   */
  getRandomPaymentMethod() {
    const methods = ['credit_card', 'debit_card', 'pix', 'cash', 'voucher'];
    return methods[Math.floor(Math.random() * methods.length)];
  }

  /**
   * Atualiza o status de um pedido
   * @param {string} orderId - ID do pedido
   * @param {string} status - Novo status
   */
  async updateOrderStatus(orderId, status) {
    try {
      this.checkInitialized();
      
      // Verificar se o status é válido
      if (!Object.values(this.deliveryStatus).includes(status)) {
        throw new Error(`Status inválido: ${status}`);
      }
      
      // Buscar pedido no Firestore
      const order = await firestoreService.getDocument('orders', orderId);
      
      if (!order) {
        throw new Error(`Pedido com ID ${orderId} não encontrado`);
      }
      
      // Atualizar status no Firestore
      await firestoreService.updateDocument('orders', orderId, {
        status,
        lastUpdated: new Date().toISOString(),
      });
      
      // Se a plataforma não for 'custom', sincronizar com a plataforma externa
      if (order.platformId !== 'custom') {
        await this.syncStatusWithPlatform(order.platformId, order.platformOrderId, status);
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
   * Sincroniza o status de um pedido com a plataforma externa
   * @param {string} platformId - ID da plataforma
   * @param {string} platformOrderId - ID do pedido na plataforma
   * @param {string} status - Novo status
   */
  async syncStatusWithPlatform(platformId, platformOrderId, status) {
    // Simulação - em produção, usaria a API real da plataforma
    this.logger.info(`Sincronizando status ${status} com a plataforma ${platformId} para o pedido ${platformOrderId}`);
    
    // Simular atraso de rede
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Simular resposta bem-sucedida
    return {
      success: true,
      platformId,
      platformOrderId,
      status,
    };
  }

  /**
   * Busca informações de rastreamento de um pedido
   * @param {string} orderId - ID do pedido
   */
  async getDeliveryTracking(orderId) {
    try {
      this.checkInitialized();
      
      // Buscar pedido no Firestore
      const order = await firestoreService.getDocument('orders', orderId);
      
      if (!order) {
        throw new Error(`Pedido com ID ${orderId} não encontrado`);
      }
      
      // Se for entrega própria, retornar informações locais
      if (order.platformId === 'custom') {
        return {
          orderId,
          status: order.status,
          estimatedDeliveryTime: order.platformData?.estimatedDeliveryTime || 45,
          deliveryPerson: order.platformData?.deliveryPerson || 'Entregador não atribuído',
          currentLocation: null, // Não disponível para entrega própria
          lastUpdate: order.lastUpdated,
        };
      }
      
      // Para plataformas externas, buscar informações de rastreamento
      const trackingInfo = await this.fetchTrackingFromPlatform(
        order.platformId,
        order.platformOrderId
      );
      
      return {
        orderId,
        platformOrderId: order.platformOrderId,
        status: trackingInfo.status || order.status,
        estimatedDeliveryTime: trackingInfo.estimatedDeliveryTime,
        deliveryPerson: trackingInfo.deliveryPerson,
        currentLocation: trackingInfo.currentLocation,
        lastUpdate: trackingInfo.lastUpdate || order.lastUpdated,
      };
    } catch (error) {
      this.logger.error(`Erro ao buscar rastreamento do pedido ${orderId}`, error);
      throw error;
    }
  }

  /**
   * Busca informações de rastreamento de um pedido na plataforma externa
   * @param {string} platformId - ID da plataforma
   * @param {string} platformOrderId - ID do pedido na plataforma
   */
  async fetchTrackingFromPlatform(platformId, platformOrderId) {
    // Simulação - em produção, usaria a API real da plataforma
    this.logger.info(`Buscando rastreamento na plataforma ${platformId} para o pedido ${platformOrderId}`);
    
    // Simular atraso de rede
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Gerar dados simulados de rastreamento
    const statuses = Object.values(this.deliveryStatus);
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    
    return {
      status,
      estimatedDeliveryTime: Math.floor(Math.random() * 30) + 15, // 15 a 45 minutos
      deliveryPerson: 'João da Silva',
      currentLocation: {
        latitude: -23.550520 + (Math.random() * 0.1 - 0.05),
        longitude: -46.633309 + (Math.random() * 0.1 - 0.05),
        lastUpdate: new Date().toISOString(),
      },
      lastUpdate: new Date().toISOString(),
    };
  }

  /**
   * Cria um pedido para entrega própria
   * @param {Object} orderData - Dados do pedido
   */
  async createCustomDelivery(orderData) {
    try {
      this.checkInitialized();
      
      // Validar dados do pedido
      if (!orderData.customerId || !orderData.items || !orderData.deliveryAddress) {
        throw new Error('Dados do pedido incompletos');
      }
      
      // Criar pedido no Firestore
      const newOrder = {
        platformId: 'custom',
        platformOrderId: `CUSTOM-${Date.now()}`,
        customerId: orderData.customerId,
        items: orderData.items,
        total: orderData.items.reduce((sum, item) => sum + item.total, 0),
        deliveryAddress: orderData.deliveryAddress,
        status: this.deliveryStatus.CONFIRMED,
        createdAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
        platformData: {
          estimatedDeliveryTime: orderData.estimatedDeliveryTime || 45,
          deliveryFee: orderData.deliveryFee || 0,
          paymentMethod: orderData.paymentMethod || 'not_specified',
          deliveryPerson: orderData.deliveryPerson,
          notes: orderData.notes,
        },
      };
      
      const orderId = await firestoreService.addDocument('orders', newOrder);
      
      this.logger.info(`Pedido de entrega própria criado com ID ${orderId}`);
      
      return {
        success: true,
        orderId,
        platformOrderId: newOrder.platformOrderId,
        status: newOrder.status,
      };
    } catch (error) {
      this.logger.error('Erro ao criar pedido de entrega própria', error);
      throw error;
    }
  }

  /**
   * Atribui um entregador a um pedido de entrega própria
   * @param {string} orderId - ID do pedido
   * @param {string} deliveryPerson - Nome do entregador
   */
  async assignDeliveryPerson(orderId, deliveryPerson) {
    try {
      this.checkInitialized();
      
      // Buscar pedido no Firestore
      const order = await firestoreService.getDocument('orders', orderId);
      
      if (!order) {
        throw new Error(`Pedido com ID ${orderId} não encontrado`);
      }
      
      if (order.platformId !== 'custom') {
        throw new Error('Esta operação só é válida para pedidos de entrega própria');
      }
      
      // Atualizar pedido no Firestore
      await firestoreService.updateDocument('orders', orderId, {
        'platformData.deliveryPerson': deliveryPerson,
        lastUpdated: new Date().toISOString(),
      });
      
      this.logger.info(`Entregador ${deliveryPerson} atribuído ao pedido ${orderId}`);
      
      return {
        success: true,
        orderId,
        deliveryPerson,
      };
    } catch (error) {
      this.logger.error(`Erro ao atribuir entregador ao pedido ${orderId}`, error);
      throw error;
    }
  }

  /**
   * Retorna a lista de plataformas de delivery suportadas
   */
  getSupportedPlatforms() {
    this.checkInitialized();
    return this.supportedPlatforms;
  }

  /**
   * Ativa ou desativa uma plataforma de delivery
   * @param {string} platformId - ID da plataforma
   * @param {boolean} enabled - Status de ativação
   */
  async togglePlatform(platformId, enabled) {
    try {
      this.checkInitialized();
      
      const platformIndex = this.supportedPlatforms.findIndex(p => p.id === platformId);
      
      if (platformIndex === -1) {
        throw new Error(`Plataforma ${platformId} não encontrada`);
      }
      
      this.supportedPlatforms[platformIndex].enabled = enabled;
      
      await this.saveConfig();
      
      return true;
    } catch (error) {
      this.logger.error(`Erro ao ${enabled ? 'ativar' : 'desativar'} plataforma ${platformId}`, error);
      throw error;
    }
  }
}

// Exportar instância única do serviço
export const deliveryIntegrationService = new DeliveryIntegrationService();