import React, { useState } from 'react';
import { 
  View, 
  TextInput, 
  Text, 
  StyleSheet, 
  TouchableOpacity 
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import theme from '../theme';

/**
 * Componente de campo de texto personalizado com validação e estados de erro
 * 
 * @param {string} label - Rótulo do campo
 * @param {string} value - Valor atual do campo
 * @param {function} onChangeText - Função chamada ao alterar o texto
 * @param {function} validator - Função de validação para o campo (retorna objeto {valid, message})
 * @param {string} error - Mensagem de erro (se houver)
 * @param {boolean} secureTextEntry - Se o campo deve ocultar o texto (senha)
 * @param {string} placeholder - Texto de placeholder
 * @param {string} keyboardType - Tipo de teclado
 * @param {boolean} multiline - Se o campo deve ter múltiplas linhas
 * @param {number} numberOfLines - Número de linhas para campos multiline
 * @param {boolean} autoCapitalize - Como capitalizar o texto
 * @param {function} onBlur - Função chamada ao perder o foco
 * @param {function} onFocus - Função chamada ao ganhar o foco
 * @param {string} assistiveText - Texto de ajuda adicional
 * @param {string} icon - Nome do ícone MaterialIcons
 * @param {boolean} disabled - Se o campo está desabilitado
 * @param {boolean} required - Se o campo é obrigatório
 * @param {object} style - Estilos adicionais para o campo
 * @returns {JSX.Element}
 */
const TextField = ({
  label,
  value,
  onChangeText,
  validator,
  error,
  secureTextEntry = false,
  placeholder,
  keyboardType = 'default',
  multiline = false,
  numberOfLines = 1,
  autoCapitalize = 'none',
  onBlur,
  onFocus,
  assistiveText,
  icon,
  disabled = false,
  required = false,
  style = {}
}) => {
  const [focused, setFocused] = useState(false);
  const [hidePassword, setHidePassword] = useState(secureTextEntry);
  const [localError, setLocalError] = useState('');
  
  // Combinar erro externo e local
  const errorMessage = error || localError;
  const hasError = !!errorMessage;
  
  // Validar campo
  const validate = (text) => {
    if (validator) {
      const validation = validator(text);
      if (!validation.valid) {
        setLocalError(validation.message);
      } else {
        setLocalError('');
      }
    }
  };
  
  const handleChangeText = (text) => {
    onChangeText(text);
    validate(text);
  };
  
  const handleBlur = (e) => {
    setFocused(false);
    validate(value);
    if (onBlur) onBlur(e);
  };
  
  const handleFocus = (e) => {
    setFocused(true);
    if (onFocus) onFocus(e);
  };
  
  const togglePasswordVisibility = () => {
    setHidePassword(!hidePassword);
  };

  return (
    <View style={[styles.container, style]}>
      {label && (
        <Text style={styles.label}>
          {label}
          {required && <Text style={styles.required}> *</Text>}
        </Text>
      )}
      
      <View style={[
        styles.inputContainer,
        focused && styles.inputContainerFocused,
        hasError && styles.inputContainerError,
        disabled && styles.inputContainerDisabled
      ]}>
        {icon && (
          <MaterialIcons 
            name={icon} 
            size={20}
            color={hasError ? theme.colors.error : (focused ? theme.colors.primary : theme.colors.placeholder)}
            style={styles.icon}
          />
        )}
        
        <TextInput
          style={[
            styles.input,
            multiline && { height: 20 * numberOfLines, textAlignVertical: 'top' }
          ]}
          value={value}
          onChangeText={handleChangeText}
          secureTextEntry={hidePassword}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.placeholder}
          keyboardType={keyboardType}
          multiline={multiline}
          numberOfLines={multiline ? numberOfLines : 1}
          autoCapitalize={autoCapitalize}
          onBlur={handleBlur}
          onFocus={handleFocus}
          editable={!disabled}
        />
        
        {secureTextEntry && (
          <TouchableOpacity onPress={togglePasswordVisibility} style={styles.iconRight}>
            <MaterialIcons
              name={hidePassword ? 'visibility' : 'visibility-off'}
              size={20}
              color={theme.colors.placeholder}
            />
          </TouchableOpacity>
        )}
      </View>
      
      <View style={styles.bottomContainer}>
        {hasError && (
          <Text style={styles.errorText}>{errorMessage}</Text>
        )}
        
        {!hasError && assistiveText && (
          <Text style={styles.assistiveText}>{assistiveText}</Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    marginBottom: 6,
    color: theme.colors.text,
    fontWeight: '500',
  },
  required: {
    color: theme.colors.error,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.placeholder,
    borderRadius: theme.roundness,
    backgroundColor: theme.colors.background,
  },
  inputContainerFocused: {
    borderColor: theme.colors.primary,
  },
  inputContainerError: {
    borderColor: theme.colors.error,
  },
  inputContainerDisabled: {
    backgroundColor: '#F0F0F0',
    borderColor: theme.colors.disabled,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 12,
    fontSize: 16,
    color: theme.colors.text,
  },
  icon: {
    paddingLeft: 12,
  },
  iconRight: {
    padding: 12,
  },
  bottomContainer: {
    minHeight: 20,
    marginTop: 4,
  },
  errorText: {
    color: theme.colors.error,
    fontSize: 12,
  },
  assistiveText: {
    color: theme.colors.placeholder,
    fontSize: 12,
  },
});

export default TextField; 