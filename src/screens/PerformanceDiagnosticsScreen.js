import React, { useEffect } from 'react';
import { View, StyleSheet, SafeAreaView } from 'react-native';
import { Appbar } from 'react-native-paper';
import PerformanceDiagnosticsManager from '../components/PerformanceDiagnosticsManager';
import { usePerformanceDiagnostics } from '../hooks/usePerformanceDiagnostics';

const PerformanceDiagnosticsScreen = ({ navigation }) => {
  const { trackStartupTime } = usePerformanceDiagnostics();
  
  useEffect(() => {
    // Registrar tempo de carregamento desta tela
    const startTime = Date.now();
    trackStartupTime(startTime);
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <Appbar.Header>
        <Appbar.BackAction onPress={() => navigation.goBack()} />
        <Appbar.Content title="Diagnóstico de Performance" />
      </Appbar.Header>
      
      <View style={styles.content}>
        <PerformanceDiagnosticsManager />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    flex: 1,
  },
});

export default PerformanceDiagnosticsScreen; 