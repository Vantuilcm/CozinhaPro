import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { 
  Card, 
  Title, 
  Paragraph, 
  Text, 
  Button, 
  Searchbar, 
  Chip, 
  Dialog, 
  Portal, 
  TextInput,
  FAB,
  ActivityIndicator,
  IconButton,
  SegmentedButtons,
  Divider,
  DataTable
} from 'react-native-paper';
import { AntDesign } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';
import useCustomerFeedback from '../hooks/useCustomerFeedback';
import useFeedback from '../hooks/useFeedback';
import useInventory from '../hooks/useInventory';
import Feedback from '../components/Feedback';
import theme from '../theme';
import FeedbackCard from '../components/FeedbackCard';
import FeedbackStatisticsCard from '../components/FeedbackStatisticsCard';
import FeedbackForm from '../components/FeedbackForm';

const CustomerFeedbackScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const params = route.params || {};
  const { customerId, customerName, fromCustomerScreen } = params;

  const { feedback, hideFeedback } = useFeedback();
  const {
    feedbacks,
    loading,
    refreshing,
    searchQuery,
    setSearchQuery,
    refreshFeedbacks,
    addFeedback,
    replyToFeedback,
    deleteFeedback,
    getFilteredFeedbacks,
    getCustomerFeedbacks,
    getFeedbackStatistics,
    formatDateTime
  } = useCustomerFeedback();

  // Estados locais
  const [replyDialogVisible, setReplyDialogVisible] = useState(false);
  const [currentFeedback, setCurrentFeedback] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [feedbackToDelete, setFeedbackToDelete] = useState(null);
  const [isCustomerFiltered, setIsCustomerFiltered] = useState(false);
  const [feedbackFormVisible, setFeedbackFormVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Buscar produtos para o formulário de feedback
  const { products, getProducts } = useInventory();
  const [availableProducts, setAvailableProducts] = useState([]);
  
  // Carregar produtos para o formulário
  useEffect(() => {
    const fetchProducts = async () => {
      const productList = await getProducts();
      setAvailableProducts(productList || []);
    };
    
    if (feedbackFormVisible) {
      fetchProducts();
    }
  }, [feedbackFormVisible, getProducts]);

  // Configurar título da tela ao carregar
  useEffect(() => {
    if (fromCustomerScreen && customerName) {
      navigation.setOptions({
        title: `Feedbacks de ${customerName}`
      });
      setIsCustomerFiltered(true);
    }
  }, [navigation, customerName, fromCustomerScreen]);

  // Filtrar feedbacks por status e/ou cliente
  const getFilteredFeedbacksByTab = () => {
    // Se estamos filtrando por cliente específico
    let filtered = isCustomerFiltered && customerId 
      ? getCustomerFeedbacks(customerId)
      : getFilteredFeedbacks();
    
    // Adicionar filtro por status
    if (activeTab === 'pending') {
      return filtered.filter(f => f.status === 'pending');
    } else if (activeTab === 'replied') {
      return filtered.filter(f => f.status === 'replied');
    }
    
    return filtered;
  };

  // Abrir diálogo de resposta
  const openReplyDialog = (feedback) => {
    setCurrentFeedback(feedback);
    setReplyText(feedback.reply || '');
    setReplyDialogVisible(true);
  };

  // Enviar resposta
  const handleReply = async () => {
    if (currentFeedback && replyText.trim()) {
      const success = await replyToFeedback(currentFeedback.id, replyText);
      if (success) {
        setReplyDialogVisible(false);
        setReplyText('');
      }
    }
  };

  // Confirmar exclusão
  const confirmDelete = (feedback) => {
    setFeedbackToDelete(feedback);
    setDeleteDialogVisible(true);
  };

  // Excluir feedback
  const handleDelete = async () => {
    if (feedbackToDelete) {
      const success = await deleteFeedback(feedbackToDelete.id);
      if (success) {
        setDeleteDialogVisible(false);
        setFeedbackToDelete(null);
      }
    }
  };

  // Obter cores por tipo
  const getTypeColor = (type) => {
    switch (type) {
      case 'product': return theme.colors.primary;
      case 'service': return theme.colors.accent;
      case 'general': return theme.colors.info;
      default: return theme.colors.placeholder;
    }
  };

  // Obter texto por tipo
  const getTypeText = (type) => {
    switch (type) {
      case 'product': return 'Produto';
      case 'service': return 'Serviço';
      case 'general': return 'Geral';
      default: return 'Outro';
    }
  };

  // Renderizar estrelas de avaliação
  const renderRatingStars = (rating) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <AntDesign 
          key={i}
          name={i <= rating ? "star" : "staro"} 
          size={16} 
          color={i <= rating ? "#FFD700" : "#BDBDBD"} 
          style={{marginRight: 2}}
        />
      );
    }
    return <View style={styles.ratingContainer}>{stars}</View>;
  };

  // Dados das estatísticas (baseado no filtro atual)
  const statistics = isCustomerFiltered && customerId
    ? getFeedbackStatistics(getCustomerFeedbacks(customerId))
    : getFeedbackStatistics();

  // Limpar filtro de cliente
  const clearCustomerFilter = () => {
    setIsCustomerFiltered(false);
    navigation.setOptions({
      title: 'Feedback de Clientes'
    });
  };

  // Enviar novo feedback
  const handleSubmitFeedback = async (feedbackData) => {
    setIsSubmitting(true);
    try {
      await addFeedback(feedbackData);
      setFeedbackFormVisible(false);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Cancelar envio de feedback
  const handleCancelFeedback = () => {
    setFeedbackFormVisible(false);
  };
  
  // Obter cliente atual (quando filtrado)
  const getCurrentCustomer = () => {
    if (isCustomerFiltered && customerId && customerName) {
      return { id: customerId, name: customerName };
    }
    return null;
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Carregando feedbacks...</Text>
        </View>
      ) : (
        <>
          <Searchbar
            placeholder="Buscar feedbacks..."
            onChangeText={setSearchQuery}
            value={searchQuery}
            style={styles.searchBar}
          />

          {isCustomerFiltered && customerName && (
            <View style={styles.filterContainer}>
              <Chip 
                mode="outlined"
                icon="account" 
                onClose={clearCustomerFilter}
                style={styles.filterChip}
              >
                Cliente: {customerName}
              </Chip>
              {fromCustomerScreen && (
                <Button 
                  mode="text"
                  icon="arrow-left" 
                  onPress={() => navigation.goBack()}
                  style={styles.backButton}
                >
                  Voltar
                </Button>
              )}
            </View>
          )}

          <SegmentedButtons
            value={activeTab}
            onValueChange={setActiveTab}
            buttons={[
              { value: 'all', label: `Todos (${statistics.totalCount})` },
              { value: 'pending', label: `Pendentes (${statistics.pendingCount})` },
              { value: 'replied', label: `Respondidos (${statistics.repliedCount})` }
            ]}
            style={styles.tabButtons}
          />

          {feedbackFormVisible ? (
            <FeedbackForm 
              customer={getCurrentCustomer()}
              products={availableProducts}
              onSubmit={handleSubmitFeedback}
              onCancel={handleCancelFeedback}
              isLoading={isSubmitting}
            />
          ) : (
            <ScrollView
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={refreshFeedbacks}
                  colors={[theme.colors.primary]}
                />
              }
            >
              <FeedbackStatisticsCard statistics={statistics} />

              <View style={styles.cardContainer}>
                {getFilteredFeedbacksByTab().map((feedback) => (
                  <FeedbackCard
                    key={feedback.id}
                    feedback={feedback}
                    onReply={() => openReplyDialog(feedback)}
                    onDelete={() => confirmDelete(feedback)}
                    formatDateTime={formatDateTime}
                    getTypeColor={getTypeColor}
                    getTypeText={getTypeText}
                    renderRatingStars={renderRatingStars}
                  />
                ))}

                {getFilteredFeedbacksByTab().length === 0 && (
                  <Card style={styles.emptyCard}>
                    <Card.Content>
                      <Text style={styles.emptyText}>
                        Nenhum feedback encontrado.
                      </Text>
                    </Card.Content>
                  </Card>
                )}
              </View>
            </ScrollView>
          )}

          <FAB
            style={styles.fab}
            icon={feedbackFormVisible ? "close" : "plus"}
            onPress={() => setFeedbackFormVisible(!feedbackFormVisible)}
            label={feedbackFormVisible ? "Cancelar" : "Novo Feedback"}
            extended
          />
          
          <Portal>
            {/* Dialog para responder feedback */}
            <Dialog visible={replyDialogVisible} onDismiss={() => setReplyDialogVisible(false)}>
              <Dialog.Title>Responder Feedback</Dialog.Title>
              <Dialog.Content>
                {currentFeedback && (
                  <>
                    <Text style={styles.dialogCustomerName}>
                      Cliente: {currentFeedback.customerName}
                    </Text>
                    <Text style={styles.dialogRating}>
                      Avaliação: {currentFeedback.rating}/5
                    </Text>
                    <Text style={styles.dialogComment}>
                      "{currentFeedback.comment}"
                    </Text>
                    <TextInput
                      mode="outlined"
                      label="Sua resposta"
                      value={replyText}
                      onChangeText={setReplyText}
                      multiline
                      numberOfLines={4}
                      style={styles.replyInput}
                    />
                  </>
                )}
              </Dialog.Content>
              <Dialog.Actions>
                <Button onPress={() => setReplyDialogVisible(false)}>Cancelar</Button>
                <Button onPress={handleReply} disabled={!replyText.trim()}>Responder</Button>
              </Dialog.Actions>
            </Dialog>

            {/* Dialog para confirmar exclusão */}
            <Dialog visible={deleteDialogVisible} onDismiss={() => setDeleteDialogVisible(false)}>
              <Dialog.Title>Confirmar Exclusão</Dialog.Title>
              <Dialog.Content>
                <Text>
                  Tem certeza que deseja excluir este feedback? Esta ação não pode ser desfeita.
                </Text>
              </Dialog.Content>
              <Dialog.Actions>
                <Button onPress={() => setDeleteDialogVisible(false)}>Cancelar</Button>
                <Button onPress={handleDelete} color={theme.colors.error}>Excluir</Button>
              </Dialog.Actions>
            </Dialog>
          </Portal>

          {feedback && (
            <Feedback 
              message={feedback.message} 
              type={feedback.type} 
              onDismiss={hideFeedback} 
            />
          )}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    color: theme.colors.text,
  },
  searchBar: {
    margin: 16,
    elevation: 2,
  },
  filterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 16,
  },
  filterChip: {
    marginRight: 8,
  },
  backButton: {
    marginLeft: 'auto',
  },
  tabButtons: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  cardContainer: {
    paddingHorizontal: 16,
    paddingBottom: 80,
  },
  emptyCard: {
    marginVertical: 8,
    elevation: 2,
  },
  emptyCardContent: {
    alignItems: 'center',
    padding: 24,
  },
  emptyTitle: {
    marginTop: 16,
    fontWeight: 'bold',
  },
  emptyText: {
    textAlign: 'center',
    color: theme.colors.placeholder,
  },
  dialogCustomerName: {
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 8,
  },
  dialogRating: {
    marginBottom: 8,
  },
  dialogComment: {
    fontStyle: 'italic',
    marginBottom: 16,
  },
  replyInput: {
    marginVertical: 8,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.primary,
  },
});

export default CustomerFeedbackScreen; 