import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';

const NotificationCenter = ({ notifications, onMarkAsRead, onDismissAll, onPress }) => {
  const { theme } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);
  
  const unreadCount = notifications.filter(notification => !notification.read).length;
  
  const renderNotification = ({ item }) => {
    const priorityColors = {
      high: theme.danger,
      medium: theme.warning,
      low: theme.primary
    };
    
    const iconNames = {
      inventory: 'cube',
      order: 'receipt',
      promotion: 'pricetag',
      customer: 'people',
      payment: 'cash',
      default: 'notifications'
    };
    
    return (
      <TouchableOpacity
        style={[
          styles.notificationItem, 
          { 
            backgroundColor: item.read ? theme.cardBackground : theme.cardBackgroundActive,
            borderLeftColor: priorityColors[item.priority] || theme.primary,
            borderLeftWidth: 4
          }
        ]}
        onPress={() => {
          onPress(item);
        }}
      >
        <View style={styles.iconContainer}>
          <Ionicons 
            name={iconNames[item.type] || iconNames.default} 
            size={24} 
            color={priorityColors[item.priority] || theme.primary} 
          />
        </View>
        <View style={styles.notificationContent}>
          <Text style={[styles.notificationTitle, { color: theme.textColor }]}>
            {item.title}
          </Text>
          <Text style={[styles.notificationMessage, { color: theme.textSecondary }]}>
            {item.message}
          </Text>
          <Text style={[styles.notificationTime, { color: theme.textTertiary }]}>
            {item.timestamp}
          </Text>
        </View>
        {!item.read && (
          <TouchableOpacity
            style={styles.markReadButton}
            onPress={() => onMarkAsRead(item.id)}
          >
            <Ionicons name="checkmark-circle" size={24} color={theme.success} />
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerContainer}>
        <Text style={[styles.sectionTitle, { color: theme.textColor }]}>
          Notificações
        </Text>
        <TouchableOpacity 
          style={[styles.notificationBadge, { backgroundColor: theme.primary }]}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.badgeText}>{unreadCount}</Text>
          <Ionicons name="notifications" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
      
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
          <View style={[styles.modalContent, { backgroundColor: theme.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.textColor }]}>
                Todas as Notificações
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={theme.textColor} />
              </TouchableOpacity>
            </View>
            
            {notifications.length > 0 ? (
              <>
                <FlatList
                  data={notifications}
                  renderItem={renderNotification}
                  keyExtractor={item => item.id}
                  style={styles.notificationList}
                />
                
                <TouchableOpacity
                  style={[styles.dismissAllButton, { backgroundColor: theme.primary }]}
                  onPress={() => {
                    onDismissAll();
                    setModalVisible(false);
                  }}
                >
                  <Text style={styles.dismissAllText}>Limpar Todas</Text>
                </TouchableOpacity>
              </>
            ) : (
              <View style={styles.emptyContainer}>
                <Ionicons name="notifications-off" size={48} color={theme.textTertiary} />
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                  Não há notificações
                </Text>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  notificationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeText: {
    color: '#fff',
    fontWeight: 'bold',
    marginRight: 4,
  },
  notificationItem: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    alignItems: 'center',
  },
  iconContainer: {
    marginRight: 12,
  },
  notificationContent: {
    flex: 1,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  notificationMessage: {
    fontSize: 14,
    marginBottom: 4,
  },
  notificationTime: {
    fontSize: 12,
  },
  markReadButton: {
    padding: 8,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 16,
    padding: 16,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  notificationList: {
    marginBottom: 16,
  },
  dismissAllButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  dismissAllText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
  },
});

export default NotificationCenter;