import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Switch, Text, useTheme as usePaperTheme } from 'react-native-paper';
import { useTheme } from '../contexts/ThemeContext';

const ThemeToggle = () => {
  const { isDarkTheme, toggleTheme } = useTheme();
  const paperTheme = usePaperTheme();

  return (
    <View style={[styles.container, { backgroundColor: paperTheme.colors.surface }]}>
      <Text style={[styles.text, { color: paperTheme.colors.text }]}>
        {isDarkTheme ? 'Tema Escuro' : 'Tema Claro'}
      </Text>
      <Switch
        value={isDarkTheme}
        onValueChange={toggleTheme}
        color={paperTheme.colors.primary}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginHorizontal: 16,
    marginVertical: 8,
    elevation: 2,
  },
  text: {
    fontSize: 16,
  },
});

export default ThemeToggle; 