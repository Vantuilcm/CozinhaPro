/**
 * Interface do Chatbot Inteligente
 * Componente React Native para interação com o assistente IA
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Animated,
  Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { chatbotService } from '../services/chatbotService';

const { width } = Dimensions.get('window');

const ChatbotInterface = ({ navigation, onClose }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const scrollViewRef = useRef();
  const typingAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    initializeChatbot();
    loadQuickSuggestions();
  }, []);

  useEffect(() => {
    if (isTyping) {
      startTypingAnimation();
    } else {
      stopTypingAnimation();
    }
  }, [isTyping]);

  const initializeChatbot = async () => {
    try {
      setIsLoading(true);
      const result = await chatbotService.initialize(user.uid);
      
      if (result.success) {
        setIsInitialized(true);
        
        // Mensagem de boas-vindas
        const welcomeMessage = {
          id: 'welcome',
          type: 'bot',
          content: '👋 Olá! Sou seu assistente inteligente da Cozinha Pro. Como posso ajudar você hoje?',
          timestamp: new Date(),
          suggestions: [
            'Verificar estoque',
            'Análise de vendas',
            'Previsão de demanda',
            'Ajuda'
          ]
        };
        
        setMessages([welcomeMessage]);
        setSuggestions(welcomeMessage.suggestions);
      } else {
        Alert.alert('Erro', 'Não foi possível inicializar o assistente.');
      }
    } catch (error) {
      console.error('Erro ao inicializar chatbot:', error);
      Alert.alert('Erro', 'Erro ao conectar com o assistente.');
    } finally {
      setIsLoading(false);
    }
  };

  const loadQuickSuggestions = async () => {
    try {
      const quickSuggestions = await chatbotService.getQuickSuggestions();
      setSuggestions(quickSuggestions);
    } catch (error) {
      console.error('Erro ao carregar sugestões:', error);
    }
  };

  const sendMessage = async (message = inputText) => {
    if (!message.trim() || !isInitialized) return;

    const userMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: message.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);
    setIsTyping(true);
    setSuggestions([]);

    try {
      const response = await chatbotService.processMessage(message.trim());
      
      if (response.success) {
        setMessages(prev => [...prev, response.response]);
        setSuggestions(response.suggestions || []);
        
        // Executar ações se houver
        if (response.response.actions) {
          handleBotActions(response.response.actions);
        }
      } else {
        const errorMessage = {
          id: Date.now().toString(),
          type: 'bot',
          content: 'Desculpe, ocorreu um erro ao processar sua mensagem. Tente novamente.',
          timestamp: new Date()
        };
        setMessages(prev => [...prev, errorMessage]);
      }
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      const errorMessage = {
        id: Date.now().toString(),
        type: 'bot',
        content: 'Erro de conexão. Verifique sua internet e tente novamente.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      setIsTyping(false);
      scrollToBottom();
    }
  };

  const handleBotActions = (actions) => {
    actions.forEach(action => {
      switch (action.type) {
        case 'navigate':
          if (navigation && action.screen) {
            setTimeout(() => {
              navigation.navigate(action.screen, action.params || {});
              if (onClose) onClose();
            }, 1000);
          }
          break;
        default:
          console.log('Ação não implementada:', action);
      }
    });
  };

  const handleSuggestionPress = (suggestion) => {
    sendMessage(suggestion);
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const startTypingAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(typingAnimation, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true
        }),
        Animated.timing(typingAnimation, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true
        })
      ])
    ).start();
  };

  const stopTypingAnimation = () => {
    typingAnimation.stopAnimation();
    typingAnimation.setValue(0);
  };

  const clearChat = () => {
    Alert.alert(
      'Limpar Conversa',
      'Deseja limpar todo o histórico da conversa?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpar',
          style: 'destructive',
          onPress: () => {
            chatbotService.clearHistory();
            setMessages([]);
            loadQuickSuggestions();
          }
        }
      ]
    );
  };

  const renderMessage = (message) => {
    const isUser = message.type === 'user';
    const isBot = message.type === 'bot';

    return (
      <View
        key={message.id}
        style={[
          styles.messageContainer,
          isUser ? styles.userMessageContainer : styles.botMessageContainer
        ]}
      >
        {isBot && (
          <View style={[styles.botAvatar, { backgroundColor: theme.primary }]}>
            <Ionicons name="chatbubble-ellipses" size={16} color="white" />
          </View>
        )}
        
        <View
          style={[
            styles.messageBubble,
            isUser
              ? [styles.userMessage, { backgroundColor: theme.primary }]
              : [styles.botMessage, { backgroundColor: theme.surface }]
          ]}
        >
          <Text
            style={[
              styles.messageText,
              {
                color: isUser ? 'white' : theme.text
              }
            ]}
          >
            {message.content}
          </Text>
          
          <Text
            style={[
              styles.messageTime,
              {
                color: isUser ? 'rgba(255,255,255,0.7)' : theme.textSecondary
              }
            ]}
          >
            {message.timestamp.toLocaleTimeString('pt-BR', {
              hour: '2-digit',
              minute: '2-digit'
            })}
          </Text>
        </View>
        
        {isUser && (
          <View style={[styles.userAvatar, { backgroundColor: theme.accent }]}>
            <Ionicons name="person" size={16} color="white" />
          </View>
        )}
      </View>
    );
  };

  const renderTypingIndicator = () => {
    if (!isTyping) return null;

    return (
      <View style={styles.typingContainer}>
        <View style={[styles.botAvatar, { backgroundColor: theme.primary }]}>
          <Ionicons name="chatbubble-ellipses" size={16} color="white" />
        </View>
        
        <View style={[styles.typingBubble, { backgroundColor: theme.surface }]}>
          <View style={styles.typingDots}>
            {[0, 1, 2].map(index => (
              <Animated.View
                key={index}
                style={[
                  styles.typingDot,
                  {
                    backgroundColor: theme.textSecondary,
                    opacity: typingAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.3, 1]
                    }),
                    transform: [{
                      scale: typingAnimation.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.8, 1.2]
                      })
                    }]
                  }
                ]}
              />
            ))}
          </View>
        </View>
      </View>
    );
  };

  const renderSuggestions = () => {
    if (suggestions.length === 0) return null;

    return (
      <View style={styles.suggestionsContainer}>
        <Text style={[styles.suggestionsTitle, { color: theme.textSecondary }]}>
          Sugestões:
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.suggestionsScroll}
        >
          {suggestions.map((suggestion, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.suggestionChip,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border
                }
              ]}
              onPress={() => handleSuggestionPress(suggestion)}
            >
              <Text style={[styles.suggestionText, { color: theme.text }]}>
                {suggestion}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.primary }]}>
        <View style={styles.headerLeft}>
          <View style={styles.botHeaderAvatar}>
            <Ionicons name="chatbubble-ellipses" size={20} color="white" />
          </View>
          <View>
            <Text style={styles.headerTitle}>Assistente IA</Text>
            <Text style={styles.headerSubtitle}>
              {isInitialized ? 'Online' : 'Conectando...'}
            </Text>
          </View>
        </View>
        
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={clearChat}
          >
            <Ionicons name="trash-outline" size={20} color="white" />
          </TouchableOpacity>
          
          {onClose && (
            <TouchableOpacity
              style={styles.headerButton}
              onPress={onClose}
            >
              <Ionicons name="close" size={24} color="white" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Messages */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.map(renderMessage)}
        {renderTypingIndicator()}
      </ScrollView>

      {/* Suggestions */}
      {renderSuggestions()}

      {/* Input */}
      <View style={[styles.inputContainer, { backgroundColor: theme.surface }]}>
        <TextInput
          style={[
            styles.textInput,
            {
              backgroundColor: theme.background,
              color: theme.text,
              borderColor: theme.border
            }
          ]}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Digite sua mensagem..."
          placeholderTextColor={theme.textSecondary}
          multiline
          maxLength={500}
          editable={!isLoading && isInitialized}
          onSubmitEditing={() => sendMessage()}
          blurOnSubmit={false}
        />
        
        <TouchableOpacity
          style={[
            styles.sendButton,
            {
              backgroundColor: theme.primary,
              opacity: (!inputText.trim() || isLoading || !isInitialized) ? 0.5 : 1
            }
          ]}
          onPress={() => sendMessage()}
          disabled={!inputText.trim() || isLoading || !isInitialized}
        >
          <Ionicons
            name={isLoading ? "hourglass" : "send"}
            size={20}
            color="white"
          />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: Platform.OS === 'ios' ? 50 : 12
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  botHeaderAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white'
  },
  headerSubtitle: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)'
  },
  headerRight: {
    flexDirection: 'row'
  },
  headerButton: {
    padding: 8,
    marginLeft: 8
  },
  messagesContainer: {
    flex: 1
  },
  messagesContent: {
    padding: 16,
    paddingBottom: 8
  },
  messageContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    alignItems: 'flex-end'
  },
  userMessageContainer: {
    justifyContent: 'flex-end'
  },
  botMessageContainer: {
    justifyContent: 'flex-start'
  },
  botAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8
  },
  userAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8
  },
  messageBubble: {
    maxWidth: width * 0.75,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20
  },
  userMessage: {
    borderBottomRightRadius: 4
  },
  botMessage: {
    borderBottomLeftRadius: 4
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22
  },
  messageTime: {
    fontSize: 11,
    marginTop: 4,
    textAlign: 'right'
  },
  typingContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 16
  },
  typingBubble: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    borderBottomLeftRadius: 4
  },
  typingDots: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  typingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginHorizontal: 2
  },
  suggestionsContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8
  },
  suggestionsTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8
  },
  suggestionsScroll: {
    flexDirection: 'row'
  },
  suggestionChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    marginRight: 8
  },
  suggestionText: {
    fontSize: 14
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: Platform.OS === 'ios' ? 34 : 12
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginRight: 12,
    maxHeight: 100,
    fontSize: 16
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center'
  }
});

export default ChatbotInterface;