import { useState, useEffect, useCallback } from 'react';
import * as firestoreService from '../services/firestoreService';
import useFeedback from './useFeedback';

/**
 * Hook personalizado para gerenciar feedbacks de clientes
 * @returns {Object} - Dados e funções para gerenciar feedbacks
 */
const useCustomerFeedback = () => {
  const { showError, showSuccess } = useFeedback();
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [feedbacks, setFeedbacks] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Buscar dados de feedbacks
  const fetchFeedbacks = useCallback(async () => {
    try {
      setLoading(true);
      
      // Buscar todos os feedbacks
      const result = await firestoreService.getCollection('customer_feedbacks', {
        sort: { field: 'createdAt', direction: 'desc' }
      });
      
      setFeedbacks(result.documents || []);
    } catch (error) {
      console.error('Erro ao buscar feedbacks:', error);
      showError('Erro ao carregar feedbacks de clientes');
      
      // Em caso de falha, carregar dados simulados para não quebrar a interface
      setFeedbacks([
        { 
          id: '1', 
          customerId: '1',
          customerName: 'Maria Silva', 
          rating: 5, 
          comment: 'Adorei o bolo de chocolate! Ficou perfeito para o aniversário da minha filha.',
          reply: 'Obrigado pelo feedback, Maria! Ficamos felizes que tenha gostado.',
          createdAt: '2023-07-25T14:30:00Z',
          repliedAt: '2023-07-25T16:45:00Z',
          type: 'product',
          productName: 'Bolo de Chocolate',
          status: 'replied'
        },
        { 
          id: '2', 
          customerId: '2',
          customerName: 'João Pereira', 
          rating: 4, 
          comment: 'Os pães estavam muito bons, mas chegaram um pouco frios.',
          reply: null,
          createdAt: '2023-07-24T10:15:00Z',
          repliedAt: null,
          type: 'product',
          productName: 'Pão Francês',
          status: 'pending'
        },
        { 
          id: '3', 
          customerId: '3',
          customerName: 'Ana Souza', 
          rating: 3, 
          comment: 'A entrega demorou mais que o previsto.',
          reply: 'Pedimos desculpas pelo atraso, Ana. Estamos melhorando nosso sistema de entregas.',
          createdAt: '2023-07-23T16:20:00Z',
          repliedAt: '2023-07-23T18:10:00Z',
          type: 'service',
          status: 'replied'
        },
        { 
          id: '4', 
          customerId: '4',
          customerName: 'Restaurante Sabor', 
          rating: 5, 
          comment: 'Estamos muito satisfeitos com os produtos para nosso café da manhã!',
          reply: 'Obrigado pela confiança! É um prazer atender vocês.',
          createdAt: '2023-07-22T09:30:00Z',
          repliedAt: '2023-07-22T11:45:00Z',
          type: 'general',
          status: 'replied'
        },
        { 
          id: '5', 
          customerId: '5',
          customerName: 'Café Central', 
          rating: 2, 
          comment: 'Alguns cookies chegaram quebrados na última entrega.',
          reply: null,
          createdAt: '2023-07-21T11:05:00Z',
          repliedAt: null,
          type: 'product',
          productName: 'Cookies',
          status: 'pending'
        }
      ]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showError]);
  
  // Adicionar um novo feedback
  const addFeedback = useCallback(async (feedbackData) => {
    try {
      if (!feedbackData.customerId || !feedbackData.customerName || !feedbackData.rating) {
        showError('Dados de feedback incompletos');
        return null;
      }
      
      // Preparar dados do feedback
      const newFeedback = {
        ...feedbackData,
        createdAt: new Date().toISOString(),
        status: 'pending',
        reply: null,
        repliedAt: null
      };
      
      // Criar feedback no Firestore
      const result = await firestoreService.createDocument('customer_feedbacks', newFeedback);
      
      // Atualizar estado local
      setFeedbacks(prev => [result, ...prev]);
      
      showSuccess('Feedback enviado com sucesso');
      return result;
    } catch (error) {
      console.error('Erro ao adicionar feedback:', error);
      showError('Erro ao enviar feedback');
      return null;
    }
  }, [showError, showSuccess]);
  
  // Responder a um feedback
  const replyToFeedback = useCallback(async (feedbackId, replyText) => {
    try {
      if (!replyText) {
        showError('O texto da resposta não pode estar vazio');
        return false;
      }
      
      // Dados da resposta
      const replyData = {
        reply: replyText,
        repliedAt: new Date().toISOString(),
        status: 'replied'
      };
      
      // Atualizar no Firestore
      await firestoreService.updateDocument('customer_feedbacks', feedbackId, replyData);
      
      // Atualizar estado local
      setFeedbacks(prev => 
        prev.map(feedback => 
          feedback.id === feedbackId ? { ...feedback, ...replyData } : feedback
        )
      );
      
      showSuccess('Resposta enviada com sucesso');
      return true;
    } catch (error) {
      console.error('Erro ao responder feedback:', error);
      showError('Erro ao enviar resposta');
      return false;
    }
  }, [showError, showSuccess]);
  
  // Excluir um feedback
  const deleteFeedback = useCallback(async (feedbackId) => {
    try {
      // Remover do Firestore
      await firestoreService.deleteDocument('customer_feedbacks', feedbackId);
      
      // Atualizar estado local
      setFeedbacks(prev => prev.filter(feedback => feedback.id !== feedbackId));
      
      showSuccess('Feedback removido com sucesso');
      return true;
    } catch (error) {
      console.error('Erro ao excluir feedback:', error);
      showError('Erro ao remover feedback');
      return false;
    }
  }, [showError, showSuccess]);
  
  // Obter feedbacks de um cliente específico
  const getCustomerFeedbacks = useCallback((customerId) => {
    return feedbacks.filter(feedback => feedback.customerId === customerId);
  }, [feedbacks]);
  
  // Filtrar feedbacks pela query de busca
  const getFilteredFeedbacks = useCallback(() => {
    if (!searchQuery) return feedbacks;
    
    return feedbacks.filter(feedback => 
      feedback.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      feedback.comment?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      feedback.reply?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      feedback.productName?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [feedbacks, searchQuery]);
  
  // Calcular estatísticas de feedbacks
  const getFeedbackStatistics = useCallback((feedbackList = null) => {
    // Usar a lista fornecida ou todos os feedbacks
    const feedbacksToProcess = feedbackList || feedbacks;
    
    const totalCount = feedbacksToProcess.length;
    const pendingCount = feedbacksToProcess.filter(f => f.status === 'pending').length;
    const repliedCount = feedbacksToProcess.filter(f => f.status === 'replied').length;
    
    // Calcular média de avaliações
    const totalRating = feedbacksToProcess.reduce((sum, feedback) => sum + feedback.rating, 0);
    const averageRating = totalCount > 0 ? totalRating / totalCount : 0;
    
    // Contar por tipo
    const byType = {
      product: feedbacksToProcess.filter(f => f.type === 'product').length,
      service: feedbacksToProcess.filter(f => f.type === 'service').length,
      general: feedbacksToProcess.filter(f => f.type === 'general').length
    };
    
    // Contar por avaliação
    const byRating = {
      1: feedbacksToProcess.filter(f => f.rating === 1).length,
      2: feedbacksToProcess.filter(f => f.rating === 2).length,
      3: feedbacksToProcess.filter(f => f.rating === 3).length,
      4: feedbacksToProcess.filter(f => f.rating === 4).length,
      5: feedbacksToProcess.filter(f => f.rating === 5).length
    };
    
    // Calcular porcentagem de satisfação (avaliações 4 e 5 sobre o total)
    const satisfactionRate = totalCount > 0 
      ? ((byRating[4] + byRating[5]) / totalCount) * 100
      : 0;
    
    return {
      totalCount,
      pendingCount,
      repliedCount,
      averageRating,
      satisfactionRate,
      byType,
      byRating
    };
  }, [feedbacks]);
  
  // Formatar data
  const formatDateTime = (dateTimeString) => {
    const date = new Date(dateTimeString);
    return date.toLocaleString('pt-BR');
  };
  
  // Função para atualizar dados (pull-to-refresh)
  const refreshFeedbacks = async () => {
    setRefreshing(true);
    await fetchFeedbacks();
  };
  
  // Obter os últimos feedbacks recebidos (para dashboard)
  const getLatestFeedbacks = useCallback((limit = 5) => {
    return [...feedbacks].slice(0, limit);
  }, [feedbacks]);
  
  // Obter feedbacks por tipo
  const getFeedbacksByType = useCallback((type, limit = null) => {
    const filtered = feedbacks.filter(f => f.type === type);
    return limit ? filtered.slice(0, limit) : filtered;
  }, [feedbacks]);
  
  // Obter feedbacks por avaliação
  const getFeedbacksByRating = useCallback((rating, limit = null) => {
    const filtered = feedbacks.filter(f => f.rating === rating);
    return limit ? filtered.slice(0, limit) : filtered;
  }, [feedbacks]);
  
  // Obter feedbacks negativos (avaliações 1 e 2)
  const getNegativeFeedbacks = useCallback((limit = null) => {
    const filtered = feedbacks.filter(f => f.rating <= 2);
    return limit ? filtered.slice(0, limit) : filtered;
  }, [feedbacks]);
  
  // Obter feedbacks positivos (avaliações 4 e 5)
  const getPositiveFeedbacks = useCallback((limit = null) => {
    const filtered = feedbacks.filter(f => f.rating >= 4);
    return limit ? filtered.slice(0, limit) : filtered;
  }, [feedbacks]);
  
  // Carregar dados ao inicializar
  useEffect(() => {
    fetchFeedbacks();
  }, [fetchFeedbacks]);
  
  return {
    feedbacks,
    loading,
    refreshing,
    searchQuery,
    setSearchQuery,
    refreshFeedbacks,
    addFeedback,
    replyToFeedback,
    deleteFeedback,
    getFilteredFeedbacks,
    getCustomerFeedbacks,
    getFeedbackStatistics,
    formatDateTime,
    getLatestFeedbacks,
    getFeedbacksByType,
    getFeedbacksByRating,
    getNegativeFeedbacks,
    getPositiveFeedbacks
  };
};

export default useCustomerFeedback; 