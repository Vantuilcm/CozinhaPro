import { firebase } from '../config/firebase';
import { getFirestore, collection, addDoc, query, where, orderBy, onSnapshot, updateDoc, doc, deleteDoc, Timestamp, getDocs, writeBatch } from 'firebase/firestore';

const db = getFirestore();
const notificationsRef = collection(db, 'notifications');

export const notificationService = {
  // Obter notificações para um usuário específico
  subscribeToNotifications: (userId, callback) => {
    const q = query(
      notificationsRef,
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    
    return onSnapshot(q, (snapshot) => {
      const notifications = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: formatTimestamp(doc.data().createdAt)
      }));
      callback(notifications);
    });
  },
  
  // Marcar notificação como lida
  markAsRead: async (notificationId) => {
    const notificationRef = doc(db, 'notifications', notificationId);
    await updateDoc(notificationRef, {
      read: true,
      readAt: Timestamp.now()
    });
  },
  
  // Remover uma notificação
  removeNotification: async (notificationId) => {
    const notificationRef = doc(db, 'notifications', notificationId);
    await deleteDoc(notificationRef);
  },
  
  // Remover todas as notificações de um usuário
  removeAllNotifications: async (userId) => {
    const q = query(notificationsRef, where('userId', '==', userId));
    const snapshot = await getDocs(q);
    
    const batch = writeBatch(db);
    snapshot.docs.forEach((doc) => {
      batch.delete(doc.ref);
    });
    
    await batch.commit();
  },
  
  // Criar uma nova notificação
  createNotification: async (notification) => {
    return await addDoc(notificationsRef, {
      ...notification,
      read: false,
      createdAt: Timestamp.now()
    });
  }
};

// Função auxiliar para formatar timestamp
const formatTimestamp = (timestamp) => {
  if (!timestamp) return '';
  
  const date = timestamp.toDate();
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  
  if (diffMins < 1) return 'Agora';
  if (diffMins < 60) return `${diffMins} min atrás`;
  if (diffHours < 24) return `${diffHours} h atrás`;
  if (diffDays < 7) return `${diffDays} dias atrás`;
  
  return date.toLocaleDateString('pt-BR');
};import { firebase } from '../config/firebase';
import { getFirestore, collection, addDoc, query, where, orderBy, onSnapshot, updateDoc, doc, deleteDoc, Timestamp, getDocs, writeBatch } from 'firebase/firestore';

const db = getFirestore();
const notificationsRef = collection(db, 'notifications');

export const notificationService = {
  // Obter notificações para um usuário específico
  subscribeToNotifications: (userId, callback) => {
    const q = query(
      notificationsRef,
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    
    return onSnapshot(q, (snapshot) => {
      const notifications = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: formatTimestamp(doc.data().createdAt)
      }));
      callback(notifications);
    });
  },
  
  // Marcar notificação como lida
  markAsRead: async (notificationId) => {
    const notificationRef = doc(db, 'notifications', notificationId);
    await updateDoc(notificationRef, {
      read: true,
      readAt: Timestamp.now()
    });
  },
  
  // Remover uma notificação
  removeNotification: async (notificationId) => {
    const notificationRef = doc(db, 'notifications', notificationId);
    await deleteDoc(notificationRef);
  },
  
  // Remover todas as notificações de um usuário
  removeAllNotifications: async (userId) => {
    const q = query(notificationsRef, where('userId', '==', userId));
    const snapshot = await getDocs(q);
    
    const batch = writeBatch(db);
    snapshot.docs.forEach((doc) => {
      batch.delete(doc.ref);
    });
    
    await batch.commit();
  },
  
  // Criar uma nova notificação
  createNotification: async (notification) => {
    return await addDoc(notificationsRef, {
      ...notification,
      read: false,
      createdAt: Timestamp.now()
    });
  }
};

// Função auxiliar para formatar timestamp
const formatTimestamp = (timestamp) => {
  if (!timestamp) return '';
  
  const date = timestamp.toDate();
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  
  if (diffMins < 1) return 'Agora';
  if (diffMins < 60) return `${diffMins} min atrás`;
  if (diffHours < 24) return `${diffHours} h atrás`;
  if (diffDays < 7) return `${diffDays} dias atrás`;
  
  return date.toLocaleDateString('pt-BR');
};Proimport { firebase } from '../config/firebase';
import { getFirestore, collection, addDoc, query, where, orderBy, onSnapshot, updateDoc, doc, deleteDoc, Timestamp, getDocs, writeBatch } from 'firebase/firestore';

const db = getFirestore();
const notificationsRef = collection(db, 'notifications');

export const notificationService = {
  // Obter notificações para um usuário específico
  subscribeToNotifications: (userId, callback) => {
    const q = query(
      notificationsRef,
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    
    return onSnapshot(q, (snapshot) => {
      const notifications = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: formatTimestamp(doc.data().createdAt)
      }));
      callback(notifications);
    });
  },
  
  // Marcar notificação como lida
  markAsRead: async (notificationId) => {
    const notificationRef = doc(db, 'notifications', notificationId);
    await updateDoc(notificationRef, {
      read: true,
      readAt: Timestamp.now()
    });
  },
  
  // Remover uma notificação
  removeNotification: async (notificationId) => {
    const notificationRef = doc(db, 'notifications', notificationId);
    await deleteDoc(notificationRef);
  },
  
  // Remover todas as notificações de um usuário
  removeAllNotifications: async (userId) => {
    const q = query(notificationsRef, where('userId', '==', userId));
    const snapshot = await getDocs(q);
    
    const batch = writeBatch(db);
    snapshot.docs.forEach((doc) => {
      batch.delete(doc.ref);
    });
    
    await batch.commit();
  },
  
  // Criar uma nova notificação
  createNotification: async (notification) => {
    return await addDoc(notificationsRef, {
      ...notification,
      read: false,
      createdAt: Timestamp.now()
    });
  }
};

// Função auxiliar para formatar timestamp
const formatTimestamp = (timestamp) => {
  if (!timestamp) return '';
  
  const date = timestamp.toDate();
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  
  if (diffMins < 1) return 'Agora';
  if (diffMins < 60) return `${diffMins} min atrás`;
  if (diffHours < 24) return `${diffHours} h atrás`;
  if (diffDays < 7) return `${diffDays} dias atrás`;
  
  return date.toLocaleDateString('pt-BR');
};