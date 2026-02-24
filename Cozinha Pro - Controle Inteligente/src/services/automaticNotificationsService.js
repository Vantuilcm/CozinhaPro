import { notificationService } from './notificationService';

export const automaticNotificationsService = {
  // Notificação de estoque baixo
  createLowStockNotification: async (userId, product) => {
    return await notificationService.createNotification({
      userId,
      title: 'Estoque Baixo',
      message: `O produto "${product.name}" está com estoque abaixo do mínimo (${product.quantity} unidades).`,
      type: 'inventory',
      referenceId: product.id,
      priority: 'high',
    });
  },
  
  // Notificação de novo pedido
  createNewOrderNotification: async (userId, order) => {
    return await notificationService.createNotification({
      userId,
      title: 'Novo Pedido',
      message: `Pedido #${order.orderNumber} foi recebido e aguarda processamento.`,
      type: 'order',
      referenceId: order.id,
      priority: 'high',
    });
  },
  
  // Notificação de promoção expirando
  createPromotionExpiringNotification: async (userId, promotion) => {
    const daysLeft = Math.ceil((new Date(promotion.endDate) - new Date()) / (1000 * 60 * 60 * 24));
    
    return await notificationService.createNotification({
      userId,
      title: 'Promoção Expirando',
      message: `A promoção "${promotion.name}" expira em ${daysLeft} dias.`,
      type: 'promotion',
      referenceId: promotion.id,
      priority: daysLeft <= 1 ? 'high' : 'medium',
    });
  },
  
  // Notificação de pagamento pendente
  createPendingPaymentNotification: async (userId, payment) => {
    return await notificationService.createNotification({
      userId,
      title: 'Pagamento Pendente',
      message: `Pagamento de R$ ${payment.amount.toFixed(2)} está pendente há ${payment.daysPending} dias.`,
      type: 'payment',
      referenceId: payment.id,
      priority: payment.daysPending > 5 ? 'high' : 'medium',
    });
  },
  
  // Notificação de feedback negativo de cliente
  createNegativeFeedbackNotification: async (userId, feedback) => {
    return await notificationService.createNotification({
      userId,
      title: 'Feedback Negativo',
      message: `Cliente ${feedback.customerName} deixou uma avaliação negativa (${feedback.rating}/5).`,
      type: 'customer',
      referenceId: feedback.id,
      priority: 'high',
    });
  }
};