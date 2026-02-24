import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Animated, ActivityIndicator } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import theme from '../theme';

/**
 * Componente para exibir feedback visual ao usuário (sucesso, erro, info, carregamento)
 * 
 * @param {string} type - Tipo de feedback: 'success', 'error', 'info', 'loading'
 * @param {string} message - Mensagem a ser exibida
 * @param {boolean} visible - Se o feedback está visível
 * @param {function} onDismiss - Função chamada ao fechar o feedback
 * @param {number} duration - Duração em ms para feedback automático (0 para manter aberto)
 * @param {object} style - Estilos adicionais
 * @returns {JSX.Element}
 */
const Feedback = ({ 
  type = 'info', 
  message = '', 
  visible = false, 
  onDismiss = () => {}, 
  duration = 3000,
  style = {}
}) => {
  const [opacity] = useState(new Animated.Value(0));
  const [isVisible, setIsVisible] = useState(visible);
  const [timeoutId, setTimeoutId] = useState(null);

  // Gerenciar visibilidade com animações
  useEffect(() => {
    if (visible) {
      setIsVisible(true);
      Animated.timing(opacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();

      // Auto-dismiss após duração especificada
      if (duration > 0 && type !== 'loading') {
        const id = setTimeout(() => {
          dismiss();
        }, duration);
        setTimeoutId(id);
      }
    } else {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => {
        setIsVisible(false);
      });

      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    }

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [visible]);

  const dismiss = () => {
    Animated.timing(opacity, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setIsVisible(false);
      onDismiss();
    });
  };

  // Não renderizar se não estiver visível
  if (!isVisible) {
    return null;
  }

  // Obter ícone e cor baseados no tipo
  const getIconAndColor = () => {
    switch (type) {
      case 'success':
        return { icon: 'check-circle', color: theme.colors.success };
      case 'error':
        return { icon: 'error', color: theme.colors.error };
      case 'info':
        return { icon: 'info', color: theme.colors.info };
      case 'loading':
        return { icon: null, color: theme.colors.primary };
      default:
        return { icon: 'info', color: theme.colors.info };
    }
  };

  const { icon, color } = getIconAndColor();

  return (
    <Animated.View 
      style={[
        styles.container, 
        { backgroundColor: color, opacity }, 
        style
      ]}
    >
      <View style={styles.content}>
        {type === 'loading' ? (
          <ActivityIndicator size="small" color="#fff" style={styles.icon} />
        ) : (
          <MaterialIcons name={icon} size={24} color="#fff" style={styles.icon} />
        )}
        <Text style={styles.message}>{message}</Text>
      </View>
      
      {type !== 'loading' && (
        <TouchableOpacity style={styles.dismissButton} onPress={dismiss}>
          <MaterialIcons name="close" size={20} color="#fff" />
        </TouchableOpacity>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
    zIndex: 1000,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginRight: 12,
  },
  message: {
    flex: 1,
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  dismissButton: {
    marginLeft: 8,
    padding: 4,
  },
});

export default Feedback; 