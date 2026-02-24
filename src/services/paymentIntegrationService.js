import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { firestoreService } from './firestoreService';
import { useLogger } from '../hooks/useLogger';

/**
 * Serviço de Integração com Sistemas de Pagamento
 * 
 * Este serviço fornece métodos para integração com diferentes gateways de pagamento,
 * processamento de transações, verificação de status e geração de recibos.
 */
class PaymentIntegrationService {
  constructor() {
    this.logger = useLogger('PaymentIntegrationService');
    this.apiKeys = {};
    this.initialized = false;
    this.supportedGateways = [
      { id: 'mercadopago', name: 'Mercado Pago', enabled: true },
      { id: 'pagseguro', name: 'PagSeguro', enabled: true },
      { id: 'stripe', name: 'Stripe', enabled: true },
      { id: 'paypal', name: 'PayPal', enabled: true },
    ];
  }

  /**
   * Inicializa o serviço carregando as configurações salvas
   */
  async initialize() {
    try {
      // Carregar configurações salvas
      const savedConfig = await AsyncStorage.getItem('payment_integration_config');
      if (savedConfig) {
        const config = JSON.parse(savedConfig);
        this.apiKeys = config.apiKeys || {};
        this.supportedGateways = config.supportedGateways || this.supportedGateways;
      }
      
      this.initialized = true;
      this.logger.info('Serviço de integração de pagamento inicializado');
      return true;
    } catch (error) {
      this.logger.error('Erro ao inicializar serviço de pagamento', error);
      return false;
    }
  }

  /**
   * Verifica se o serviço está inicializado
   */
  checkInitialized() {
    if (!this.initialized) {
      throw new Error('O serviço de pagamento não foi inicializado. Chame initialize() primeiro.');
    }
  }

  /**
   * Configura as chaves de API para um gateway específico
   * @param {string} gatewayId - ID do gateway de pagamento
   * @param {Object} keys - Chaves de API
   */
  async configureGateway(gatewayId, keys) {
    try {
      this.checkInitialized();
      
      // Verificar se o gateway é suportado
      const gateway = this.supportedGateways.find(g => g.id === gatewayId);
      if (!gateway) {
        throw new Error(`Gateway de pagamento '${gatewayId}' não suportado`);
      }
      
      // Atualizar chaves de API
      this.apiKeys[gatewayId] = keys;
      
      // Salvar configuração
      await this.saveConfig();
      
      this.logger.info(`Gateway ${gatewayId} configurado com sucesso`);
      return true;
    } catch (error) {
      this.logger.error(`Erro ao configurar gateway ${gatewayId}`, error);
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
        supportedGateways: this.supportedGateways,
      };
      
      await AsyncStorage.setItem('payment_integration_config', JSON.stringify(config));
      return true;
    } catch (error) {
      this.logger.error('Erro ao salvar configuração de pagamento', error);
      throw error;
    }
  }

  /**
   * Processa um pagamento
   * @param {string} gatewayId - ID do gateway de pagamento
   * @param {Object} paymentData - Dados do pagamento
   * @param {Object} options - Opções adicionais
   */
  async processPayment(gatewayId, paymentData, options = {}) {
    try {
      this.checkInitialized();
      
      // Verificar se o gateway está configurado
      if (!this.apiKeys[gatewayId]) {
        throw new Error(`Gateway ${gatewayId} não está configurado`);
      }
      
      // Registrar tentativa de pagamento
      const paymentAttempt = {
        gatewayId,
        amount: paymentData.amount,
        currency: paymentData.currency || 'BRL',
        description: paymentData.description,
        customerId: paymentData.customerId,
        timestamp: new Date().toISOString(),
        status: 'pending',
      };
      
      // Salvar tentativa no Firestore
      const paymentId = await firestoreService.addDocument('payment_attempts', paymentAttempt);
      
      // Processar pagamento de acordo com o gateway
      let paymentResult;
      
      switch (gatewayId) {
        case 'mercadopago':
          paymentResult = await this.processMercadoPagoPayment(paymentData, this.apiKeys[gatewayId]);
          break;
        case 'pagseguro':
          paymentResult = await this.processPagSeguroPayment(paymentData, this.apiKeys[gatewayId]);
          break;
        case 'stripe':
          paymentResult = await this.processStripePayment(paymentData, this.apiKeys[gatewayId]);
          break;
        case 'paypal':
          paymentResult = await this.processPayPalPayment(paymentData, this.apiKeys[gatewayId]);
          break;
        default:
          throw new Error(`Gateway ${gatewayId} não implementado`);
      }
      
      // Atualizar status do pagamento
      await firestoreService.updateDocument('payment_attempts', paymentId, {
        status: paymentResult.success ? 'completed' : 'failed',
        gatewayResponse: paymentResult.response,
        transactionId: paymentResult.transactionId,
        completedAt: paymentResult.success ? new Date().toISOString() : null,
      });
      
      // Registrar transação se o pagamento foi bem-sucedido
      if (paymentResult.success) {
        const transaction = {
          type: 'income',
          amount: paymentData.amount,
          description: paymentData.description || 'Pagamento processado',
          category: 'sales',
          paymentMethod: gatewayId,
          customerId: paymentData.customerId,
          orderId: paymentData.orderId,
          transactionId: paymentResult.transactionId,
          timestamp: new Date().toISOString(),
        };
        
        await firestoreService.addDocument('transactions', transaction);
      }
      
      return {
        success: paymentResult.success,
        paymentId,
        transactionId: paymentResult.transactionId,
        message: paymentResult.message,
        details: paymentResult.details,
      };
    } catch (error) {
      this.logger.error(`Erro ao processar pagamento com ${gatewayId}`, error);
      throw error;
    }
  }

  /**
   * Processa pagamento com Mercado Pago
   * @param {Object} paymentData - Dados do pagamento
   * @param {Object} apiKeys - Chaves de API
   */
  async processMercadoPagoPayment(paymentData, apiKeys) {
    // Implementação simulada - em produção, usaria a API real do Mercado Pago
    this.logger.info('Processando pagamento com Mercado Pago', { amount: paymentData.amount });
    
    // Simulação de processamento
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Simulação de resposta bem-sucedida
    return {
      success: true,
      transactionId: `MP-${Date.now()}`,
      message: 'Pagamento processado com sucesso',
      response: {
        status: 'approved',
        status_detail: 'accredited',
        id: Date.now().toString(),
      },
    };
  }

  /**
   * Processa pagamento com PagSeguro
   * @param {Object} paymentData - Dados do pagamento
   * @param {Object} apiKeys - Chaves de API
   */
  async processPagSeguroPayment(paymentData, apiKeys) {
    // Implementação simulada - em produção, usaria a API real do PagSeguro
    this.logger.info('Processando pagamento com PagSeguro', { amount: paymentData.amount });
    
    // Simulação de processamento
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Simulação de resposta bem-sucedida
    return {
      success: true,
      transactionId: `PS-${Date.now()}`,
      message: 'Pagamento processado com sucesso',
      response: {
        code: Date.now().toString(),
        status: 3, // 3 = Pago
        date: new Date().toISOString(),
      },
    };
  }

  /**
   * Processa pagamento com Stripe
   * @param {Object} paymentData - Dados do pagamento
   * @param {Object} apiKeys - Chaves de API
   */
  async processStripePayment(paymentData, apiKeys) {
    // Implementação simulada - em produção, usaria a API real do Stripe
    this.logger.info('Processando pagamento com Stripe', { amount: paymentData.amount });
    
    // Simulação de processamento
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Simulação de resposta bem-sucedida
    return {
      success: true,
      transactionId: `ST-${Date.now()}`,
      message: 'Pagamento processado com sucesso',
      response: {
        id: `ch_${Date.now()}`,
        status: 'succeeded',
        amount: paymentData.amount * 100, // Stripe usa centavos
        currency: paymentData.currency || 'brl',
      },
    };
  }

  /**
   * Processa pagamento com PayPal
   * @param {Object} paymentData - Dados do pagamento
   * @param {Object} apiKeys - Chaves de API
   */
  async processPayPalPayment(paymentData, apiKeys) {
    // Implementação simulada - em produção, usaria a API real do PayPal
    this.logger.info('Processando pagamento com PayPal', { amount: paymentData.amount });
    
    // Simulação de processamento
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Simulação de resposta bem-sucedida
    return {
      success: true,
      transactionId: `PP-${Date.now()}`,
      message: 'Pagamento processado com sucesso',
      response: {
        id: Date.now().toString(),
        state: 'approved',
        create_time: new Date().toISOString(),
      },
    };
  }

  /**
   * Verifica o status de um pagamento
   * @param {string} paymentId - ID do pagamento
   */
  async checkPaymentStatus(paymentId) {
    try {
      this.checkInitialized();
      
      // Buscar dados do pagamento no Firestore
      const payment = await firestoreService.getDocument('payment_attempts', paymentId);
      
      if (!payment) {
        throw new Error(`Pagamento com ID ${paymentId} não encontrado`);
      }
      
      return {
        paymentId,
        status: payment.status,
        gatewayId: payment.gatewayId,
        amount: payment.amount,
        currency: payment.currency,
        transactionId: payment.transactionId,
        timestamp: payment.timestamp,
        completedAt: payment.completedAt,
      };
    } catch (error) {
      this.logger.error(`Erro ao verificar status do pagamento ${paymentId}`, error);
      throw error;
    }
  }

  /**
   * Gera um recibo para um pagamento
   * @param {string} paymentId - ID do pagamento
   */
  async generateReceipt(paymentId) {
    try {
      this.checkInitialized();
      
      // Buscar dados do pagamento
      const payment = await this.checkPaymentStatus(paymentId);
      
      if (payment.status !== 'completed') {
        throw new Error(`Não é possível gerar recibo para pagamento não concluído (status: ${payment.status})`);
      }
      
      // Buscar dados do cliente
      let customer = null;
      if (payment.customerId) {
        customer = await firestoreService.getDocument('customers', payment.customerId);
      }
      
      // Gerar recibo (formato JSON para este exemplo)
      const receipt = {
        receiptId: `REC-${Date.now()}`,
        paymentId: payment.paymentId,
        transactionId: payment.transactionId,
        amount: payment.amount,
        currency: payment.currency,
        paymentMethod: payment.gatewayId,
        paymentDate: payment.completedAt,
        customer: customer ? {
          id: customer.id,
          name: customer.name,
          email: customer.email,
        } : null,
        issueDate: new Date().toISOString(),
        businessInfo: {
          name: 'Cozinha Pro',
          document: '12.345.678/0001-90',
          address: 'Rua Exemplo, 123 - São Paulo/SP',
        },
      };
      
      // Salvar recibo no Firestore
      await firestoreService.addDocument('receipts', receipt);
      
      return receipt;
    } catch (error) {
      this.logger.error(`Erro ao gerar recibo para pagamento ${paymentId}`, error);
      throw error;
    }
  }

  /**
   * Retorna a lista de gateways de pagamento suportados
   */
  getSupportedGateways() {
    this.checkInitialized();
    return this.supportedGateways;
  }

  /**
   * Ativa ou desativa um gateway de pagamento
   * @param {string} gatewayId - ID do gateway
   * @param {boolean} enabled - Status de ativação
   */
  async toggleGateway(gatewayId, enabled) {
    try {
      this.checkInitialized();
      
      const gatewayIndex = this.supportedGateways.findIndex(g => g.id === gatewayId);
      
      if (gatewayIndex === -1) {
        throw new Error(`Gateway ${gatewayId} não encontrado`);
      }
      
      this.supportedGateways[gatewayIndex].enabled = enabled;
      
      await this.saveConfig();
      
      return true;
    } catch (error) {
      this.logger.error(`Erro ao ${enabled ? 'ativar' : 'desativar'} gateway ${gatewayId}`, error);
      throw error;
    }
  }
}

// Exportar instância única do serviço
export const paymentIntegrationService = new PaymentIntegrationService();