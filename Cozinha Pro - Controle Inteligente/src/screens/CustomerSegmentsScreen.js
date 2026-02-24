import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { ActivityIndicator, Text } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import useCustomers from '../hooks/useCustomers';
import useFeedback from '../hooks/useFeedback';
import CustomerSegmentManager from '../components/CustomerSegmentManager';
import Feedback from '../components/Feedback';
import theme from '../theme';

const CustomerSegmentsScreen = () => {
  const navigation = useNavigation();
  const { feedback, hideFeedback } = useFeedback();
  
  const {
    segments,
    customerSegments,
    loading,
    loadingSegments,
    createSegment,
    updateSegment,
    deleteSegment,
    fetchSegments,
    getSegmentStatistics
  } = useCustomers();
  
  // Buscar segmentos ao carregar a tela
  useEffect(() => {
    navigation.setOptions({
      title: 'Gerenciar Segmentos de Clientes'
    });
    
    fetchSegments();
  }, [navigation, fetchSegments]);
  
  // Obter estatísticas para exibição
  const statistics = getSegmentStatistics();
  
  // Criar um novo segmento
  const handleCreateSegment = async (segmentData) => {
    await createSegment(segmentData);
  };
  
  // Atualizar um segmento
  const handleUpdateSegment = async (segmentId, segmentData) => {
    await updateSegment(segmentId, segmentData);
  };
  
  // Excluir um segmento
  const handleDeleteSegment = async (segmentId) => {
    await deleteSegment(segmentId);
  };
  
  // Renderizar tela de carregamento
  if (loading || loadingSegments) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Carregando segmentos...</Text>
      </View>
    );
  }
  
  return (
    <View style={styles.container}>
      <CustomerSegmentManager 
        segments={segments}
        statistics={statistics}
        onCreateSegment={handleCreateSegment}
        onUpdateSegment={handleUpdateSegment}
        onDeleteSegment={handleDeleteSegment}
      />
      
      <Feedback
        type={feedback.type}
        message={feedback.message}
        onDismiss={hideFeedback}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  loadingText: {
    marginTop: 16,
    color: theme.colors.text
  }
});

export default CustomerSegmentsScreen; 