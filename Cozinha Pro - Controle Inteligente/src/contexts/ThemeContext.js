import React, { createContext, useContext, useState, useEffect } from 'react';
import { DefaultTheme, DarkTheme as PaperDarkTheme } from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Tema claro personalizado
const LightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#FF6B6B',
    accent: '#4ECDC4',
    background: '#F7F7F7',
    surface: '#FFFFFF',
    text: '#333333',
    error: '#FF5252',
    success: '#4CAF50',
    warning: '#FFC107',
    info: '#2196F3',
    disabled: '#BDBDBD',
    placeholder: '#9E9E9E',
    backdrop: 'rgba(0, 0, 0, 0.5)',
    notification: '#FF6B6B',
    card: '#FFFFFF',
    border: '#E0E0E0',
  },
  roundness: 8,
};

// Tema escuro personalizado
const DarkTheme = {
  ...PaperDarkTheme,
  colors: {
    ...PaperDarkTheme.colors,
    primary: '#FF6B6B',
    accent: '#4ECDC4',
    background: '#121212',
    surface: '#1E1E1E',
    text: '#F5F5F5',
    error: '#FF5252',
    success: '#4CAF50',
    warning: '#FFC107',
    info: '#2196F3',
    disabled: '#757575',
    placeholder: '#9E9E9E',
    backdrop: 'rgba(0, 0, 0, 0.7)',
    notification: '#FF6B6B',
    card: '#1E1E1E',
    border: '#333333',
  },
  roundness: 8,
};

// Chave para armazenar a preferência de tema no AsyncStorage
const THEME_PREFERENCE_KEY = '@theme_preference';

// Criação do contexto
const ThemeContext = createContext({
  theme: LightTheme,
  isDarkTheme: false,
  toggleTheme: () => {},
});

// Provider do contexto
export const ThemeProvider = ({ children }) => {
  const [isDarkTheme, setIsDarkTheme] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Recuperar a preferência do tema no carregamento inicial
  useEffect(() => {
    const loadThemePreference = async () => {
      try {
        const savedThemePreference = await AsyncStorage.getItem(THEME_PREFERENCE_KEY);
        if (savedThemePreference !== null) {
          setIsDarkTheme(savedThemePreference === 'dark');
        }
      } catch (error) {
        console.error('Erro ao carregar preferência de tema:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadThemePreference();
  }, []);

  // Salvar a preferência do tema quando alterada
  useEffect(() => {
    if (!isLoading) {
      const saveThemePreference = async () => {
        try {
          await AsyncStorage.setItem(THEME_PREFERENCE_KEY, isDarkTheme ? 'dark' : 'light');
        } catch (error) {
          console.error('Erro ao salvar preferência de tema:', error);
        }
      };

      saveThemePreference();
    }
  }, [isDarkTheme, isLoading]);

  // Função para alternar entre temas
  const toggleTheme = () => {
    setIsDarkTheme(!isDarkTheme);
  };

  const theme = isDarkTheme ? DarkTheme : LightTheme;

  return (
    <ThemeContext.Provider value={{ theme, isDarkTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

// Hook personalizado para usar o contexto de tema
export const useTheme = () => useContext(ThemeContext);

export default ThemeContext;