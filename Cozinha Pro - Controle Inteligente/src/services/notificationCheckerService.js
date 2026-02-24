import { firebase } from '../config/firebase';
import { getFirestore, collection, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { automaticNotificationsService } from './automaticNotificationsService';

const db = getFirestore();

export const notificationCheckerService = {
  // Verificar estoque baixo
  checkLowStock: async (userId) => {
    const inventoryRef = collection(db, 'inventory');
    const q = query(
      inventoryRef,
      where('quantity', '<', 'minimumQuantity')
    );
    
    const snapshot = await getDocs(q);
    
    snapshot.docs.forEach(async (doc) => {
      const product = { id: doc.id, ...doc.data() };
      await automaticNotificationsService.createLowStockNotification(userId, product);
    });
  },
  
  // Verificar promoções expirando
  checkExpiringPromotions: async (userId) => {
    const now = new Date();
    const threeDaysLater = new Date();
    threeDaysLater.setDate(now.getDate() + 3);
    
    const promotionsRef = collection(db, 'promotions');
    const q = query(
      promotionsRef,
      where('endDate', '>=', Timestamp.fromDate(now)),
      where('endDate', '<=', Timestamp.fromDate(threeDaysLater)),
      where('active', '==', true)
    );
    
    const snapshot = await getDocs(q);
    
    snapshot.docs.forEach(async (doc) => {
      const promotion = { id: doc.id, ...doc.data() };
      await automaticNotificationsService.createPromotionExpiringNotification(userId, promotion);
    });
  },
  
  // Verificar pagamentos pendentes
  checkPendingPayments: async (userId) => {
    const paymentsRef = collection(db, 'payments');
    const q = query(
      paymentsRef,
      where('status', '==', 'pending')
    );
    
    const snapshot = await getDocs(q);
    
    snapshot.docs.forEach(async (doc) => {
      const payment = { id: doc.id, ...doc.data() };
      const createdAt = payment.createdAt.toDate();
      const now = new Date();
      const daysPending = Math.floor((now - createdAt) / (1000 * 60 * 60 * 24));
      
      if (daysPending >= 3) {
        await automaticNotificationsService.createPendingPaymentNotification(
          userId, 
          { ...payment, daysPending }
        );
      }
    });
  },
  
  // Verificar todos os eventos que podem gerar notificações
  checkAllEvents: async (userId) => {
    await Promise.all([
      notificationCheckerService.checkLowStock(userId),
      notificationCheckerService.checkExpiringPromotions(userId),
      notificationCheckerService.checkPendingPayments(userId)
    ]);
  }
};