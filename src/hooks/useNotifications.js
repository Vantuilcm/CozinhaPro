import { useState, useEffect } from 'react';
import { firebase } from '../config/firebase';
import { useAuth } from './useAuth';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const useNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { currentUser } = useAuth();

  // Função para formatar a data relativa
  const formatRelativeTime = (timestamp) => {
    try {
      const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
      return formatDistanceToNow(date, { addSuffix: true, locale: ptBR });
    } catch (error) {
      console.error('Erro ao formatar data:', error);
      return 'Data desconhecida';
    }
  };

  // Carregar notificações do Firebase
  useEffect(() => {
    if (!currentUser) return;

    setLoading(true);
    
    const notificationsRef = firebase.firestore()
      .collection('notifications')
      .where('userId', '==', currentUser.uid)
      .orderBy('createdAt', 'desc');
    
    const unsubscribe = notificationsRef.onSnapshot(
      (snapshot) => {
        const notificationsList = snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            title: data.title,
            message: data.message,
            read: data.read || false,
            priority: data.priority || 'medium',
            createdAt: data.createdAt,
            timestamp: formatRelativeTime(data.createdAt),
            type: data.type || 'info',
            actionData: data.actionData || null,
          };
        });
        
        setNotifications(notificationsList);
        setLoading(false);
      },
      (err) => {
        console.error('Erro ao carregar notificações:', err);
        setError(err.message);
        setLoading(false);
      }
    );
    
    // Também escutar notificações globais (para todos os usuários)
    const globalNotificationsRef = firebase.firestore()
      .collection('notifications')
      .where('global', '==', true)
      .orderBy('createdAt', 'desc');
    
    const globalUnsubscribe = globalNotificationsRef.onSnapshot(
      (snapshot) => {
        const globalNotifications = snapshot.docs.map(doc => {
          const data = doc.data();
          // Verificar se esta notificação global já foi lida pelo usuário
          const userReadRef = firebase.firestore()
            .collection('users')
            .doc(currentUser.uid)
            .collection('readNotifications')
            .doc(doc.id);
          
          return {
            id: doc.id,
            title: data.title,
            message: data.message,
            read: false, // Será atualizado depois de verificar
            priority: data.priority || 'medium',
            createdAt: data.createdAt,
            timestamp: formatRelativeTime(data.createdAt),
            type: data.type || 'info',
            global: true,
            actionData: data.actionData || null,
          };
        });
        
        // Verificar quais notificações globais já foram lidas
        Promise.all(
          globalNotifications.map(async (notification) => {
            const readDoc = await firebase.firestore()
              .collection('users')
              .doc(currentUser.uid)
              .collection('readNotifications')
              .doc(notification.id)
              .get();
            
            return {
              ...notification,
              read: readDoc.exists
            };
          })
        ).then(updatedGlobalNotifications => {
          setNotifications(currentNotifications => {
            // Combinar notificações pessoais e globais, removendo duplicatas
            const allNotifications = [...currentNotifications];
            
            updatedGlobalNotifications.forEach(globalNotification => {
              if (!allNotifications.some(n => n.id === globalNotification.id)) {
                allNotifications.push(globalNotification);
              }
            });
            
            // Ordenar por data de criação (mais recentes primeiro)
            return allNotifications.sort((a, b) => 
              b.createdAt.seconds - a.createdAt.seconds
            );
          });
        });
      },
      (err) => {
        console.error('Erro ao carregar notificações globais:', err);
      }
    );
    
    return () => {
      unsubscribe();
      globalUnsubscribe();
    };
  }, [currentUser]);

  // Marcar notificação como lida
  const markAsRead = async (notificationId) => {
    try {
      const notificationToUpdate = notifications.find(n => n.id === notificationId);
      
      if (!notificationToUpdate) return;
      
      if (notificationToUpdate.global) {
        // Para notificações globais, apenas marcamos como lida na coleção do usuário
        await firebase.firestore()
          .collection('users')
          .doc(currentUser.uid)
          .collection('readNotifications')
          .doc(notificationId)
          .set({ readAt: firebase.firestore.FieldValue.serverTimestamp() });
      } else {
        // Para notificações pessoais, atualizamos o documento da notificação
        await firebase.firestore()
          .collection('notifications')
          .doc(notificationId)
          .update({ 
            read: true,
            readAt: firebase.firestore.FieldValue.serverTimestamp()
          });
      }
      
      // Atualizar estado local
      setNotifications(notifications.map(notification => 
        notification.id === notificationId 
          ? { ...notification, read: true } 
          : notification
      ));
    } catch (error) {
      console.error('Erro ao marcar notificação como lida:', error);
      setError(error.message);
    }
  };

  // Marcar todas como lidas
  const markAllAsRead = async () => {
    try {
      const batch = firebase.firestore().batch();
      
      // Para notificações pessoais
      const personalNotifications = notifications.filter(n => !n.global && !n.read);
      personalNotifications.forEach(notification => {
        const notificationRef = firebase.firestore()
          .collection('notifications')
          .doc(notification.id);
        batch.update(notificationRef, { 
          read: true,
          readAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      });
      
      // Para notificações globais
      const globalNotifications = notifications.filter(n => n.global && !n.read);
      globalNotifications.forEach(notification => {
        const readRef = firebase.firestore()
          .collection('users')
          .doc(currentUser.uid)
          .collection('readNotifications')
          .doc(notification.id);
        batch.set(readRef, { readAt: firebase.firestore.FieldValue.serverTimestamp() });
      });
      
      await batch.commit();
      
      // Atualizar estado local
      setNotifications(notifications.map(notification => ({ ...notification, read: true })));
    } catch (error) {
      console.error('Erro ao marcar todas notificações como lidas:', error);
      setError(error.message);
    }
  };

  // Remover notificação
  const removeNotification = async (notificationId) => {
    try {
      const notificationToRemove = notifications.find(n => n.id === notificationId);
      
      if (!notificationToRemove) return;
      
      if (notificationToRemove.global) {
        // Para notificações globais, adicionamos à lista de removidas do usuário
        await firebase.firestore()
          .collection('users')
          .doc(currentUser.uid)
          .collection('dismissedNotifications')
          .doc(notificationId)
          .set({ dismissedAt: firebase.firestore.FieldValue.serverTimestamp() });
      } else {
        // Para notificações pessoais, removemos o documento
        await firebase.firestore()
          .collection('notifications')
          .doc(notificationId)
          .delete();
      }
      
      // Atualizar estado local
      setNotifications(notifications.filter(notification => notification.id !== notificationId));
    } catch (error) {
      console.error('Erro ao remover notificação:', error);
      setError(error.message);
    }
  };

  // Remover todas as notificações
  const removeAllNotifications = async () => {
    try {
      const batch = firebase.firestore().batch();
      
      // Para notificações pessoais
      const personalNotifications = notifications.filter(n => !n.global);
      personalNotifications.forEach(notification => {
        const notificationRef = firebase.firestore()
          .collection('notifications')
          .doc(notification.id);
        batch.delete(notificationRef);
      });
      
      // Para notificações globais
      const globalNotifications = notifications.filter(n => n.global);
      globalNotifications.forEach(notification => {
        const dismissedRef = firebase.firestore()
          .collection('users')
          .doc(currentUser.uid)
          .collection('dismissedNotifications')
          .doc(notification.id);
        batch.set(dismissedRef, { dismissedAt: firebase.firestore.FieldValue.serverTimestamp() });
      });
      
      await batch.commit();
      
      // Atualizar estado local
      setNotifications([]);
    } catch (error) {
      console.error('Erro ao remover todas notificações:', error);
      setError(error.message);
    }
  };

  // Criar nova notificação
  const createNotification = async (notificationData) => {
    try {
      const newNotification = {
        userId: currentUser.uid,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        read: false,
        ...notificationData
      };
      
      await firebase.firestore()
        .collection('notifications')
        .add(newNotification);
      
      return true;
    } catch (error) {
      console.error('Erro ao criar notificação:', error);
      setError(error.message);
      return false;
    }
  };

  // Criar notificação global (apenas para administradores)
  const createGlobalNotification = async (notificationData) => {
    try {
      // Verificar se o usuário é administrador
      const userDoc = await firebase.firestore()
        .collection('users')
        .doc(currentUser.uid)
        .get();
      
      const userData = userDoc.data();
      
      if (!userData || !userData.isAdmin) {
        throw new Error('Permissão negada: apenas administradores podem criar notificações globais');
      }
      
      const newNotification = {
        createdBy: currentUser.uid,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        global: true,
        ...notificationData
      };
      
      await firebase.firestore()
        .collection('notifications')
        .add(newNotification);
      
      return true;
    } catch (error) {
      console.error('Erro ao criar notificação global:', error);
      setError(error.message);
      return false;
    }
  };

  return {
    notifications,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    removeNotification,
    removeAllNotifications,
    createNotification,
    createGlobalNotification,
    unreadCount: notifications.filter(n => !n.read).length,
    highPriorityCount: notifications.filter(n => !n.read && n.priority === 'high').length
  };
};