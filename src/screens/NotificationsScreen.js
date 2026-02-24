import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { firebase } from '../firebase/config';
import { useTheme } from '../hooks/useTheme';
import { SafeAreaView } from 'react-native-safe-area-context';

/**
 * Tela completa de notificações
 * Exibe todas as notificações do usuário com opções de filtro e ações
 */
const NotificationsScreen = ({ navigation }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all', 'unread', 'high', 'medium', 'low'
  const { theme } = useTheme();

  // Cores baseadas no tema atual
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.backgroundColor,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.borderColor,
    },
    backButton: {
      marginRight: 16,
    },
    title: {
      fontSize: 20,
      fontWeight: 'bold',
      color: theme.textColor,
      flex: 1,
    },
    actionButton: {
      marginLeft: 16,
    },
    filterContainer: {
      flexDirection: 'row',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.borderColor,
    },
    filterButton: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 16,
      marginRight: 8,
      borderWidth: 1,
      borderColor: theme.borderColor,
    },
    filterButtonActive: {
      backgroundColor: theme.primaryColor,
      borderColor: theme.primaryColor,
    },
    filterText: {
      fontSize: 14,
      color: theme.secondaryTextColor,
    },
    filterTextActive: {
      color: 'white',
    },
    notificationItem: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.borderColor,
      backgroundColor: theme.cardBackground,
    },
    notificationItemUnread: {
      backgroundColor: `${theme.primaryColor}10`,
    },
    iconContainer: {
      width: 40,
      height: 40,
      borderRadius: 20,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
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
    notificationContent: {
      flex: 1,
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
    emptyContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    },
    emptyText: {
      fontSize: 16,
      color: theme.secondaryTextColor,
      textAlign: 'center',
      marginTop: 16,
    },
    actionsContainer: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      padding: 16,
      borderTopWidth: 1,
      borderTopColor: theme.borderColor,
    },
    actionButtonContainer: {
      alignItems: 'center',
    },
    actionButtonText: {
      fontSize: 12,
      color: theme.primaryColor,
      marginTop: 4,
    },
  });

  React.useEffect(() => {
    const userID = firebase.auth().currentUser.uid;
    let notificationsRef = firebase.firestore().collection('notifications')
      .where('userID', '==', userID)
      .orderBy('createdAt', 'desc');

    // Aplicar filtros
    if (filter === 'unread') {
      notificationsRef = notificationsRef.where('read', '==', false);
    } else if (['high', 'medium', 'low'].includes(filter)) {
      notificationsRef = notificationsRef.where('priority', '==', filter);
    }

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
  }, [filter]);

  const getPriorityStyle = (priority) => {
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
    
    // Navegar para a tela relacionada com base no tipo e dados da notificação
    if (notification.data && notification.data.screen) {
      navigation.navigate(notification.data.screen, notification.data.params);
    }
  };

  const markAllAsRead = () => {
    Alert.alert(
      'Marcar todas como lidas',
      'Deseja marcar todas as notificações como lidas?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Confirmar', 
          onPress: async () => {
            try {
              const userID = firebase.auth().currentUser.uid;
              const batch = firebase.firestore().batch();
              const unreadQuery = await firebase.firestore().collection('notifications')
                .where('userID', '==', userID)
                .where('read', '==', false)
                .get();

              unreadQuery.forEach((doc) => {
                batch.update(doc.ref, { read: true });
              });

              await batch.commit();
            } catch (error) {
              console.error('Erro ao marcar todas como lidas:', error);
              Alert.alert('Erro', 'Não foi possível atualizar as notificações.');
            }
          } 
        },
      ]
    );
  };

  const deleteAllRead = () => {
    Alert.alert(
      'Excluir notificações lidas',
      'Deseja excluir todas as notificações lidas?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Confirmar', 
          onPress: async () => {
            try {
              const userID = firebase.auth().currentUser.uid;
              const batch = firebase.firestore().batch();
              const readQuery = await firebase.firestore().collection('notifications')
                .where('userID', '==', userID)
                .where('read', '==', true)
                .get();

              readQuery.forEach((doc) => {
                batch.delete(doc.ref);
              });

              await batch.commit();
            } catch (error) {
              console.error('Erro ao excluir notificações lidas:', error);
              Alert.alert('Erro', 'Não foi possível excluir as notificações.');
            }
          } 
        },
      ]
    );
  };

  const renderNotificationItem = ({ item }) => (
    <TouchableOpacity 
      style={[styles.notificationItem, !item.read && styles.notificationItemUnread]} 
      onPress={() => handleNotificationPress(item)}
    >
      <View style={[styles.iconContainer, getPriorityStyle(item.priority)]}>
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
      <Ionicons name="notifications-off-outline" size={60} color={theme.tertiaryTextColor} />
      <Text style={styles.emptyText}>
        {filter === 'all' 
          ? 'Nenhuma notificação no momento' 
          : filter === 'unread' 
            ? 'Nenhuma notificação não lida' 
            : `Nenhuma notificação com prioridade ${filter}`}
      </Text>
    </View>
  );

  const FilterButton = ({ title, value }) => (
    <TouchableOpacity 
      style={[styles.filterButton, filter === value && styles.filterButtonActive]}
      onPress={() => setFilter(value)}
    >
      <Text style={[styles.filterText, filter === value && styles.filterTextActive]}>
        {title}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={theme.textColor} />
        </TouchableOpacity>
        <Text style={styles.title}>Notificações</Text>
        <TouchableOpacity style={styles.actionButton} onPress={markAllAsRead}>
          <Ionicons name="checkmark-done-outline" size={24} color={theme.primaryColor} />
        </TouchableOpacity>
      </View>
      
      <View style={styles.filterContainer}>
        <FilterButton title="Todas" value="all" />
        <FilterButton title="Não lidas" value="unread" />
        <FilterButton title="Alta" value="high" />
        <FilterButton title="Média" value="medium" />
        <FilterButton title="Baixa" value="low" />
      </View>
      
      {loading ? (
        <ActivityIndicator size="large" color={theme.primaryColor} style={{ flex: 1, justifyContent: 'center' }} />
      ) : (
        <FlatList
          data={notifications}
          renderItem={renderNotificationItem}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={EmptyNotifications}
          contentContainerStyle={{ flexGrow: 1 }}
        />
      )}
      
      <View style={styles.actionsContainer}>
        <TouchableOpacity style={styles.actionButtonContainer} onPress={markAllAsRead}>
          <Ionicons name="checkmark-done-outline" size={24} color={theme.primaryColor} />
          <Text style={styles.actionButtonText}>Marcar todas como lidas</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.actionButtonContainer} onPress={deleteAllRead}>
          <Ionicons name="trash-outline" size={24} color={theme.primaryColor} />
          <Text style={styles.actionButtonText}>Excluir lidas</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default NotificationsScreen;