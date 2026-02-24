import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { firebase } from '../../firebase/config';
import { useTheme } from '../../hooks/useTheme';

/**
 * Componente de notificações importantes para a Home Screen
 * Exibe alertas e notificações prioritárias para o usuário
 */
const NotificationComponent = ({ onNotificationPress }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const { theme } = useTheme();

  // Cores baseadas no tema atual
  const styles = StyleSheet.create({
    container: {
      backgroundColor: theme.cardBackground,
      borderRadius: 8,
      padding: 16,
      marginBottom: 16,
      shadowColor: theme.shadowColor,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 2,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    title: {
      fontSize: 18,
      fontWeight: 'bold',
      color: theme.textColor,
    },
    viewAllButton: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    viewAllText: {
      fontSize: 14,
      color: theme.primaryColor,
      marginRight: 4,
    },
    notificationItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: theme.borderColor,
    },
    notificationContent: {
      flex: 1,
      marginLeft: 12,
    },
    notificationTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.textColor,
      marginBottom: 4,
    },
    notificationMessage: {
      fontSize: 14,
      color: theme.secondaryTextColor,
    },
    notificationTime: {
      fontSize: 12,
      color: theme.tertiaryTextColor,
      marginTop: 4,
    },
    priorityHigh: {
      color: theme.dangerColor,
    },
    priorityMedium: {
      color: theme.warningColor,
    },
    priorityLow: {
      color: theme.successColor,
    },
    emptyContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    },
    emptyText: {
      fontSize: 16,
      color: theme.secondaryTextColor,
      textAlign: 'center',
    },
    iconContainer: {
      width: 40,
      height: 40,
      borderRadius: 20,
      justifyContent: 'center',
      alignItems: 'center',
    },
    iconContainerHigh: {
      backgroundColor: `${theme.dangerColor}20`,
    },
    iconContainerMedium: {
      backgroundColor: `${theme.warningColor}20`,
    },
    iconContainerLow: {
      backgroundColor: `${theme.successColor}20`,
    },
  });

  useEffect(() => {
    const userID = firebase.auth().currentUser.uid;
    const notificationsRef = firebase.firestore().collection('notifications')
      .where('userID', '==', userID)
      .orderBy('createdAt', 'desc')
      .limit(5);

    const unsubscribe = notificationsRef.onSnapshot(
      (querySnapshot) => {
        const notificationsArray = [];
        querySnapshot.forEach((doc) => {
          const notification = doc.data();
          notification.id = doc.id;
          notificationsArray.push(notification);
        });
        setNotifications(notificationsArray);
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao buscar notificações:', error);
        setLoading(false);
        Alert.alert('Erro', 'Não foi possível carregar as notificações.');
      }
    );

    // Limpar listener quando o componente for desmontado
    return () => unsubscribe();
  }, []);

  const getPriorityStyle = (priority) => {
    switch (priority) {
      case 'high':
        return styles.priorityHigh;
      case 'medium':
        return styles.priorityMedium;
      case 'low':
        return styles.priorityLow;
      default:
        return {};
    }
  };

  const getIconContainerStyle = (priority) => {
    switch (priority) {
      case 'high':
        return styles.iconContainerHigh;
      case 'medium':
        return styles.iconContainerMedium;
      case 'low':
        return styles.iconContainerLow;
      default:
        return {};
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'inventory':
        return <Ionicons name="cube-outline" size={20} color={theme.primaryColor} />;
      case 'order':
        return <Ionicons name="receipt-outline" size={20} color={theme.primaryColor} />;
      case 'customer':
        return <Ionicons name="people-outline" size={20} color={theme.primaryColor} />;
      case 'sales':
        return <Ionicons name="cash-outline" size={20} color={theme.primaryColor} />;
      case 'system':
        return <Ionicons name="settings-outline" size={20} color={theme.primaryColor} />;
      default:
        return <Ionicons name="notifications-outline" size={20} color={theme.primaryColor} />;
    }
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return '';
    
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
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

  const handleNotificationPress = (notification) => {
    // Marcar notificação como lida
    if (!notification.read) {
      firebase.firestore().collection('notifications').doc(notification.id)
        .update({ read: true })
        .catch(error => console.error('Erro ao marcar notificação como lida:', error));
    }
    
    // Chamar callback com dados da notificação
    if (onNotificationPress) {
      onNotificationPress(notification);
    }
  };

  const renderNotificationItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.notificationItem} 
      onPress={() => handleNotificationPress(item)}
    >
      <View style={[styles.iconContainer, getIconContainerStyle(item.priority)]}>
        {getNotificationIcon(item.type)}
      </View>
      <View style={styles.notificationContent}>
        <Text style={[styles.notificationTitle, !item.read && { fontWeight: 'bold' }]}>
          {item.title}
        </Text>
        <Text style={styles.notificationMessage} numberOfLines={2}>
          {item.message}
        </Text>
        <Text style={styles.notificationTime}>
          {formatTimestamp(item.createdAt)}
        </Text>
      </View>
      {!item.read && (
        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: theme.primaryColor }} />
      )}
    </TouchableOpacity>
  );

  const EmptyNotifications = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="notifications-off-outline" size={40} color={theme.tertiaryTextColor} />
      <Text style={styles.emptyText}>Nenhuma notificação no momento</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Notificações</Text>
        <TouchableOpacity style={styles.viewAllButton} onPress={() => onNotificationPress({ viewAll: true })}>
          <Text style={styles.viewAllText}>Ver todas</Text>
          <Ionicons name="chevron-forward" size={16} color={theme.primaryColor} />
        </TouchableOpacity>
      </View>
      
      {loading ? (
        <ActivityIndicator size="small" color={theme.primaryColor} style={{ padding: 20 }} />
      ) : (
        <FlatList
          data={notifications}
          renderItem={renderNotificationItem}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={EmptyNotifications}
          scrollEnabled={false}
        />
      )}
    </View>
  );
};

export default NotificationComponent;