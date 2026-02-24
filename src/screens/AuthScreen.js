import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  KeyboardAvoidingView, 
  Platform,
  ScrollView,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../contexts/AuthContext';
import { 
  validateEmail, 
  validatePassword, 
  validateConfirmPassword 
} from '../utils/validationUtils';
import theme from '../theme';

// Componentes personalizados
import TextField from '../components/TextField';
import Button from '../components/Button';
import Feedback from '../components/Feedback';
import useFeedback from '../hooks/useFeedback';

const AuthScreen = ({ navigation }) => {
  const { login, register, forgotPassword, loading } = useAuth();
  const { feedback, showError, showSuccess, hideFeedback } = useFeedback();
  
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Limpa erros quando muda de formulário
  useEffect(() => {
    setErrors({});
  }, [isLogin]);

  const validateForm = () => {
    const newErrors = {};
    
    // Validar email
    const emailValidation = validateEmail(email);
    if (!emailValidation.valid) {
      newErrors.email = emailValidation.message;
    }
    
    // Validar senha
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      newErrors.password = passwordValidation.message;
    }
    
    // Validar confirmação de senha (apenas no registro)
    if (!isLogin) {
      const confirmPasswordValidation = validateConfirmPassword(password, confirmPassword);
      if (!confirmPasswordValidation.valid) {
        newErrors.confirmPassword = confirmPasswordValidation.message;
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAuth = async () => {
    if (isSubmitting) return;
    
    if (!validateForm()) {
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      let result;
      
      if (isLogin) {
        result = await login(email, password);
      } else {
        result = await register(email, password);
      }
      
      if (!result.success) {
        showError(result.error || 'Ocorreu um erro durante a autenticação.');
      } else if (!isLogin) {
        // Mostrar mensagem de sucesso apenas no registro
        showSuccess('Conta criada com sucesso!');
      }
    } catch (err) {
      showError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordReset = async () => {
    const emailValidation = validateEmail(email);
    
    if (!emailValidation.valid) {
      setErrors({ email: emailValidation.message });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const result = await forgotPassword(email);
      
      if (result.success) {
        showSuccess('E-mail de recuperação enviado com sucesso. Verifique sua caixa de entrada.');
      } else {
        showError(result.error || 'Erro ao enviar e-mail de recuperação.');
      }
    } catch (err) {
      showError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleMode = () => {
    setIsLogin(!isLogin);
    setPassword('');
    setConfirmPassword('');
    setErrors({});
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.headerContainer}>
          <Text style={styles.title}>Cozinha Pro</Text>
          <Text style={styles.subtitle}>Controle Inteligente</Text>
        </View>

        <View style={styles.formContainer}>
          <Text style={styles.formTitle}>
            {isLogin ? 'Login' : 'Criar Conta'}
          </Text>

          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="Digite seu email"
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
            validator={validateEmail}
            required
            icon="email"
          />

          <TextField
            label="Senha"
            value={password}
            onChangeText={setPassword}
            placeholder="Digite sua senha"
            secureTextEntry
            error={errors.password}
            validator={validatePassword}
            required
            icon="lock"
            assistiveText={isLogin ? null : "A senha deve ter pelo menos 6 caracteres"}
          />

          {!isLogin && (
            <TextField
              label="Confirmar Senha"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Confirme sua senha"
              secureTextEntry
              error={errors.confirmPassword}
              validator={(text) => validateConfirmPassword(password, text)}
              required
              icon="lock"
            />
          )}

          <Button
            label={isLogin ? 'Entrar' : 'Registrar'}
            onPress={handleAuth}
            loading={isSubmitting || loading}
            disabled={Object.keys(errors).length > 0}
            color="primary"
            style={styles.button}
          />

          {isLogin && (
            <Button
              label="Esqueceu sua senha?"
              onPress={handlePasswordReset}
              disabled={isSubmitting || loading || !!errors.email}
              mode="text"
              color="primary"
              style={styles.forgotButton}
            />
          )}

          <Button
            label={isLogin
                ? 'Não tem uma conta? Registre-se'
                : 'Já tem uma conta? Entrar'}
            onPress={handleToggleMode}
            disabled={isSubmitting || loading}
            mode="text"
            color="primary"
            style={styles.toggleButton}
          />
        </View>
      </ScrollView>
      
      <Feedback
        type={feedback.type}
        message={feedback.message}
        visible={feedback.visible}
        onDismiss={hideFeedback}
        duration={feedback.duration}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: theme.colors.secondary,
  },
  formContainer: {
    backgroundColor: theme.colors.card,
    borderRadius: 10,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 20,
    textAlign: 'center',
  },
  button: {
    marginTop: 8,
  },
  forgotButton: {
    marginTop: 8,
  },
  toggleButton: {
    marginTop: 16,
  },
});

export default AuthScreen; 