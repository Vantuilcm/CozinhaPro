/**
 * Tela do Chatbot Inteligente
 * Tela dedicada para interação com o assistente IA
 */

import React from 'react';
import { View, StyleSheet, StatusBar } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import ChatbotInterface from '../components/ChatbotInterface';

const ChatbotScreen = ({ navigation }) => {
  const { theme } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar
        backgroundColor={theme.primary}
        barStyle="light-content"
      />
      
      <ChatbotInterface
        navigation={navigation}
        onClose={() => navigation.goBack()}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1
  }
});

export default ChatbotScreen;