import React from 'react';
import { 
  TouchableOpacity, 
  Text, 
  StyleSheet, 
  ActivityIndicator, 
  View 
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import theme from '../theme';

/**
 * Componente de botão personalizado com suporte a carregamento e ícones
 * 
 * @param {string} label - Texto do botão
 * @param {function} onPress - Função chamada ao pressionar o botão
 * @param {boolean} loading - Se o botão está em estado de carregamento
 * @param {boolean} disabled - Se o botão está desabilitado
 * @param {string} mode - Modo visual ('contained', 'outlined', 'text')
 * @param {string} color - Cor do botão (primary, accent, error, success, etc.)
 * @param {string} icon - Nome do ícone MaterialIcons
 * @param {string} iconPosition - Posição do ícone ('left', 'right')
 * @param {object} style - Estilos adicionais para o botão
 * @param {object} labelStyle - Estilos adicionais para o texto do botão
 * @returns {JSX.Element}
 */
const Button = ({
  label,
  onPress,
  loading = false,
  disabled = false,
  mode = 'contained',
  color = 'primary',
  icon = null,
  iconPosition = 'left',
  style = {},
  labelStyle = {}
}) => {
  // Obter a cor real do tema
  const buttonColor = theme.colors[color] || theme.colors.primary;
  
  // Determinar estilos baseados no modo
  const getButtonStyle = () => {
    switch (mode) {
      case 'outlined':
        return {
          backgroundColor: 'transparent',
          borderWidth: 1,
          borderColor: disabled ? theme.colors.disabled : buttonColor,
        };
      case 'text':
        return {
          backgroundColor: 'transparent',
          borderWidth: 0,
          paddingHorizontal: 8,
        };
      case 'contained':
      default:
        return {
          backgroundColor: disabled ? theme.colors.disabled : buttonColor,
          borderWidth: 0,
        };
    }
  };
  
  // Determinar cor do texto e ícone baseado no modo
  const getContentColor = () => {
    if (disabled) {
      return mode === 'contained' ? '#FFFFFF' : theme.colors.disabled;
    }
    
    switch (mode) {
      case 'outlined':
      case 'text':
        return buttonColor;
      case 'contained':
      default:
        return '#FFFFFF';
    }
  };
  
  const contentColor = getContentColor();
  
  // Renderizar ícone se fornecido
  const renderIcon = () => {
    if (!icon || loading) return null;
    
    return (
      <MaterialIcons 
        name={icon} 
        size={18} 
        color={contentColor}
        style={[
          styles.icon,
          iconPosition === 'right' ? styles.iconRight : styles.iconLeft
        ]} 
      />
    );
  };

  return (
    <TouchableOpacity
      style={[
        styles.button,
        getButtonStyle(),
        style
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.7}
    >
      {loading ? (
        <ActivityIndicator size="small" color={contentColor} />
      ) : (
        <View style={styles.contentContainer}>
          {icon && iconPosition === 'left' && renderIcon()}
          <Text style={[
            styles.label, 
            { color: contentColor },
            labelStyle
          ]}>
            {label}
          </Text>
          {icon && iconPosition === 'right' && renderIcon()}
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: theme.roundness,
    paddingVertical: 12,
    paddingHorizontal: 24,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: 48,
  },
  contentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
  icon: {
    alignSelf: 'center',
  },
  iconLeft: {
    marginRight: 8,
  },
  iconRight: {
    marginLeft: 8,
  }
});

export default Button; 