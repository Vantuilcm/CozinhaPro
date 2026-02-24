import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../hooks/useNotifications';
import DashboardMetrics from '../components/DashboardMetrics';
import QuickActions from '../components/QuickActions';
import ImportantNotifications from '../components/ImportantNotifications';
import HomeNotificationsSection from '../components/Home/HomeNotificationsSection';
import { useFeedback } from '../hooks/useFeedback';
import ChatbotFloatingButton from '../components/ChatbotFloatingButton';

const HomeScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { showFeedback } = useFeedback();
  const [refreshing, setRefreshing] = useState(false);
  const { 
    notifications, 
    loading, 
    markAsRead, 
    removeNotification, 
    removeAllNotifications,
    getImportantNotifications
  } = useNotifications();
  
  const importantNotifications = getImportantNotifications();
  
  const onRefresh = async () => {
    setRefreshing(true);
    // Aqui você pode adicionar lógica para atualizar os dados
    setTimeout(() => {
      setRefreshing(false);
    }, 1500);
  };
  
  const handleNotificationPress = (notification) => {
    // Navegar para a tela apropriada com base no tipo de notificação
    switch (notification.type) {
      case 'inventory':
        navigation.navigate('Inventory');
        break;
      case 'order':
        navigation.navigate('Orders', { orderId: notification.referenceId });
        break;
      case 'promotion':
        navigation.navigate('Promotions');
        break;
      case 'customer':
        navigation.navigate('Customers');
        break;
      default:
        // Apenas marcar como lida se não houver navegação específica
        markAsRead(notification.id);
    }
  };
  
  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.primary]} />
        }
      >
        <Text style={[styles.welcomeText, { color: theme.textColor }]}>
          Olá, {user?.displayName || 'Chef'}!
        </Text>
        
        {importantNotifications.length > 0 && (
          <ImportantNotifications 
            notifications={importantNotifications}
            onMarkAsRead={markAsRead}
            onPress={handleNotificationPress}
          />
        )}
        
        <DashboardMetrics />
        
        <HomeNotificationsSection />
        
        <QuickActions navigation={navigation} />
      </ScrollView>
      
      <ChatbotFloatingButton navigation={navigation} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
  },
});

export default HomeScreen;