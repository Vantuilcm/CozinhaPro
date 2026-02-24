/**
 * Hook personalizado para gerenciar o Chatbot
 * Fornece funcionalidades e estado do assistente IA
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { Alert } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { chatbotService } from '../services/chatbotService';

const useChatbot = () => {
  const { user } = useAuth();
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [conversationContext, setConversationContext] = useState({});
  const [error, setError] = useState(null);
  const initializationRef = useRef(false);

  // Inicializar o chatbot
  const initialize = useCallback(async () => {
    if (initializationRef.current || !user?.uid) return;
    
    initializationRef.current = true;
    setIsLoading(true);
    setError(null);

    try {
      const result = await chatbotService.initialize(user.uid);
      
      if (result.success) {
        setIsInitialized(true);
        
        // Carregar histórico de conversas
        const history = await chatbotService.getConversationHistory();
        if (history.length > 0) {
          setMessages(history);
        } else {
          // Mensagem de boas-vindas
          const welcomeMessage = {
            id: 'welcome-' + Date.now(),
            type: 'bot',
            content: '👋 Olá! Sou seu assistente inteligente da Cozinha Pro. Como posso ajudar você hoje?',
            timestamp: new Date(),
            suggestions: [
              'Verificar estoque baixo',
              'Análise de vendas hoje',
              'Previsão de demanda',
              'Relatório financeiro',
              'Ajuda'
            ]
          };
          setMessages([welcomeMessage]);
          setSuggestions(welcomeMessage.suggestions);
        }
        
        // Carregar sugestões rápidas
        const quickSuggestions = await chatbotService.getQuickSuggestions();
        if (quickSuggestions.length > 0) {
          setSuggestions(quickSuggestions);
        }
      } else {
        throw new Error(result.error || 'Falha na inicialização');
      }
    } catch (error) {
      console.error('Erro ao inicializar chatbot:', error);
      setError('Não foi possível inicializar o assistente. Tente novamente.');
      setIsInitialized(false);
    } finally {
      setIsLoading(false);
    }
  }, [user?.uid]);

  // Enviar mensagem
  const sendMessage = useCallback(async (messageText) => {
    if (!messageText.trim() || !isInitialized || isLoading) {
      return { success: false, error: 'Condições inválidas para envio' };
    }

    const userMessage = {
      id: 'user-' + Date.now(),
      type: 'user',
      content: messageText.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    setIsTyping(true);
    setSuggestions([]);
    setError(null);

    try {
      const response = await chatbotService.processMessage(
        messageText.trim(),
        conversationContext
      );
      
      if (response.success) {
        const botMessage = {
          ...response.response,
          id: 'bot-' + Date.now(),
          timestamp: new Date()
        };
        
        setMessages(prev => [...prev, botMessage]);
        setSuggestions(response.suggestions || []);
        
        // Atualizar contexto da conversa
        if (response.context) {
          setConversationContext(prev => ({ ...prev, ...response.context }));
        }
        
        return {
          success: true,
          message: botMessage,
          actions: response.response.actions,
          suggestions: response.suggestions
        };
      } else {
        throw new Error(response.error || 'Erro ao processar mensagem');
      }
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      
      const errorMessage = {
        id: 'error-' + Date.now(),
        type: 'bot',
        content: 'Desculpe, ocorreu um erro ao processar sua mensagem. Tente novamente.',
        timestamp: new Date(),
        isError: true
      };
      
      setMessages(prev => [...prev, errorMessage]);
      setError('Erro ao processar mensagem');
      
      return { success: false, error: error.message };
    } finally {
      setIsLoading(false);
      setIsTyping(false);
    }
  }, [isInitialized, isLoading, conversationContext]);

  // Limpar conversa
  const clearConversation = useCallback(async () => {
    try {
      await chatbotService.clearHistory();
      setMessages([]);
      setSuggestions([]);
      setConversationContext({});
      setError(null);
      
      // Recarregar sugestões
      const quickSuggestions = await chatbotService.getQuickSuggestions();
      setSuggestions(quickSuggestions);
      
      return { success: true };
    } catch (error) {
      console.error('Erro ao limpar conversa:', error);
      setError('Erro ao limpar conversa');
      return { success: false, error: error.message };
    }
  }, []);

  // Obter sugestões contextuais
  const getContextualSuggestions = useCallback(async (context = {}) => {
    try {
      const suggestions = await chatbotService.getContextualSuggestions({
        ...conversationContext,
        ...context
      });
      setSuggestions(suggestions);
      return suggestions;
    } catch (error) {
      console.error('Erro ao obter sugestões:', error);
      return [];
    }
  }, [conversationContext]);

  // Avaliar resposta do bot
  const rateResponse = useCallback(async (messageId, rating, feedback = '') => {
    try {
      await chatbotService.rateResponse(messageId, rating, feedback);
      return { success: true };
    } catch (error) {
      console.error('Erro ao avaliar resposta:', error);
      return { success: false, error: error.message };
    }
  }, []);

  // Obter estatísticas do chatbot
  const getStats = useCallback(async () => {
    try {
      const stats = await chatbotService.getUsageStats();
      return { success: true, stats };
    } catch (error) {
      console.error('Erro ao obter estatísticas:', error);
      return { success: false, error: error.message };
    }
  }, []);

  // Reinicializar chatbot
  const reinitialize = useCallback(async () => {
    initializationRef.current = false;
    setIsInitialized(false);
    setMessages([]);
    setSuggestions([]);
    setConversationContext({});
    setError(null);
    await initialize();
  }, [initialize]);

  // Efeito para inicialização automática
  useEffect(() => {
    if (user?.uid && !isInitialized && !initializationRef.current) {
      initialize();
    }
  }, [user?.uid, isInitialized, initialize]);

  // Cleanup ao desmontar
  useEffect(() => {
    return () => {
      initializationRef.current = false;
    };
  }, []);

  return {
    // Estado
    isInitialized,
    isLoading,
    isTyping,
    messages,
    suggestions,
    conversationContext,
    error,
    
    // Ações
    initialize,
    sendMessage,
    clearConversation,
    getContextualSuggestions,
    rateResponse,
    getStats,
    reinitialize,
    
    // Utilitários
    hasMessages: messages.length > 0,
    lastMessage: messages[messages.length - 1] || null,
    messageCount: messages.length
  };
};

export default useChatbot;