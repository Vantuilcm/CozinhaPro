/**
 * Testes para o Serviço do Chatbot
 * Testes unitários para validar funcionalidades do assistente IA
 */

import { chatbotService } from '../chatbotService';
import { firestoreService } from '../firestoreService';
import { demandPredictionService } from '../demandPredictionService';
import { analyticsService } from '../analyticsService';
import { estoqueService } from '../estoqueService';
import { financeiroService } from '../financeiroService';
import { PrecificacaoService } from '../PrecificacaoService';

// Mocks
jest.mock('../firestoreService');
jest.mock('../demandPredictionService');
jest.mock('../analyticsService');
jest.mock('../estoqueService');
jest.mock('../financeiroService');
jest.mock('../PrecificacaoService');

describe('ChatbotService', () => {
  const mockUserId = 'test-user-123';
  
  beforeEach(() => {
    jest.clearAllMocks();
    chatbotService.conversationHistory = [];
    chatbotService.isInitialized = false;
  });

  describe('initialize', () => {
    it('deve inicializar o chatbot com sucesso', async () => {
      const result = await chatbotService.initialize(mockUserId);
      
      expect(result.success).toBe(true);
      expect(chatbotService.isInitialized).toBe(true);
      expect(chatbotService.userId).toBe(mockUserId);
    });

    it('deve falhar se userId não for fornecido', async () => {
      const result = await chatbotService.initialize();
      
      expect(result.success).toBe(false);
      expect(result.error).toContain('ID do usuário é obrigatório');
    });
  });

  describe('detectIntent', () => {
    beforeEach(async () => {
      await chatbotService.initialize(mockUserId);
    });

    it('deve detectar intent de saudação', () => {
      const intent = chatbotService.detectIntent('olá');
      expect(intent).toBe('greeting');
    });

    it('deve detectar intent de verificação de estoque', () => {
      const intent = chatbotService.detectIntent('verificar estoque');
      expect(intent).toBe('inventory_check');
    });

    it('deve detectar intent de análise de vendas', () => {
      const intent = chatbotService.detectIntent('análise de vendas');
      expect(intent).toBe('sales_analysis');
    });

    it('deve detectar intent de previsão de demanda', () => {
      const intent = chatbotService.detectIntent('previsão de demanda');
      expect(intent).toBe('demand_prediction');
    });

    it('deve detectar intent de relatório financeiro', () => {
      const intent = chatbotService.detectIntent('relatório financeiro');
      expect(intent).toBe('financial_report');
    });

    it('deve detectar intent de análise de preços', () => {
      const intent = chatbotService.detectIntent('análise de preços');
      expect(intent).toBe('pricing_analysis');
    });

    it('deve detectar intent de sugestão de receitas', () => {
      const intent = chatbotService.detectIntent('sugerir receita');
      expect(intent).toBe('recipe_suggestion');
    });

    it('deve detectar intent de cálculo de custos', () => {
      const intent = chatbotService.detectIntent('calcular custo');
      expect(intent).toBe('cost_calculation');
    });

    it('deve detectar intent de métricas de performance', () => {
      const intent = chatbotService.detectIntent('métricas de performance');
      expect(intent).toBe('performance_metrics');
    });

    it('deve detectar intent de ajuda', () => {
      const intent = chatbotService.detectIntent('ajuda');
      expect(intent).toBe('help');
    });

    it('deve retornar unknown para mensagens não reconhecidas', () => {
      const intent = chatbotService.detectIntent('mensagem aleatória xyz');
      expect(intent).toBe('unknown');
    });
  });

  describe('processMessage', () => {
    beforeEach(async () => {
      await chatbotService.initialize(mockUserId);
    });

    it('deve processar mensagem de saudação', async () => {
      const result = await chatbotService.processMessage('olá');
      
      expect(result.success).toBe(true);
      expect(result.response.type).toBe('bot');
      expect(result.response.content).toContain('Olá');
      expect(result.suggestions).toBeDefined();
      expect(result.suggestions.length).toBeGreaterThan(0);
    });

    it('deve processar verificação de estoque', async () => {
      const mockEstoqueBaixo = [
        { nome: 'Produto A', quantidade: 5, minimo: 10 },
        { nome: 'Produto B', quantidade: 2, minimo: 15 }
      ];
      
      estoqueService.verificarEstoqueBaixo.mockResolvedValue(mockEstoqueBaixo);
      
      const result = await chatbotService.processMessage('verificar estoque');
      
      expect(result.success).toBe(true);
      expect(result.response.content).toContain('estoque baixo');
      expect(estoqueService.verificarEstoqueBaixo).toHaveBeenCalled();
    });

    it('deve processar análise de vendas', async () => {
      const mockVendas = {
        totalVendas: 15000,
        quantidadeVendas: 150,
        ticketMedio: 100,
        crescimento: 15
      };
      
      analyticsService.analisarVendasPeriodo.mockResolvedValue(mockVendas);
      
      const result = await chatbotService.processMessage('análise de vendas');
      
      expect(result.success).toBe(true);
      expect(result.response.content).toContain('R$ 15.000');
      expect(analyticsService.analisarVendasPeriodo).toHaveBeenCalled();
    });

    it('deve processar previsão de demanda', async () => {
      const mockPrevisao = {
        'produto-1': { demandaPrevista: 100, confianca: 0.85 },
        'produto-2': { demandaPrevista: 75, confianca: 0.78 }
      };
      
      demandPredictionService.preverDemandaTodosProdutos.mockResolvedValue(mockPrevisao);
      
      const result = await chatbotService.processMessage('previsão de demanda');
      
      expect(result.success).toBe(true);
      expect(result.response.content).toContain('previsão de demanda');
      expect(demandPredictionService.preverDemandaTodosProdutos).toHaveBeenCalled();
    });

    it('deve processar relatório financeiro', async () => {
      const mockRelatorio = {
        receita: 50000,
        despesas: 35000,
        lucro: 15000,
        margemLucro: 30
      };
      
      financeiroService.gerarRelatorioDRE.mockResolvedValue(mockRelatorio);
      
      const result = await chatbotService.processMessage('relatório financeiro');
      
      expect(result.success).toBe(true);
      expect(result.response.content).toContain('R$ 50.000');
      expect(financeiroService.gerarRelatorioDRE).toHaveBeenCalled();
    });

    it('deve processar análise de preços', async () => {
      const mockAnalise = {
        precoMedio: 25.50,
        precoOtimo: 28.00,
        margemSugerida: 35,
        competitividade: 'boa'
      };
      
      PrecificacaoService.analisarTendenciasPreco.mockResolvedValue(mockAnalise);
      
      const result = await chatbotService.processMessage('análise de preços');
      
      expect(result.success).toBe(true);
      expect(result.response.content).toContain('preço');
      expect(PrecificacaoService.analisarTendenciasPreco).toHaveBeenCalled();
    });

    it('deve processar mensagem de ajuda', async () => {
      const result = await chatbotService.processMessage('ajuda');
      
      expect(result.success).toBe(true);
      expect(result.response.content).toContain('posso ajudar');
      expect(result.suggestions).toBeDefined();
      expect(result.suggestions.length).toBeGreaterThan(0);
    });

    it('deve processar mensagem desconhecida', async () => {
      const result = await chatbotService.processMessage('mensagem completamente aleatória');
      
      expect(result.success).toBe(true);
      expect(result.response.content).toContain('Desculpe');
      expect(result.suggestions).toBeDefined();
    });

    it('deve falhar se não estiver inicializado', async () => {
      chatbotService.isInitialized = false;
      
      const result = await chatbotService.processMessage('teste');
      
      expect(result.success).toBe(false);
      expect(result.error).toContain('não foi inicializado');
    });
  });

  describe('getQuickSuggestions', () => {
    it('deve retornar sugestões rápidas', async () => {
      const suggestions = await chatbotService.getQuickSuggestions();
      
      expect(Array.isArray(suggestions)).toBe(true);
      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions).toContain('Verificar estoque baixo');
      expect(suggestions).toContain('Análise de vendas hoje');
    });
  });

  describe('getContextualSuggestions', () => {
    it('deve retornar sugestões contextuais para estoque', async () => {
      const context = { lastIntent: 'inventory_check' };
      const suggestions = await chatbotService.getContextualSuggestions(context);
      
      expect(Array.isArray(suggestions)).toBe(true);
      expect(suggestions.some(s => s.includes('estoque'))).toBe(true);
    });

    it('deve retornar sugestões contextuais para vendas', async () => {
      const context = { lastIntent: 'sales_analysis' };
      const suggestions = await chatbotService.getContextualSuggestions(context);
      
      expect(Array.isArray(suggestions)).toBe(true);
      expect(suggestions.some(s => s.includes('vendas'))).toBe(true);
    });
  });

  describe('conversationHistory', () => {
    beforeEach(async () => {
      await chatbotService.initialize(mockUserId);
    });

    it('deve adicionar mensagem ao histórico', async () => {
      await chatbotService.processMessage('teste');
      
      const history = chatbotService.getConversationHistory();
      expect(history.length).toBeGreaterThan(0);
    });

    it('deve limpar histórico', () => {
      chatbotService.conversationHistory = [{ id: '1', content: 'teste' }];
      
      chatbotService.clearHistory();
      
      const history = chatbotService.getConversationHistory();
      expect(history.length).toBe(0);
    });

    it('deve limitar histórico a 100 mensagens', async () => {
      // Simular 105 mensagens
      for (let i = 0; i < 105; i++) {
        chatbotService.conversationHistory.push({
          id: i.toString(),
          content: `mensagem ${i}`,
          timestamp: new Date()
        });
      }
      
      await chatbotService.processMessage('nova mensagem');
      
      const history = chatbotService.getConversationHistory();
      expect(history.length).toBeLessThanOrEqual(100);
    });
  });

  describe('error handling', () => {
    beforeEach(async () => {
      await chatbotService.initialize(mockUserId);
    });

    it('deve tratar erro no serviço de estoque', async () => {
      estoqueService.verificarEstoqueBaixo.mockRejectedValue(new Error('Erro de conexão'));
      
      const result = await chatbotService.processMessage('verificar estoque');
      
      expect(result.success).toBe(true);
      expect(result.response.content).toContain('erro');
    });

    it('deve tratar erro no serviço de analytics', async () => {
      analyticsService.analisarVendasPeriodo.mockRejectedValue(new Error('Erro de dados'));
      
      const result = await chatbotService.processMessage('análise de vendas');
      
      expect(result.success).toBe(true);
      expect(result.response.content).toContain('erro');
    });

    it('deve tratar erro no serviço de previsão', async () => {
      demandPredictionService.preverDemandaTodosProdutos.mockRejectedValue(new Error('Erro ML'));
      
      const result = await chatbotService.processMessage('previsão de demanda');
      
      expect(result.success).toBe(true);
      expect(result.response.content).toContain('erro');
    });
  });

  describe('performance', () => {
    beforeEach(async () => {
      await chatbotService.initialize(mockUserId);
    });

    it('deve processar mensagem em tempo razoável', async () => {
      const startTime = Date.now();
      
      await chatbotService.processMessage('olá');
      
      const endTime = Date.now();
      const processingTime = endTime - startTime;
      
      expect(processingTime).toBeLessThan(5000); // 5 segundos
    });

    it('deve detectar intent rapidamente', () => {
      const startTime = Date.now();
      
      chatbotService.detectIntent('verificar estoque');
      
      const endTime = Date.now();
      const processingTime = endTime - startTime;
      
      expect(processingTime).toBeLessThan(100); // 100ms
    });
  });

  describe('integration', () => {
    beforeEach(async () => {
      await chatbotService.initialize(mockUserId);
    });

    it('deve integrar com múltiplos serviços em uma conversa', async () => {
      // Verificar estoque
      estoqueService.verificarEstoqueBaixo.mockResolvedValue([]);
      await chatbotService.processMessage('verificar estoque');
      
      // Análise de vendas
      analyticsService.analisarVendasPeriodo.mockResolvedValue({
        totalVendas: 10000,
        quantidadeVendas: 100,
        ticketMedio: 100,
        crescimento: 10
      });
      await chatbotService.processMessage('análise de vendas');
      
      const history = chatbotService.getConversationHistory();
      expect(history.length).toBeGreaterThan(2);
      expect(estoqueService.verificarEstoqueBaixo).toHaveBeenCalled();
      expect(analyticsService.analisarVendasPeriodo).toHaveBeenCalled();
    });
  });
});