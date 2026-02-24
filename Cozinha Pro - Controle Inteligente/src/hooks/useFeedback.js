import { useState, useCallback } from 'react';

/**
 * Hook personalizado para gerenciar feedback visual ao usuário
 * 
 * @returns {Object} - Métodos e estados para controlar feedback
 */
const useFeedback = () => {
  const [feedback, setFeedback] = useState({
    visible: false,
    message: '',
    type: 'info',
    duration: 3000,
  });

  /**
   * Mostra uma mensagem de feedback
   * 
   * @param {string} message - Mensagem a ser exibida
   * @param {string} type - Tipo de feedback ('success', 'error', 'info', 'loading')
   * @param {number} duration - Duração em ms (0 para manter aberto)
   */
  const showFeedback = useCallback((message, type = 'info', duration = 3000) => {
    setFeedback({
      visible: true,
      message,
      type,
      duration,
    });
  }, []);

  /**
   * Mostra uma mensagem de sucesso
   * 
   * @param {string} message - Mensagem a ser exibida
   * @param {number} duration - Duração em ms
   */
  const showSuccess = useCallback((message, duration = 3000) => {
    showFeedback(message, 'success', duration);
  }, [showFeedback]);

  /**
   * Mostra uma mensagem de erro
   * 
   * @param {string} message - Mensagem a ser exibida
   * @param {number} duration - Duração em ms
   */
  const showError = useCallback((message, duration = 3000) => {
    showFeedback(message, 'error', duration);
  }, [showFeedback]);

  /**
   * Mostra uma mensagem informativa
   * 
   * @param {string} message - Mensagem a ser exibida
   * @param {number} duration - Duração em ms
   */
  const showInfo = useCallback((message, duration = 3000) => {
    showFeedback(message, 'info', duration);
  }, [showFeedback]);

  /**
   * Mostra um indicador de carregamento com mensagem
   * 
   * @param {string} message - Mensagem a ser exibida
   */
  const showLoading = useCallback((message = 'Carregando...') => {
    showFeedback(message, 'loading', 0);
  }, [showFeedback]);

  /**
   * Esconde a mensagem de feedback
   */
  const hideFeedback = useCallback(() => {
    setFeedback((prev) => ({
      ...prev,
      visible: false,
    }));
  }, []);

  return {
    feedback,
    showFeedback,
    showSuccess,
    showError,
    showInfo,
    showLoading,
    hideFeedback,
  };
};

export default useFeedback; 