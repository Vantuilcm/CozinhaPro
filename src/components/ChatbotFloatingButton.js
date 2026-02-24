/**
 * Botão Flutuante do Chatbot
 * Componente para acesso rápido ao assistente IA
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  Animated,
  StyleSheet,
  Modal,
  Dimensions,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import ChatbotInterface from './ChatbotInterface';

const { width, height } = Dimensions.get('window');

const ChatbotFloatingButton = ({ navigation, style }) => {
  const { theme } = useTheme();
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const scaleAnimation = useRef(new Animated.Value(1)).current;
  const pulseAnimation = useRef(new Animated.Value(1)).current;
  const rotateAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    startPulseAnimation();
  }, []);

  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnimation, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true
        }),
        Animated.timing(pulseAnimation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true
        })
      ])
    ).start();
  };

  const handlePress = () => {
    // Animação de clique
    Animated.sequence([
      Animated.timing(scaleAnimation, {
        toValue: 0.9,
        duration: 100,
        useNativeDriver: true
      }),
      Animated.timing(scaleAnimation, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true
      })
    ]).start();

    // Rotação do ícone
    Animated.timing(rotateAnimation, {
      toValue: isModalVisible ? 0 : 1,
      duration: 300,
      useNativeDriver: true
    }).start();

    setIsModalVisible(!isModalVisible);
  };

  const handleLongPress = () => {
    // Navegação direta para a tela do chatbot
    if (navigation) {
      navigation.navigate('ChatbotScreen');
    }
  };

  const closeModal = () => {
    Animated.timing(rotateAnimation, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true
    }).start();
    
    setIsModalVisible(false);
  };

  const rotateInterpolate = rotateAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '45deg']
  });

  return (
    <>
      {/* Botão Flutuante */}
      <Animated.View
        style={[
          styles.container,
          style,
          {
            transform: [
              { scale: scaleAnimation },
              { scale: pulseAnimation }
            ]
          }
        ]}
      >
        <TouchableOpacity
          style={[
            styles.button,
            {
              backgroundColor: theme.primary,
              shadowColor: theme.primary
            }
          ]}
          onPress={handlePress}
          onLongPress={handleLongPress}
          activeOpacity={0.8}
        >
          <Animated.View
            style={{
              transform: [{ rotate: rotateInterpolate }]
            }}
          >
            <Ionicons
              name={isModalVisible ? "close" : "chatbubble-ellipses"}
              size={24}
              color="white"
            />
          </Animated.View>
        </TouchableOpacity>

        {/* Indicador de notificação (opcional) */}
        <View style={[styles.badge, { backgroundColor: theme.accent }]}>
          <Ionicons name="sparkles" size={8} color="white" />
        </View>
      </Animated.View>

      {/* Modal do Chatbot */}
      <Modal
        visible={isModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={closeModal}
      >
        <ChatbotInterface
          navigation={navigation}
          onClose={closeModal}
        />
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 90 : 80,
    right: 20,
    zIndex: 1000
  },
  button: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowOffset: {
      width: 0,
      height: 4
    },
    shadowOpacity: 0.3,
    shadowRadius: 8
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'white'
  }
});

export default ChatbotFloatingButton;