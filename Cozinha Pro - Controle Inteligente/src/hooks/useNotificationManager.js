import { useState, useEffect } from 'react';
import { Alert } from 'react-native';
import { firebase } from '../firebase/config';

/**
 * Hook para gerenciar notificações importantes na aplicação
 * Fornece funções para buscar, criar, marcar como lida e excluir notificações
 */
export const useNotificationManager = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Referência à coleção de notificações no Firestore
  const notificationsRef = firebase.firestore().collection('notifications');
  
  // ID do usuário atual
  const userID = firebase.auth().currentUser?.uid;

  // Buscar notificações do usuário atual
  useEffect(() => {
    if (!userID) return;

    setLoading(true);
    setError(null);

    const query = notificationsRef
      .where('userID', '==', userID)
      .orderBy('createdAt', 'desc');

    const unsubscribe = query.onSnapshot(
      (querySnapshot) => {
        const notificationsArray = [];
        let unread = 0;

        querySnapshot.forEach((doc) => {
          const notification = doc.data();
          notification.id = doc.id;
          notificationsArray.push(notification);
          
          // Contar notificações não lidas
          if (!notification.read) {
            unread++;
          }
        });

        setNotifications(notificationsArray);
        setUnreadCount(unread);
        setLoading(false);
      },
      (err) => {
        console.error('Erro ao buscar notificações:', err);
        setError('Não foi possível carregar as notificações.');
        setLoading(false);
      }
    );

    // Limpar listener quando o componente for desmontado
    return () => unsubscribe();
  }, [userID]);

  // Criar uma nova notificação
  const createNotification = async (notificationData) => {
    try {
      if (!userID) throw new Error('Usuário não autenticado');

      const notification = {
        userID,
        title: notificationData.title,
        message: notificationData.message,
        type: notificationData.type || 'system', // system, inventory, order, customer, sales
        priority: notificationData.priority || 'medium', // high, medium, low
        read: false,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        data: notificationData.data || {}
      };

      await notificationsRef.add(notification);
      return true;
    } catch (err) {
      console.error('Erro ao criar notificação:', err);
      setError('Não foi possível criar a notificação.');
      return false;
    }
  };

  // Marcar notificação como lida
  const markAsRead = async (notificationId) => {
    try {
      await notificationsRef.doc(notificationId).update({ read: true });
      return true;
    } catch (err) {
      console.error('Erro ao marcar notificação como lida:', err);
      setError('Não foi possível atualizar a notificação.');
      return false;
    }
  };

  // Marcar todas as notificações como lidas
  const markAllAsRead = async () => {
    try {
      if (!userID) throw new Error('Usuário não autenticado');

      const batch = firebase.firestore().batch();
      const unreadQuery = await notificationsRef
        .where('userID', '==', userID)
        .where('read', '==', false)
        .get();

      unreadQuery.forEach((doc) => {
        batch.update(doc.ref, { read: true });
      });

      await batch.commit();
      return true;
    } catch (err) {
      console.error('Erro ao marcar todas notificações como lidas:', err);
      setError('Não foi possível atualizar as notificações.');
      return false;
    }
  };

  // Excluir uma notificação
  const deleteNotification = async (notificationId) => {
    try {
      await notificationsRef.doc(notificationId).delete();
      return true;
    } catch (err) {
      console.error('Erro ao excluir notificação:', err);
      setError('Não foi possível excluir a notificação.');
      return false;
    }
  };

  // Excluir todas as notificações lidas
  const deleteAllRead = async () => {
    try {
      if (!userID) throw new Error('Usuário não autenticado');

      const batch = firebase.firestore().batch();
      const readQuery = await notificationsRef
        .where('userID', '==', userID)
        .where('read', '==', true)
        .get();

      readQuery.forEach((doc) => {
        batch.delete(doc.ref);
      });

      await batch.commit();
      return true;
    } catch (err) {
      console.error('Erro ao excluir notificações lidas:', err);
      setError('Não foi possível excluir as notificações.');
      return false;
    }
  };

  // Filtrar notificações por tipo
  const filterByType = (type) => {
    return notifications.filter(notification => notification.type === type);
  };

  // Filtrar notificações por prioridade
  const filterByPriority = (priority) => {
    return notifications.filter(notification => notification.priority === priority);
  };

  // Filtrar notificações não lidas
  const getUnreadNotifications = () => {
    return notifications.filter(notification => !notification.read);
  };

  return {
    notifications,
    unreadCount,
    loading,
    error,
    createNotification,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllRead,
    filterByType,
    filterByPriority,
    getUnreadNotifications
  };
};