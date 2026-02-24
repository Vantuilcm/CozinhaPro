/**
 * Serviço de Chatbot Inteligente para Cozinha Pro
 * Implementa processamento de linguagem natural e integração com funcionalidades do app
 */

import { firestoreService } from './firestoreService';
import { demandPredictionService } from './demandPredictionService';
import { analyticsService } from './analytics/analyticsService';
import { estoqueService } from './estoqueService';
import { financeiroService } from './financeiroService';
import { PrecificacaoService } from './PrecificacaoService';
import AsyncStorage from '@react-native-async-storage/async-storage';

class ChatbotService {
  constructor() {
    this.conversationHistory = [];
    this.userContext = {};
    this.isInitialized = false;
    this.intents = this.initializeIntents();
    this.responses = this.initializeResponses();
  }

  /**
   * Inicializa o serviço do chatbot
   */
  async initialize(userId) {
    try {
      this.userId = userId;
      await this.loadConversationHistory();
      await this.loadUserContext();
      this.isInitialized = true;
      
      return {
        success: true,
        message: 'Chatbot inicializado com sucesso'
      };
    } catch (error) {
      console.error('Erro ao inicializar chatbot:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Processa mensagem do usuário e retorna resposta
   */
  async processMessage(userMessage) {
    try {
      if (!this.isInitialized) {
        throw new Error('Chatbot não inicializado');
      }

      // Adicionar mensagem do usuário ao histórico
      const userMsg = {
        id: Date.now().toString(),
        type: 'user',
        content: userMessage,
        timestamp: new Date(),
        userId: this.userId
      };

      this.conversationHistory.push(userMsg);

      // Processar intenção da mensagem
      const intent = await this.detectIntent(userMessage);
      
      // Gerar resposta baseada na intenção
      const botResponse = await this.generateResponse(intent, userMessage);

      // Adicionar resposta do bot ao histórico
      const botMsg = {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        content: botResponse.content,
        timestamp: new Date(),
        intent: intent.name,
        confidence: intent.confidence,
        actions: botResponse.actions || []
      };

      this.conversationHistory.push(botMsg);

      // Salvar histórico
      await this.saveConversationHistory();

      return {
        success: true,
        response: botMsg,
        suggestions: botResponse.suggestions || []
      };

    } catch (error) {
      console.error('Erro ao processar mensagem:', error);
      return {
        success: false,
        error: error.message,
        response: {
          id: Date.now().toString(),
          type: 'bot',
          content: 'Desculpe, ocorreu um erro ao processar sua mensagem. Tente novamente.',
          timestamp: new Date()
        }
      };
    }
  }

  /**
   * Detecta a intenção da mensagem do usuário
   */
  async detectIntent(message) {
    const normalizedMessage = message.toLowerCase().trim();
    let bestMatch = { name: 'unknown', confidence: 0, entities: {} };

    // Verificar cada intenção
    for (const [intentName, intentData] of Object.entries(this.intents)) {
      let confidence = 0;
      const entities = {};

      // Verificar palavras-chave
      for (const keyword of intentData.keywords) {
        if (normalizedMessage.includes(keyword.toLowerCase())) {
          confidence += intentData.weight || 1;
        }
      }

      // Verificar padrões regex
      if (intentData.patterns) {
        for (const pattern of intentData.patterns) {
          const regex = new RegExp(pattern, 'i');
          const match = normalizedMessage.match(regex);
          if (match) {
            confidence += 2;
            if (match.groups) {
              Object.assign(entities, match.groups);
            }
          }
        }
      }

      // Normalizar confiança
      confidence = Math.min(confidence / intentData.keywords.length, 1);

      if (confidence > bestMatch.confidence) {
        bestMatch = {
          name: intentName,
          confidence,
          entities
        };
      }
    }

    return bestMatch;
  }

  /**
   * Gera resposta baseada na intenção detectada
   */
  async generateResponse(intent, originalMessage) {
    try {
      switch (intent.name) {
        case 'greeting':
          return this.handleGreeting();
        
        case 'help':
          return this.handleHelp();
        
        case 'inventory_check':
          return await this.handleInventoryCheck(intent.entities);
        
        case 'sales_analysis':
          return await this.handleSalesAnalysis(intent.entities);
        
        case 'demand_prediction':
          return await this.handleDemandPrediction(intent.entities);
        
        case 'financial_report':
          return await this.handleFinancialReport(intent.entities);
        
        case 'pricing_analysis':
          return await this.handlePricingAnalysis(intent.entities);
        
        case 'recipe_suggestion':
          return await this.handleRecipeSuggestion(intent.entities);
        
        case 'cost_calculation':
          return await this.handleCostCalculation(intent.entities);
        
        case 'performance_metrics':
          return await this.handlePerformanceMetrics();
        
        default:
          return this.handleUnknown(originalMessage);
      }
    } catch (error) {
      console.error('Erro ao gerar resposta:', error);
      return {
        content: 'Desculpe, ocorreu um erro ao processar sua solicitação. Tente reformular a pergunta.',
        suggestions: ['Como posso ajudar?', 'Mostrar menu principal']
      };
    }
  }

  /**
   * Manipuladores de intenções específicas
   */
  handleGreeting() {
    const greetings = [
      'Olá! Sou o assistente inteligente da Cozinha Pro. Como posso ajudar você hoje?',
      'Oi! Estou aqui para ajudar com análises, relatórios e gestão do seu negócio. O que precisa?',
      'Bem-vindo! Posso ajudar com estoque, vendas, previsões e muito mais. Em que posso ser útil?'
    ];
    
    return {
      content: greetings[Math.floor(Math.random() * greetings.length)],
      suggestions: [
        'Verificar estoque',
        'Análise de vendas',
        'Previsão de demanda',
        'Relatório financeiro'
      ]
    };
  }

  handleHelp() {
    return {
      content: `🤖 **Assistente Inteligente Cozinha Pro**\n\nPosso ajudar você com:\n\n📊 **Análises e Relatórios**\n• Análise de vendas e performance\n• Relatórios financeiros (DRE, fluxo de caixa)\n• Métricas de performance\n\n📦 **Gestão de Estoque**\n• Verificar níveis de estoque\n• Alertas de produtos em falta\n• Sugestões de reposição\n\n🔮 **Previsões Inteligentes**\n• Previsão de demanda\n• Tendências de vendas\n• Análise de sazonalidade\n\n💰 **Precificação**\n• Análise de preços\n• Sugestões de precificação\n• Comparação com concorrência\n\n👨‍🍳 **Receitas e Custos**\n• Cálculo de custos\n• Sugestões de receitas\n• Análise de rentabilidade\n\n**Exemplos de perguntas:**\n• "Como estão as vendas este mês?"\n• "Quais produtos estão em falta?"\n• "Qual a previsão de demanda para amanhã?"\n• "Calcule o custo da receita de brigadeiro"`,
      suggestions: [
        'Verificar estoque baixo',
        'Vendas do mês',
        'Previsão para amanhã',
        'Produtos mais vendidos'
      ]
    };
  }

  async handleInventoryCheck(entities) {
    try {
      const produtos = await estoqueService.getProdutosEstoque();
      const produtosBaixoEstoque = produtos.filter(p => p.quantidade <= p.estoqueMinimo);
      
      if (produtosBaixoEstoque.length === 0) {
        return {
          content: '✅ **Estoque OK!**\n\nTodos os produtos estão com níveis adequados de estoque.',
          suggestions: ['Relatório completo de estoque', 'Previsão de demanda', 'Sugestões de pedido']
        };
      }
      
      let response = `⚠️ **Alerta de Estoque Baixo**\n\n${produtosBaixoEstoque.length} produto(s) precisam de atenção:\n\n`;
      
      produtosBaixoEstoque.slice(0, 5).forEach(produto => {
        response += `• **${produto.produto.nome}**: ${produto.quantidade} ${produto.unidadeMedida} (mín: ${produto.estoqueMinimo})\n`;
      });
      
      if (produtosBaixoEstoque.length > 5) {
        response += `\n... e mais ${produtosBaixoEstoque.length - 5} produtos.`;
      }
      
      return {
        content: response,
        suggestions: [
          'Gerar pedido automático',
          'Ver relatório completo',
          'Configurar alertas'
        ],
        actions: [{
          type: 'navigate',
          screen: 'EstoqueScreen'
        }]
      };
    } catch (error) {
      return {
        content: 'Erro ao verificar estoque. Tente novamente.',
        suggestions: ['Tentar novamente', 'Ver estoque manualmente']
      };
    }
  }

  async handleSalesAnalysis(entities) {
    try {
      const hoje = new Date();
      const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
      
      const transacoes = await financeiroService.getTransacoesPorPeriodo(
        inicioMes, 
        hoje, 
        { tipo: 'receita' }
      );
      
      const totalVendas = transacoes.reduce((sum, t) => sum + t.valor, 0);
      const mediaVendasDia = totalVendas / hoje.getDate();
      
      // Análise de tendência
      const vendas7Dias = transacoes.filter(t => {
        const diff = hoje.getTime() - t.data.toDate().getTime();
        return diff <= 7 * 24 * 60 * 60 * 1000;
      });
      
      const totalUltimos7Dias = vendas7Dias.reduce((sum, t) => sum + t.valor, 0);
      const mediaUltimos7Dias = totalUltimos7Dias / 7;
      
      const tendencia = mediaUltimos7Dias > mediaVendasDia ? '📈 Crescendo' : '📉 Declinando';
      
      const response = `📊 **Análise de Vendas - ${hoje.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}**\n\n` +
        `💰 **Total do Mês**: R$ ${totalVendas.toFixed(2)}\n` +
        `📅 **Média Diária**: R$ ${mediaVendasDia.toFixed(2)}\n` +
        `📈 **Últimos 7 dias**: R$ ${totalUltimos7Dias.toFixed(2)}\n` +
        `🎯 **Tendência**: ${tendencia}\n\n` +
        `📋 **Total de Transações**: ${transacoes.length}`;
      
      return {
        content: response,
        suggestions: [
          'Análise detalhada',
          'Comparar com mês anterior',
          'Ver produtos mais vendidos',
          'Previsão para próximo mês'
        ],
        actions: [{
          type: 'navigate',
          screen: 'AnalyticsScreen'
        }]
      };
    } catch (error) {
      return {
        content: 'Erro ao analisar vendas. Verifique se há dados suficientes.',
        suggestions: ['Tentar novamente', 'Ver relatórios manuais']
      };
    }
  }

  async handleDemandPrediction(entities) {
    try {
      const predictions = await demandPredictionService.predictAllProducts(1);
      
      if (!predictions || predictions.length === 0) {
        return {
          content: '📊 **Previsão de Demanda**\n\nNão há dados suficientes para gerar previsões. Registre mais vendas para obter análises preditivas.',
          suggestions: ['Registrar vendas', 'Ver histórico', 'Configurar produtos']
        };
      }
      
      // Ordenar por demanda prevista
      const topPredictions = predictions
        .sort((a, b) => b.predictedDemand - a.predictedDemand)
        .slice(0, 5);
      
      let response = '🔮 **Previsão de Demanda - Próximo Dia**\n\n';
      
      topPredictions.forEach((pred, index) => {
        const emoji = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '📊';
        response += `${emoji} **${pred.productName}**: ${pred.predictedDemand} unidades\n`;
      });
      
      const totalPrevisto = topPredictions.reduce((sum, p) => sum + p.predictedDemand, 0);
      response += `\n🎯 **Total Previsto**: ${totalPrevisto} unidades`;
      
      return {
        content: response,
        suggestions: [
          'Previsão semanal',
          'Análise de sazonalidade',
          'Ajustar estoque',
          'Ver todos os produtos'
        ],
        actions: [{
          type: 'navigate',
          screen: 'AnalyticsScreen',
          params: { tab: 'forecast' }
        }]
      };
    } catch (error) {
      return {
        content: 'Erro ao gerar previsão de demanda. Verifique se há dados históricos suficientes.',
        suggestions: ['Ver dados históricos', 'Registrar mais vendas']
      };
    }
  }

  async handleFinancialReport(entities) {
    try {
      const hoje = new Date();
      const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
      
      const dre = await financeiroService.gerarRelatorioDRE(inicioMes, hoje);
      
      const response = `💼 **Relatório Financeiro - ${hoje.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}**\n\n` +
        `💰 **Receita Bruta**: R$ ${dre.receitaBruta.toFixed(2)}\n` +
        `💸 **Custos Operacionais**: R$ ${dre.custosOperacionais.toFixed(2)}\n` +
        `📊 **Lucro Operacional**: R$ ${dre.lucroOperacional.toFixed(2)}\n` +
        `📈 **Margem Bruta**: ${dre.margemBruta.toFixed(1)}%\n\n` +
        `${dre.lucroOperacional > 0 ? '✅ Resultado Positivo' : '⚠️ Atenção ao Resultado'}`;
      
      return {
        content: response,
        suggestions: [
          'DRE completo',
          'Fluxo de caixa',
          'Análise de custos',
          'Projeção próximo mês'
        ],
        actions: [{
          type: 'navigate',
          screen: 'FinanceiroScreen'
        }]
      };
    } catch (error) {
      return {
        content: 'Erro ao gerar relatório financeiro. Verifique se há transações registradas.',
        suggestions: ['Registrar transações', 'Ver relatórios básicos']
      };
    }
  }

  async handlePricingAnalysis(entities) {
    try {
      // Buscar produtos para análise
      const produtos = await estoqueService.getProdutosEstoque();
      
      if (produtos.length === 0) {
        return {
          content: '📊 **Análise de Preços**\n\nNenhum produto encontrado para análise. Cadastre produtos primeiro.',
          suggestions: ['Cadastrar produtos', 'Ver guia de precificação']
        };
      }
      
      // Analisar primeiro produto como exemplo
      const produto = produtos[0];
      const relatorio = await PrecificacaoService.gerarRelatorioCompleto(
        produto.produto.id,
        produto.produto.custo || 0
      );
      
      const response = `💰 **Análise de Precificação**\n\n` +
        `📦 **Produto**: ${produto.produto.nome}\n` +
        `💵 **Preço Atual**: R$ ${produto.produto.preco?.toFixed(2) || 'N/A'}\n` +
        `🎯 **Preço Ótimo**: R$ ${relatorio.precoOtimo?.toFixed(2) || 'N/A'}\n` +
        `📊 **Margem**: ${relatorio.margemAtual?.toFixed(1) || 'N/A'}%\n\n` +
        `💡 **Sugestão**: ${relatorio.sugestoes?.[0]?.nome || 'Analisar custos'}`;
      
      return {
        content: response,
        suggestions: [
          'Analisar todos os produtos',
          'Histórico de preços',
          'Comparar concorrência',
          'Estratégias de preço'
        ],
        actions: [{
          type: 'navigate',
          screen: 'PrecificacaoScreen'
        }]
      };
    } catch (error) {
      return {
        content: 'Erro ao analisar preços. Verifique se os produtos têm custos definidos.',
        suggestions: ['Definir custos', 'Ver guia de precificação']
      };
    }
  }

  async handleRecipeSuggestion(entities) {
    const suggestions = [
      {
        nome: 'Brigadeiro Gourmet',
        categoria: 'Doces',
        tempo: '30 min',
        dificuldade: 'Fácil'
      },
      {
        nome: 'Torta de Limão',
        categoria: 'Tortas',
        tempo: '2h',
        dificuldade: 'Médio'
      },
      {
        nome: 'Pão de Açúcar',
        categoria: 'Pães',
        tempo: '3h',
        dificuldade: 'Difícil'
      }
    ];
    
    let response = '👨‍🍳 **Sugestões de Receitas**\n\nBaseado na demanda e sazonalidade:\n\n';
    
    suggestions.forEach((receita, index) => {
      response += `${index + 1}. **${receita.nome}**\n` +
        `   📂 ${receita.categoria} | ⏱️ ${receita.tempo} | 📊 ${receita.dificuldade}\n\n`;
    });
    
    return {
      content: response,
      suggestions: [
        'Ver todas as receitas',
        'Receitas mais rentáveis',
        'Criar nova receita',
        'Calcular custos'
      ],
      actions: [{
        type: 'navigate',
        screen: 'ReceitasScreen'
      }]
    };
  }

  async handleCostCalculation(entities) {
    return {
      content: '🧮 **Calculadora de Custos**\n\nPara calcular custos precisos:\n\n' +
        '1. **Ingredientes**: Liste todos os ingredientes\n' +
        '2. **Quantidades**: Defina as quantidades exatas\n' +
        '3. **Preços**: Mantenha preços atualizados\n' +
        '4. **Mão de obra**: Considere tempo de preparo\n' +
        '5. **Overhead**: Inclua custos fixos\n\n' +
        '💡 **Dica**: Use a margem de 60-80% para produtos artesanais.',
      suggestions: [
        'Calcular receita específica',
        'Atualizar preços ingredientes',
        'Ver margem recomendada',
        'Análise de rentabilidade'
      ],
      actions: [{
        type: 'navigate',
        screen: 'CostCalculationScreen'
      }]
    };
  }

  async handlePerformanceMetrics() {
    try {
      const hoje = new Date();
      const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
      
      // Métricas básicas
      const vendas = await financeiroService.getTransacoesPorPeriodo(
        inicioMes, 
        hoje, 
        { tipo: 'receita' }
      );
      
      const produtos = await estoqueService.getProdutosEstoque();
      const produtosAtivos = produtos.filter(p => p.quantidade > 0).length;
      const alertasEstoque = produtos.filter(p => p.quantidade <= p.estoqueMinimo).length;
      
      const response = `📊 **Métricas de Performance**\n\n` +
        `🎯 **Vendas do Mês**: ${vendas.length} transações\n` +
        `📦 **Produtos Ativos**: ${produtosAtivos}\n` +
        `⚠️ **Alertas de Estoque**: ${alertasEstoque}\n` +
        `📈 **Taxa de Conversão**: ${((vendas.length / (vendas.length + alertasEstoque)) * 100).toFixed(1)}%\n\n` +
        `${alertasEstoque === 0 ? '✅ Performance Excelente!' : '⚠️ Atenção aos Estoques'}`;
      
      return {
        content: response,
        suggestions: [
          'Dashboard completo',
          'Relatório detalhado',
          'Comparar períodos',
          'Metas e objetivos'
        ],
        actions: [{
          type: 'navigate',
          screen: 'DashboardScreen'
        }]
      };
    } catch (error) {
      return {
        content: 'Erro ao calcular métricas. Verifique se há dados suficientes.',
        suggestions: ['Ver dashboard', 'Registrar mais dados']
      };
    }
  }

  handleUnknown(originalMessage) {
    const suggestions = [
      'Como posso ajudar?',
      'Verificar estoque',
      'Análise de vendas',
      'Relatórios financeiros'
    ];
    
    return {
      content: `🤔 Não entendi completamente sua pergunta: "${originalMessage}"\n\n` +
        'Posso ajudar com:\n' +
        '• Análises e relatórios\n' +
        '• Gestão de estoque\n' +
        '• Previsões de demanda\n' +
        '• Cálculos de custos\n' +
        '• Precificação\n\n' +
        'Tente reformular sua pergunta ou escolha uma das opções abaixo.',
      suggestions
    };
  }

  /**
   * Configurações e dados do chatbot
   */
  initializeIntents() {
    return {
      greeting: {
        keywords: ['oi', 'olá', 'hello', 'bom dia', 'boa tarde', 'boa noite', 'hey'],
        weight: 1
      },
      help: {
        keywords: ['ajuda', 'help', 'como', 'o que', 'funcionalidades', 'comandos'],
        weight: 1
      },
      inventory_check: {
        keywords: ['estoque', 'produtos', 'falta', 'baixo', 'reposição', 'inventário'],
        patterns: [
          'verificar estoque',
          'produtos em falta',
          'estoque baixo',
          'preciso repor'
        ],
        weight: 2
      },
      sales_analysis: {
        keywords: ['vendas', 'faturamento', 'receita', 'análise', 'performance'],
        patterns: [
          'como estão as vendas',
          'vendas do mês',
          'faturamento',
          'análise de vendas'
        ],
        weight: 2
      },
      demand_prediction: {
        keywords: ['previsão', 'demanda', 'futuro', 'prever', 'tendência'],
        patterns: [
          'previsão de demanda',
          'o que vai vender',
          'tendência de vendas',
          'previsão para amanhã'
        ],
        weight: 2
      },
      financial_report: {
        keywords: ['financeiro', 'dre', 'fluxo', 'caixa', 'lucro', 'margem'],
        patterns: [
          'relatório financeiro',
          'como está o financeiro',
          'fluxo de caixa',
          'dre do mês'
        ],
        weight: 2
      },
      pricing_analysis: {
        keywords: ['preço', 'precificação', 'margem', 'custo', 'valor'],
        patterns: [
          'análise de preços',
          'como precificar',
          'preço ideal',
          'margem de lucro'
        ],
        weight: 2
      },
      recipe_suggestion: {
        keywords: ['receita', 'sugestão', 'o que fazer', 'produzir'],
        patterns: [
          'que receita fazer',
          'sugestão de receita',
          'o que produzir',
          'receitas rentáveis'
        ],
        weight: 2
      },
      cost_calculation: {
        keywords: ['custo', 'calcular', 'quanto custa', 'preço de custo'],
        patterns: [
          'calcular custo',
          'quanto custa fazer',
          'custo da receita',
          'preço de custo'
        ],
        weight: 2
      },
      performance_metrics: {
        keywords: ['métricas', 'performance', 'indicadores', 'kpi', 'dashboard'],
        patterns: [
          'como está a performance',
          'métricas do negócio',
          'indicadores',
          'dashboard'
        ],
        weight: 2
      }
    };
  }

  initializeResponses() {
    return {
      // Respostas padrão podem ser expandidas aqui
    };
  }

  /**
   * Gerenciamento de histórico e contexto
   */
  async loadConversationHistory() {
    try {
      const history = await AsyncStorage.getItem(`chatbot_history_${this.userId}`);
      this.conversationHistory = history ? JSON.parse(history) : [];
    } catch (error) {
      console.error('Erro ao carregar histórico:', error);
      this.conversationHistory = [];
    }
  }

  async saveConversationHistory() {
    try {
      // Manter apenas últimas 50 mensagens
      const recentHistory = this.conversationHistory.slice(-50);
      await AsyncStorage.setItem(
        `chatbot_history_${this.userId}`,
        JSON.stringify(recentHistory)
      );
    } catch (error) {
      console.error('Erro ao salvar histórico:', error);
    }
  }

  async loadUserContext() {
    try {
      const context = await AsyncStorage.getItem(`chatbot_context_${this.userId}`);
      this.userContext = context ? JSON.parse(context) : {};
    } catch (error) {
      console.error('Erro ao carregar contexto:', error);
      this.userContext = {};
    }
  }

  async saveUserContext() {
    try {
      await AsyncStorage.setItem(
        `chatbot_context_${this.userId}`,
        JSON.stringify(this.userContext)
      );
    } catch (error) {
      console.error('Erro ao salvar contexto:', error);
    }
  }

  /**
   * Métodos utilitários
   */
  getConversationHistory() {
    return this.conversationHistory;
  }

  clearHistory() {
    this.conversationHistory = [];
    this.saveConversationHistory();
  }

  async getQuickSuggestions() {
    return [
      'Como estão as vendas hoje?',
      'Verificar estoque baixo',
      'Previsão de demanda para amanhã',
      'Relatório financeiro do mês',
      'Que receita é mais rentável?',
      'Calcular custo de uma receita'
    ];
  }
}

// Instância singleton
const chatbotService = new ChatbotService();

export { chatbotService };
export default chatbotService;