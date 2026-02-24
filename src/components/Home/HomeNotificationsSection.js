import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import NotificationComponent from '../Notification/NotificationComponent';
import { useTheme } from '../../hooks/useTheme';
import { useNotificationManager } from '../../hooks/useNotificationManager';

/**
 * Componente de seção de notificações para a Home Screen
 * Integra o componente de notificações na tela principal
 */
const HomeNotificationsSection = () => {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const { unreadCount } = useNotificationManager();

  const styles = StyleSheet.create({
    container: {
      marginHorizontal: 16,
      marginBottom: 16,
    },
  });

  const handleNotificationPress = (notification) => {
    if (notification.viewAll) {
      // Navegar para a tela completa de notificações
      navigation.navigate('Notifications');
      return;
    }

    // Se a notificação tiver dados de navegação, navegar para a tela específica
    if (notification.data && notification.data.screen) {
      navigation.navigate(notification.data.screen, notification.data.params);
    }
  };

  return (
    <View style={styles.container}>
      <NotificationComponent onNotificationPress={handleNotificationPress} />
    </View>
  );
};

export default HomeNotificationsSection;