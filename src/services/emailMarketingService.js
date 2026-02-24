import AsyncStorage from '@react-native-async-storage/async-storage';
import { firestoreService } from './firestoreService';
import { useLogger } from '../hooks/useLogger';

/**
 * Serviço de E-mail Marketing
 * 
 * Este serviço fornece métodos para gerenciamento de campanhas de e-mail marketing,
 * segmentação de clientes, automação de mensagens e análise de resultados.
 */
class EmailMarketingService {
  constructor() {
    this.logger = useLogger('EmailMarketingService');
    this.apiKeys = {};
    this.initialized = false;
    this.supportedPlatforms = [
      { id: 'mailchimp', name: 'Mailchimp', enabled: true },
      { id: 'sendgrid', name: 'SendGrid', enabled: true },
      { id: 'activecampaign', name: 'ActiveCampaign', enabled: true },
      { id: 'custom', name: 'Plataforma Própria', enabled: true },
    ];
    this.campaignStatus = {
      DRAFT: 'draft',
      SCHEDULED: 'scheduled',
      SENDING: 'sending',
      SENT: 'sent',
      CANCELLED: 'cancelled',
    };
  }

  /**
   * Inicializa o serviço carregando as configurações salvas
   */
  async initialize() {
    try {
      // Carregar configurações salvas
      const savedConfig = await AsyncStorage.getItem('email_marketing_config');
      if (savedConfig) {
        const config = JSON.parse(savedConfig);
        this.apiKeys = config.apiKeys || {};
        this.supportedPlatforms = config.supportedPlatforms || this.supportedPlatforms;
      }
      
      this.initialized = true;
      this.logger.info('Serviço de e-mail marketing inicializado');
      return true;
    } catch (error) {
      this.logger.error('Erro ao inicializar serviço de e-mail marketing', error);
      return false;
    }
  }

  /**
   * Verifica se o serviço está inicializado
   */
  checkInitialized() {
    if (!this.initialized) {
      throw new Error('O serviço de e-mail marketing não foi inicializado. Chame initialize() primeiro.');
    }
  }

  /**
   * Configura as chaves de API para uma plataforma específica
   * @param {string} platformId - ID da plataforma de e-mail marketing
   * @param {Object} keys - Chaves de API
   */
  async configurePlatform(platformId, keys) {
    try {
      this.checkInitialized();
      
      // Verificar se a plataforma é suportada
      const platform = this.supportedPlatforms.find(p => p.id === platformId);
      if (!platform) {
        throw new Error(`Plataforma de e-mail marketing '${platformId}' não suportada`);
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
      
      await AsyncStorage.setItem('email_marketing_config', JSON.stringify(config));
      return true;
    } catch (error) {
      this.logger.error('Erro ao salvar configuração de e-mail marketing', error);
      throw error;
    }
  }

  /**
   * Cria uma nova lista de contatos
   * @param {string} platformId - ID da plataforma
   * @param {Object} listData - Dados da lista
   */
  async createContactList(platformId, listData) {
    try {
      this.checkInitialized();
      
      // Verificar se a plataforma está configurada
      if (!this.apiKeys[platformId] && platformId !== 'custom') {
        throw new Error(`Plataforma ${platformId} não está configurada`);
      }
      
      // Criar lista no Firestore
      const newList = {
        platformId,
        name: listData.name,
        description: listData.description || '',
        tags: listData.tags || [],
        createdAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
        contactCount: 0,
        platformListId: null,
      };
      
      const listId = await firestoreService.addDocument('contact_lists', newList);
      
      // Se não for plataforma própria, criar lista na plataforma externa
      if (platformId !== 'custom') {
        const platformResponse = await this.createListInPlatform(platformId, listData);
        
        // Atualizar com o ID da plataforma
        await firestoreService.updateDocument('contact_lists', listId, {
          platformListId: platformResponse.listId,
        });
      }
      
      this.logger.info(`Lista de contatos ${listData.name} criada com ID ${listId}`);
      
      return {
        success: true,
        listId,
        name: listData.name,
      };
    } catch (error) {
      this.logger.error('Erro ao criar lista de contatos', error);
      throw error;
    }
  }

  /**
   * Cria uma lista na plataforma externa (simulado)
   * @param {string} platformId - ID da plataforma
   * @param {Object} listData - Dados da lista
   */
  async createListInPlatform(platformId, listData) {
    // Simulação - em produção, usaria a API real da plataforma
    this.logger.info(`Criando lista ${listData.name} na plataforma ${platformId}`);
    
    // Simular atraso de rede
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Simular resposta bem-sucedida
    return {
      success: true,
      listId: `${platformId}_list_${Date.now()}`,
      message: 'Lista criada com sucesso',
    };
  }

  /**
   * Adiciona contatos a uma lista
   * @param {string} listId - ID da lista
   * @param {Array} contacts - Array de contatos
   */
  async addContactsToList(listId, contacts) {
    try {
      this.checkInitialized();
      
      // Buscar lista no Firestore
      const list = await firestoreService.getDocument('contact_lists', listId);
      
      if (!list) {
        throw new Error(`Lista com ID ${listId} não encontrada`);
      }
      
      // Validar contatos
      if (!contacts || !Array.isArray(contacts) || contacts.length === 0) {
        throw new Error('Nenhum contato válido fornecido');
      }
      
      // Processar cada contato
      const results = [];
      let addedCount = 0;
      
      for (const contact of contacts) {
        // Validar e-mail
        if (!contact.email || !this.isValidEmail(contact.email)) {
          results.push({
            email: contact.email || 'inválido',
            success: false,
            message: 'E-mail inválido',
          });
          continue;
        }
        
        // Verificar se o contato já existe
        const existingContacts = await firestoreService.queryCollection('contacts', [
          ['email', '==', contact.email],
          ['listId', '==', listId],
        ]);
        
        if (existingContacts && existingContacts.length > 0) {
          // Atualizar contato existente
          await firestoreService.updateDocument('contacts', existingContacts[0].id, {
            firstName: contact.firstName || existingContacts[0].firstName,
            lastName: contact.lastName || existingContacts[0].lastName,
            phone: contact.phone || existingContacts[0].phone,
            tags: [...new Set([...(existingContacts[0].tags || []), ...(contact.tags || [])])],
            customFields: { ...(existingContacts[0].customFields || {}), ...(contact.customFields || {}) },
            lastUpdated: new Date().toISOString(),
          });
          
          results.push({
            email: contact.email,
            success: true,
            action: 'updated',
            contactId: existingContacts[0].id,
          });
        } else {
          // Criar novo contato
          const newContact = {
            listId,
            email: contact.email,
            firstName: contact.firstName || '',
            lastName: contact.lastName || '',
            phone: contact.phone || '',
            tags: contact.tags || [],
            customFields: contact.customFields || {},
            subscribed: true,
            createdAt: new Date().toISOString(),
            lastUpdated: new Date().toISOString(),
          };
          
          const contactId = await firestoreService.addDocument('contacts', newContact);
          
          results.push({
            email: contact.email,
            success: true,
            action: 'created',
            contactId,
          });
          
          addedCount++;
        }
      }
      
      // Atualizar contagem de contatos na lista
      await firestoreService.updateDocument('contact_lists', listId, {
        contactCount: list.contactCount + addedCount,
        lastUpdated: new Date().toISOString(),
      });
      
      // Se não for plataforma própria, sincronizar com a plataforma externa
      if (list.platformId !== 'custom') {
        await this.syncContactsWithPlatform(list.platformId, list.platformListId, contacts);
      }
      
      this.logger.info(`${addedCount} contatos adicionados à lista ${listId}`);
      
      return {
        success: true,
        listId,
        contactsProcessed: contacts.length,
        contactsAdded: addedCount,
        results,
      };
    } catch (error) {
      this.logger.error(`Erro ao adicionar contatos à lista ${listId}`, error);
      throw error;
    }
  }

  /**
   * Valida um endereço de e-mail
   * @param {string} email - Endereço de e-mail
   */
  isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(String(email).toLowerCase());
  }

  /**
   * Sincroniza contatos com a plataforma externa (simulado)
   * @param {string} platformId - ID da plataforma
   * @param {string} platformListId - ID da lista na plataforma
   * @param {Array} contacts - Array de contatos
   */
  async syncContactsWithPlatform(platformId, platformListId, contacts) {
    // Simulação - em produção, usaria a API real da plataforma
    this.logger.info(`Sincronizando ${contacts.length} contatos com a plataforma ${platformId}`);
    
    // Simular atraso de rede
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Simular resposta bem-sucedida
    return {
      success: true,
      contactsProcessed: contacts.length,
      message: 'Contatos sincronizados com sucesso',
    };
  }

  /**
   * Cria uma nova campanha de e-mail
   * @param {string} platformId - ID da plataforma
   * @param {Object} campaignData - Dados da campanha
   */
  async createCampaign(platformId, campaignData) {
    try {
      this.checkInitialized();
      
      // Verificar se a plataforma está configurada
      if (!this.apiKeys[platformId] && platformId !== 'custom') {
        throw new Error(`Plataforma ${platformId} não está configurada`);
      }
      
      // Validar dados da campanha
      if (!campaignData.name || !campaignData.subject || !campaignData.content) {
        throw new Error('Dados da campanha incompletos');
      }
      
      // Verificar se a lista existe
      const list = await firestoreService.getDocument('contact_lists', campaignData.listId);
      if (!list) {
        throw new Error(`Lista com ID ${campaignData.listId} não encontrada`);
      }
      
      // Criar campanha no Firestore
      const newCampaign = {
        platformId,
        name: campaignData.name,
        subject: campaignData.subject,
        previewText: campaignData.previewText || '',
        content: campaignData.content,
        listId: campaignData.listId,
        scheduledFor: campaignData.scheduledFor || null,
        status: this.campaignStatus.DRAFT,
        createdAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
        stats: {
          sent: 0,
          opened: 0,
          clicked: 0,
          bounced: 0,
          unsubscribed: 0,
        },
        platformCampaignId: null,
      };
      
      const campaignId = await firestoreService.addDocument('email_campaigns', newCampaign);
      
      // Se não for plataforma própria, criar campanha na plataforma externa
      if (platformId !== 'custom') {
        const platformResponse = await this.createCampaignInPlatform(platformId, {
          ...campaignData,
          platformListId: list.platformListId,
        });
        
        // Atualizar com o ID da plataforma
        await firestoreService.updateDocument('email_campaigns', campaignId, {
          platformCampaignId: platformResponse.campaignId,
        });
      }
      
      this.logger.info(`Campanha ${campaignData.name} criada com ID ${campaignId}`);
      
      return {
        success: true,
        campaignId,
        name: campaignData.name,
        status: newCampaign.status,
      };
    } catch (error) {
      this.logger.error('Erro ao criar campanha de e-mail', error);
      throw error;
    }
  }

  /**
   * Cria uma campanha na plataforma externa (simulado)
   * @param {string} platformId - ID da plataforma
   * @param {Object} campaignData - Dados da campanha
   */
  async createCampaignInPlatform(platformId, campaignData) {
    // Simulação - em produção, usaria a API real da plataforma
    this.logger.info(`Criando campanha ${campaignData.name} na plataforma ${platformId}`);
    
    // Simular atraso de rede
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Simular resposta bem-sucedida
    return {
      success: true,
      campaignId: `${platformId}_campaign_${Date.now()}`,
      message: 'Campanha criada com sucesso',
    };
  }

  /**
   * Agenda ou envia uma campanha
   * @param {string} campaignId - ID da campanha
   * @param {Date} scheduledDate - Data de envio (opcional)
   */
  async scheduleCampaign(campaignId, scheduledDate = null) {
    try {
      this.checkInitialized();
      
      // Buscar campanha no Firestore
      const campaign = await firestoreService.getDocument('email_campaigns', campaignId);
      
      if (!campaign) {
        throw new Error(`Campanha com ID ${campaignId} não encontrada`);
      }
      
      // Verificar se a campanha já foi enviada
      if (campaign.status === this.campaignStatus.SENT) {
        throw new Error('Esta campanha já foi enviada');
      }
      
      // Determinar o novo status
      const newStatus = scheduledDate ? this.campaignStatus.SCHEDULED : this.campaignStatus.SENDING;
      const scheduledFor = scheduledDate ? scheduledDate.toISOString() : new Date().toISOString();
      
      // Atualizar campanha no Firestore
      await firestoreService.updateDocument('email_campaigns', campaignId, {
        status: newStatus,
        scheduledFor,
        lastUpdated: new Date().toISOString(),
      });
      
      // Se não for plataforma própria, agendar na plataforma externa
      if (campaign.platformId !== 'custom') {
        await this.scheduleCampaignInPlatform(
          campaign.platformId,
          campaign.platformCampaignId,
          scheduledDate
        );
      } else if (!scheduledDate) {
        // Se for plataforma própria e envio imediato, processar o envio
        await this.processCustomCampaignSending(campaignId);
      }
      
      this.logger.info(
        scheduledDate
          ? `Campanha ${campaignId} agendada para ${scheduledFor}`
          : `Campanha ${campaignId} enviada`
      );
      
      return {
        success: true,
        campaignId,
        status: newStatus,
        scheduledFor,
      };
    } catch (error) {
      this.logger.error(`Erro ao agendar/enviar campanha ${campaignId}`, error);
      throw error;
    }
  }

  /**
   * Agenda uma campanha na plataforma externa (simulado)
   * @param {string} platformId - ID da plataforma
   * @param {string} platformCampaignId - ID da campanha na plataforma
   * @param {Date} scheduledDate - Data de envio (opcional)
   */
  async scheduleCampaignInPlatform(platformId, platformCampaignId, scheduledDate = null) {
    // Simulação - em produção, usaria a API real da plataforma
    this.logger.info(
      scheduledDate
        ? `Agendando campanha ${platformCampaignId} na plataforma ${platformId}`
        : `Enviando campanha ${platformCampaignId} na plataforma ${platformId}`
    );
    
    // Simular atraso de rede
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Simular resposta bem-sucedida
    return {
      success: true,
      message: scheduledDate ? 'Campanha agendada com sucesso' : 'Campanha enviada com sucesso',
    };
  }

  /**
   * Processa o envio de uma campanha na plataforma própria (simulado)
   * @param {string} campaignId - ID da campanha
   */
  async processCustomCampaignSending(campaignId) {
    // Simulação - em produção, teria um sistema real de envio
    this.logger.info(`Processando envio da campanha ${campaignId} na plataforma própria`);
    
    // Buscar campanha
    const campaign = await firestoreService.getDocument('email_campaigns', campaignId);
    
    // Buscar contatos da lista
    const contacts = await firestoreService.queryCollection('contacts', [
      ['listId', '==', campaign.listId],
      ['subscribed', '==', true],
    ]);
    
    // Simular envio (em produção, enviaria e-mails reais)
    const sentCount = contacts.length;
    
    // Atualizar estatísticas
    await firestoreService.updateDocument('email_campaigns', campaignId, {
      status: this.campaignStatus.SENT,
      'stats.sent': sentCount,
      sentAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    });
    
    this.logger.info(`Campanha ${campaignId} enviada para ${sentCount} contatos`);
    
    return {
      success: true,
      sentCount,
    };
  }

  /**
   * Obtém estatísticas de uma campanha
   * @param {string} campaignId - ID da campanha
   */
  async getCampaignStats(campaignId) {
    try {
      this.checkInitialized();
      
      // Buscar campanha no Firestore
      const campaign = await firestoreService.getDocument('email_campaigns', campaignId);
      
      if (!campaign) {
        throw new Error(`Campanha com ID ${campaignId} não encontrada`);
      }
      
      // Se a campanha não foi enviada, retornar estatísticas vazias
      if (campaign.status !== this.campaignStatus.SENT) {
        return {
          campaignId,
          name: campaign.name,
          status: campaign.status,
          stats: campaign.stats,
          lastUpdated: campaign.lastUpdated,
        };
      }
      
      // Se não for plataforma própria, buscar estatísticas atualizadas
      if (campaign.platformId !== 'custom') {
        const platformStats = await this.fetchStatsFromPlatform(
          campaign.platformId,
          campaign.platformCampaignId
        );
        
        // Atualizar estatísticas no Firestore
        await firestoreService.updateDocument('email_campaigns', campaignId, {
          'stats.opened': platformStats.opened,
          'stats.clicked': platformStats.clicked,
          'stats.bounced': platformStats.bounced,
          'stats.unsubscribed': platformStats.unsubscribed,
          lastUpdated: new Date().toISOString(),
        });
        
        // Retornar estatísticas atualizadas
        return {
          campaignId,
          name: campaign.name,
          status: campaign.status,
          stats: {
            sent: campaign.stats.sent,
            opened: platformStats.opened,
            clicked: platformStats.clicked,
            bounced: platformStats.bounced,
            unsubscribed: platformStats.unsubscribed,
          },
          lastUpdated: new Date().toISOString(),
        };
      }
      
      // Para plataforma própria, gerar estatísticas simuladas
      return {
        campaignId,
        name: campaign.name,
        status: campaign.status,
        stats: campaign.stats,
        lastUpdated: campaign.lastUpdated,
      };
    } catch (error) {
      this.logger.error(`Erro ao obter estatísticas da campanha ${campaignId}`, error);
      throw error;
    }
  }

  /**
   * Busca estatísticas de uma campanha na plataforma externa (simulado)
   * @param {string} platformId - ID da plataforma
   * @param {string} platformCampaignId - ID da campanha na plataforma
   */
  async fetchStatsFromPlatform(platformId, platformCampaignId) {
    // Simulação - em produção, usaria a API real da plataforma
    this.logger.info(`Buscando estatísticas da campanha ${platformCampaignId} na plataforma ${platformId}`);
    
    // Simular atraso de rede
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Gerar estatísticas simuladas
    const sentBase = Math.floor(Math.random() * 1000) + 100;
    const openRate = 0.3 + (Math.random() * 0.4); // 30-70%
    const clickRate = 0.1 + (Math.random() * 0.2); // 10-30%
    const bounceRate = 0.01 + (Math.random() * 0.05); // 1-6%
    const unsubRate = 0.005 + (Math.random() * 0.02); // 0.5-2.5%
    
    return {
      opened: Math.floor(sentBase * openRate),
      clicked: Math.floor(sentBase * clickRate),
      bounced: Math.floor(sentBase * bounceRate),
      unsubscribed: Math.floor(sentBase * unsubRate),
    };
  }

  /**
   * Cria um template de e-mail
   * @param {Object} templateData - Dados do template
   */
  async createEmailTemplate(templateData) {
    try {
      this.checkInitialized();
      
      // Validar dados do template
      if (!templateData.name || !templateData.content) {
        throw new Error('Dados do template incompletos');
      }
      
      // Criar template no Firestore
      const newTemplate = {
        name: templateData.name,
        description: templateData.description || '',
        content: templateData.content,
        category: templateData.category || 'geral',
        tags: templateData.tags || [],
        createdAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
      };
      
      const templateId = await firestoreService.addDocument('email_templates', newTemplate);
      
      this.logger.info(`Template de e-mail ${templateData.name} criado com ID ${templateId}`);
      
      return {
        success: true,
        templateId,
        name: templateData.name,
      };
    } catch (error) {
      this.logger.error('Erro ao criar template de e-mail', error);
      throw error;
    }
  }

  /**
   * Retorna a lista de plataformas de e-mail marketing suportadas
   */
  getSupportedPlatforms() {
    this.checkInitialized();
    return this.supportedPlatforms;
  }

  /**
   * Ativa ou desativa uma plataforma de e-mail marketing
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
export const emailMarketingService = new EmailMarketingService();