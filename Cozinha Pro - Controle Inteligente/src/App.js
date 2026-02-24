import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ThemeProvider } from './hooks/useTheme';
import { FeedbackProvider } from './hooks/useFeedback';
import AppNavigator from './navigation/AppNavigator';
import AuthNavigator from './navigation/AuthNavigator';
import LoadingScreen from './components/LoadingScreen';
import { notificationCheckerService } from './services/notificationCheckerService';

const AppContent = () => {
  const { user, loading } = useAuth();
  
  useEffect(() => {
    if (user) {
      // Verificar notificações ao iniciar o app
      notificationCheckerService.checkAllEvents(user.uid);
      
      // Configurar verificação periódica (a cada 30 minutos)
      const interval = setInterval(() => {
        notificationCheckerService.checkAllEvents(user.uid);
      }, 30 * 60 * 1000);
      
      return () => clearInterval(interval);
    }
  }, [user]);
  
  if (loading) {
    return <LoadingScreen />;
  }
  
  return user ? <AppNavigator /> : <AuthNavigator />;
};

const App = () => {
  return (
    <AuthProvider>
      <ThemeProvider>
        <FeedbackProvider>
          <NavigationContainer>
            <AppContent />
          </NavigationContainer>
        </FeedbackProvider>
      </ThemeProvider>
    </AuthProvider>
  );
};

export default App;