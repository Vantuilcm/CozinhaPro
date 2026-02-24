import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl } from 'react-native';import { Card, Title, Paragraph, Button, TextInput, Text, DataTable, FAB, Dialog, Portal, IconButton, Chip, Searchbar, Avatar, ProgressBar, Surface, Divider, SegmentedButtons } from 'react-native-paper';import theme from '../theme';import useCustomers from '../hooks/useCustomers';import useFeedback from '../hooks/useFeedback';import useCustomerFeedback from '../hooks/useCustomerFeedback';import Feedback from '../components/Feedback';import LoyaltyCard from '../components/LoyaltyCard';import PurchaseHistoryComponent from '../components/PurchaseHistoryComponent';import { useNavigation } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';
import useCustomerFeedback from '../hooks/useCustomerFeedback';
import CustomerSegmentManager from '../components/CustomerSegmentManager';

const CustomersScreen = () => {
  const navigation = useNavigation();
  const { feedback, hideFeedback } = useFeedback();
  const {
    customers,
    segments,
    customerSegments,
    loading,
    refreshing,
    loadingHistory,
    loadingSegments,
    searchQuery,
    setSearchQuery,
    selectedSegment,
    setSelectedSegment,
    loyaltyLevels,
    refreshCustomers,
    addCustomer,
    updateCustomer,
    removeCustomer,
    addLoyaltyPoints,
    useLoyaltyPoints,
    getCustomerLoyaltyInfo,
    getLoyaltyStatistics,
    getFilteredCustomers,
    formatDate,
    getCustomerPurchaseHistory,
    getCustomerPurchaseStats,
    clearPurchaseHistory,
    getCustomerSegments,
    addCustomerToSegment,
    removeCustomerFromSegment,
    getSegmentStatistics
  } = useCustomers();
  
  const { getCustomerFeedbacks } = useCustomerFeedback();
  
  // Dialog visibility states
  const [dialogVisible, setDialogVisible] = useState(false);
  const [editDialogVisible, setEditDialogVisible] = useState(false);
  const [detailsDialogVisible, setDetailsDialogVisible] = useState(false);
  const [loyaltyDialogVisible, setLoyaltyDialogVisible] = useState(false);
  const [rewardDialogVisible, setRewardDialogVisible] = useState(false);
  const [currentCustomer, setCurrentCustomer] = useState(null);
  const [activeDetailTab, setActiveDetailTab] = useState('info');
  
  // Estado para novos pontos ou recompensas
  const [pointsToAdd, setPointsToAdd] = useState('');
  const [pointsToUse, setPointsToUse] = useState('');
  const [rewardDescription, setRewardDescription] = useState('');
  
  // State for new customer
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    notes: '',
    lastPurchase: new Date().toISOString().split('T')[0],
    totalPurchases: 0
  });
  
  // Navigate to customer feedback screen with customer id
  const navigateToCustomerFeedback = (customerId, customerName) => {
    setDetailsDialogVisible(false);
    navigation.navigate('CustomerFeedback', { 
      customerId, 
      customerName,
      fromCustomerScreen: true 
    });
  };
  
  // Get initials for avatar
  const getInitials = (name) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };
  
  // Edit customer
  const startEditCustomer = (customer) => {
    setCurrentCustomer(customer);
    setEditDialogVisible(true);
  };
  
  const saveEditCustomer = () => {
    if (currentCustomer) {
      updateCustomer(currentCustomer.id, currentCustomer);
      setEditDialogVisible(false);
      setCurrentCustomer(null);
    }
  };
  
  // View customer details
  const viewCustomerDetails = (customer) => {
    setCurrentCustomer(customer);
    setDetailsDialogVisible(true);
  };
  
  // Open loyalty dialog
  const openLoyaltyDialog = (customer) => {
    setCurrentCustomer(customer);
    setPointsToAdd('');
    setLoyaltyDialogVisible(true);
  };
  
  // Open reward dialog
  const openRewardDialog = (customer) => {
    setCurrentCustomer(customer);
    setPointsToUse('');
    setRewardDescription('');
    setRewardDialogVisible(true);
  };
  
  // Add loyalty points
  const handleAddLoyaltyPoints = () => {
    if (currentCustomer && pointsToAdd) {
      addLoyaltyPoints(currentCustomer.id, parseInt(pointsToAdd, 10));
      setLoyaltyDialogVisible(false);
    }
  };
  
  // Use loyalty points (redeem reward)
  const handleUseLoyaltyPoints = () => {
    if (currentCustomer && pointsToUse && rewardDescription) {
      useLoyaltyPoints(currentCustomer.id, parseInt(pointsToUse, 10));
      setRewardDialogVisible(false);
    }
  };
  
  // Handle new customer form submission
  const handleAddCustomer = () => {
    if (newCustomer.name && newCustomer.phone) {
      addCustomer(newCustomer);
      setNewCustomer({
        name: '',
        phone: '',
        email: '',
        address: '',
        notes: '',
        lastPurchase: new Date().toISOString().split('T')[0],
        totalPurchases: 0
      });
      setDialogVisible(false);
    }
  };
  
  // Get loyalty statistics for display
  const loyaltyStats = getLoyaltyStatistics();
  
  // Get color for a loyalty level
  const getLevelColor = (levelId) => {
    const level = loyaltyLevels.find(l => l.id === levelId);
    return level ? level.color : '#777777';
  };
  
  // Formatar valor monetário
  const formatCurrency = (value) => {
    return `R$ ${parseFloat(value).toFixed(2)}`;
  };
  
  // Abrir tela de gerenciar segmentos
  const navigateToSegments = () => {
    navigation.navigate('CustomerSegments');
  };
  
  return (
    <View style={styles.container}>
      <Searchbar
        placeholder="Buscar cliente por nome, telefone ou email"
        onChangeText={setSearchQuery}
        value={searchQuery}
        style={styles.searchBar}
      />
      
      {/* Filtro de segmentos */}
      {segments.length > 0 && (
        <View style={styles.segmentFilterContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Chip
              mode={selectedSegment === null ? "flat" : "outlined"}
              selected={selectedSegment === null}
              onPress={() => setSelectedSegment(null)}
              style={styles.segmentFilterChip}
            >
              Todos
            </Chip>
            
            {segments.map(segment => (
              <Chip
                key={segment.id}
                mode={selectedSegment === segment.id ? "flat" : "outlined"}
                selected={selectedSegment === segment.id}
                onPress={() => setSelectedSegment(segment.id)}
                style={[
                  styles.segmentFilterChip,
                  selectedSegment === segment.id && { backgroundColor: segment.color + '20' }
                ]}
                textStyle={selectedSegment === segment.id ? { color: segment.color } : {}}
              >
                {segment.name}
              </Chip>
            ))}
            
            <Chip
              icon="cog"
              mode="outlined"
              onPress={navigateToSegments}
              style={styles.segmentFilterChip}
            >
              Gerenciar
            </Chip>
          </ScrollView>
        </View>
      )}
      
      <ScrollView
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={refreshCustomers}
            colors={[theme.colors.primary]} 
          />
        }
      >
        <Card style={styles.statsCard}>
          <Card.Content>
            <Title style={styles.cardTitle}>Estatísticas de Clientes</Title>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{loyaltyStats.totalCustomers}</Text>
                <Text style={styles.statLabel}>Total de Clientes</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>
                  {Math.round(loyaltyStats.totalPoints)}
                </Text>
                <Text style={styles.statLabel}>Pontos Totais</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>
                  {Math.round(loyaltyStats.averagePoints)}
                </Text>
                <Text style={styles.statLabel}>Média de Pontos</Text>
              </View>
            </View>
            
            <Title style={[styles.cardTitle, { marginTop: 16 }]}>Distribuição de Níveis</Title>
            <View style={styles.levelDistribution}>
              {loyaltyLevels.map((level) => {
                const count = loyaltyStats.loyaltyDistribution[level.id] || 0;
                const percentage = loyaltyStats.totalCustomers > 0 
                  ? Math.round((count / loyaltyStats.totalCustomers) * 100) 
                  : 0;
                  
                return (
                  <View key={level.id} style={styles.levelItem}>
                    <View style={styles.levelHeader}>
                      <Text style={styles.levelName}>{level.name}</Text>
                      <Text style={styles.levelPercentage}>{percentage}%</Text>
                    </View>
                    <ProgressBar
                      progress={percentage / 100}
                      color={level.color}
                      style={styles.levelProgress}
                    />
                  </View>
                );
              })}
            </View>
          </Card.Content>
        </Card>
        
        {getFilteredCustomers().length === 0 ? (
          <Card style={styles.card}>
            <Card.Content>
              <Paragraph style={styles.emptyText}>Nenhum cliente encontrado</Paragraph>
            </Card.Content>
          </Card>
        ) : (
          getFilteredCustomers().map(customer => (
            <Card 
              key={customer.id} 
              style={styles.customerCard}
              onPress={() => viewCustomerDetails(customer)}
            >
              <Card.Content>
                <View style={styles.customerHeader}>
                  <Avatar.Text 
                    size={40} 
                    label={getInitials(customer.name)} 
                    style={styles.avatar}
                    color="white"
                    backgroundColor={getLevelColor(customer.loyaltyLevel)}
                  />
                  <View style={styles.customerInfo}>
                    <Title style={styles.customerName}>{customer.name}</Title>
                    <Text style={styles.customerContact}>{customer.phone}</Text>
                  </View>
                  <View style={styles.actionButtons}>
                    <IconButton
                      icon="pencil"
                      size={20}
                      onPress={(e) => {
                        e.stopPropagation();
                        startEditCustomer(customer);
                      }}
                    />
                    <IconButton
                      icon="delete"
                      size={20}
                      onPress={(e) => {
                        e.stopPropagation();
                        removeCustomer(customer.id);
                      }}
                    />
                  </View>
                </View>
                <View style={styles.customerDetails}>
                  <View style={styles.detailRow}>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>Última Compra:</Text>
                      <Text style={styles.detailValue}>{formatDate(customer.lastPurchase)}</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>Total de Compras:</Text>
                      <Text style={styles.detailValue}>{customer.totalPurchases}</Text>
                    </View>
                  </View>
                  <View style={styles.loyaltyRow}>
                    <Chip 
                      style={[styles.loyaltyChip, { backgroundColor: getLevelColor(customer.loyaltyLevel) + '20' }]} 
                      textStyle={{ color: getLevelColor(customer.loyaltyLevel) }}
                    >
                      {loyaltyLevels.find(l => l.id === customer.loyaltyLevel)?.name || 'Bronze'}
                    </Chip>
                    <Text style={styles.loyaltyPoints}>
                      {customer.loyaltyPoints || 0} pontos
                    </Text>
                  </View>
                </View>
              </Card.Content>
            </Card>
          ))
        )}
      </ScrollView>
      
      <FAB
        style={styles.fab}
        icon="plus"
        onPress={() => setDialogVisible(true)}
        color="white"
      />
      
      {/* Add Customer Dialog */}
      <Portal>
        <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)}>
          <Dialog.Title>Adicionar Cliente</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Nome"
              value={newCustomer.name}
              onChangeText={(text) => setNewCustomer({...newCustomer, name: text})}
              style={styles.dialogInput}
              mode="outlined"
            />
            <TextInput
              label="Telefone"
              value={newCustomer.phone}
              onChangeText={(text) => setNewCustomer({...newCustomer, phone: text})}
              style={styles.dialogInput}
              mode="outlined"
              keyboardType="phone-pad"
            />
            <TextInput
              label="Email"
              value={newCustomer.email}
              onChangeText={(text) => setNewCustomer({...newCustomer, email: text})}
              style={styles.dialogInput}
              mode="outlined"
              keyboardType="email-address"
            />
            <TextInput
              label="Endereço"
              value={newCustomer.address}
              onChangeText={(text) => setNewCustomer({...newCustomer, address: text})}
              style={styles.dialogInput}
              mode="outlined"
            />
            <TextInput
              label="Observações"
              value={newCustomer.notes}
              onChangeText={(text) => setNewCustomer({...newCustomer, notes: text})}
              style={styles.dialogInput}
              mode="outlined"
              multiline
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)}>Cancelar</Button>
            <Button onPress={handleAddCustomer}>Adicionar</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      {/* Edit Customer Dialog */}
      <Portal>
        <Dialog visible={editDialogVisible} onDismiss={() => setEditDialogVisible(false)}>
          <Dialog.Title>Editar Cliente</Dialog.Title>
          <Dialog.Content>
            {currentCustomer && (
              <>
                <TextInput
                  label="Nome"
                  value={currentCustomer.name}
                  onChangeText={(text) => setCurrentCustomer({...currentCustomer, name: text})}
                  style={styles.dialogInput}
                  mode="outlined"
                />
                <TextInput
                  label="Telefone"
                  value={currentCustomer.phone}
                  onChangeText={(text) => setCurrentCustomer({...currentCustomer, phone: text})}
                  style={styles.dialogInput}
                  mode="outlined"
                  keyboardType="phone-pad"
                />
                <TextInput
                  label="Email"
                  value={currentCustomer.email}
                  onChangeText={(text) => setCurrentCustomer({...currentCustomer, email: text})}
                  style={styles.dialogInput}
                  mode="outlined"
                  keyboardType="email-address"
                />
                <TextInput
                  label="Endereço"
                  value={currentCustomer.address}
                  onChangeText={(text) => setCurrentCustomer({...currentCustomer, address: text})}
                  style={styles.dialogInput}
                  mode="outlined"
                />
                <TextInput
                  label="Observações"
                  value={currentCustomer.notes}
                  onChangeText={(text) => setCurrentCustomer({...currentCustomer, notes: text})}
                  style={styles.dialogInput}
                  mode="outlined"
                  multiline
                />
                <TextInput
                  label="Última Compra (AAAA-MM-DD)"
                  value={currentCustomer.lastPurchase}
                  onChangeText={(text) => setCurrentCustomer({...currentCustomer, lastPurchase: text})}
                  style={styles.dialogInput}
                  mode="outlined"
                />
                <TextInput
                  label="Total de Compras"
                  value={currentCustomer.totalPurchases.toString()}
                  onChangeText={(text) => setCurrentCustomer({...currentCustomer, totalPurchases: parseInt(text) || 0})}
                  style={styles.dialogInput}
                  mode="outlined"
                  keyboardType="numeric"
                />
              </>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setEditDialogVisible(false)}>Cancelar</Button>
            <Button onPress={saveEditCustomer}>Salvar</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      {/* Customer Details Dialog */}
      <Portal>
        <Dialog 
          visible={detailsDialogVisible} 
          onDismiss={() => setDetailsDialogVisible(false)}
          style={styles.detailsDialog}
        >
          <Dialog.Title>Detalhes do Cliente</Dialog.Title>
          <Dialog.Content>
            {currentCustomer && (
              <>
                <SegmentedButtons
                  value={activeDetailTab}
                  onValueChange={setActiveDetailTab}
                  buttons={[
                    { value: 'info', label: 'Informações' },
                    { value: 'loyalty', label: 'Fidelidade' },
                    { value: 'history', label: 'Histórico' },
                    { value: 'segments', label: 'Segmentos' },
                    { value: 'feedback', label: 'Feedback' },
                  ]}
                  style={styles.detailTabs}
                />
                
                {/* Informações */}
                {activeDetailTab === 'info' && (
                  <View style={styles.detailsContainer}>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailsLabel}>Telefone:</Text>
                      <Text style={styles.detailsValue}>{currentCustomer.phone}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailsLabel}>Email:</Text>
                      <Text style={styles.detailsValue}>{currentCustomer.email}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailsLabel}>Endereço:</Text>
                      <Text style={styles.detailsValue}>{currentCustomer.address}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailsLabel}>Última Compra:</Text>
                      <Text style={styles.detailsValue}>{formatDate(currentCustomer.lastPurchase)}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailsLabel}>Total de Compras:</Text>
                      <Text style={styles.detailsValue}>{currentCustomer.totalPurchases}</Text>
                    </View>
                    
                    <View style={styles.notesSection}>
                      <Text style={styles.notesLabel}>Observações:</Text>
                      <Text style={styles.notesText}>{currentCustomer.notes}</Text>
                    </View>
                  </View>
                )}
                
                {/* Fidelidade */}
                {activeDetailTab === 'loyalty' && (
                  <View style={styles.detailsContainer}>
                    {/* Cartão de Fidelidade */}
                    <LoyaltyCard 
                      loyaltyInfo={getCustomerLoyaltyInfo(currentCustomer.id)} 
                      customerName={currentCustomer.name}
                    />
                    
                    <View style={styles.loyaltyActions}>
                      <Button 
                        mode="contained" 
                        icon="star-plus-outline" 
                        onPress={() => {
                          setDetailsDialogVisible(false);
                          openLoyaltyDialog(currentCustomer);
                        }}
                        style={styles.loyaltyButton}
                      >
                        Adicionar Pontos
                      </Button>
                      <Button 
                        mode="contained" 
                        icon="gift-outline" 
                        onPress={() => {
                          setDetailsDialogVisible(false);
                          openRewardDialog(currentCustomer);
                        }}
                        style={styles.loyaltyButton}
                      >
                        Resgatar Recompensa
                      </Button>
                    </View>
                  </View>
                )}
                
                {/* Histórico de Compras */}
                {activeDetailTab === 'history' && (
                  <View style={styles.historyContainer}>
                    <PurchaseHistoryComponent
                      customerId={currentCustomer.id}
                      customerName={currentCustomer.name}
                      getCustomerPurchaseHistory={getCustomerPurchaseHistory}
                      getCustomerPurchaseStats={getCustomerPurchaseStats}
                      loadingHistory={loadingHistory}
                      formatCurrency={formatCurrency}
                      formatDate={formatDate}
                    />
                  </View>
                )}
                
                {/* Segmentos */}
                {activeDetailTab === 'segments' && (
                  <View style={styles.segmentsContainer}>
                    <CustomerSegmentManager
                      segments={segments}
                      customer={currentCustomer}
                      customerSegments={getCustomerSegments(currentCustomer.id)}
                      onAddCustomerToSegment={addCustomerToSegment}
                      onRemoveCustomerFromSegment={removeCustomerFromSegment}
                      loading={loadingSegments}
                    />
                  </View>
                )}
                
                {/* Feedback */}
                {activeDetailTab === 'feedback' && (
                  <View style={styles.feedbackContainer}>
                    <Surface style={styles.feedbackStats}>
                      {getCustomerFeedbacks(currentCustomer.id).length > 0 ? (
                        <>
                          <View style={styles.feedbackStatsItem}>
                            <Text style={styles.feedbackStatsValue}>
                              {getCustomerFeedbacks(currentCustomer.id).length}
                            </Text>
                            <Text style={styles.feedbackStatsLabel}>
                              Avaliações
                            </Text>
                          </View>
                          <View style={styles.feedbackStatsItem}>
                            <Text style={styles.feedbackStatsValue}>
                              {getCustomerFeedbacks(currentCustomer.id)
                                .reduce((sum, f) => sum + f.rating, 0) / 
                                getCustomerFeedbacks(currentCustomer.id).length
                                .toFixed(1)}
                            </Text>
                            <Text style={styles.feedbackStatsLabel}>
                              Média
                            </Text>
                          </View>
                          <View style={styles.feedbackStatsItem}>
                            <Text style={styles.feedbackStatsValue}>
                              {getCustomerFeedbacks(currentCustomer.id)
                                .filter(f => f.status === 'pending').length}
                            </Text>
                            <Text style={styles.feedbackStatsLabel}>
                              Pendentes
                            </Text>
                          </View>
                        </>
                      ) : (
                        <Text style={styles.noFeedbackText}>
                          Não há feedbacks deste cliente ainda.
                        </Text>
                      )}
                    </Surface>
                    
                    <Button 
                      mode="contained" 
                      icon="message-text" 
                      onPress={() => navigateToCustomerFeedback(currentCustomer.id, currentCustomer.name)}
                      style={styles.viewFeedbackButton}
                    >
                      {getCustomerFeedbacks(currentCustomer.id).length > 0 
                        ? "Ver Todos os Feedbacks" 
                        : "Adicionar Feedback"}
                    </Button>
                  </View>
                )}
              </>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDetailsDialogVisible(false)}>Fechar</Button>
            <Button 
              onPress={() => {
                setDetailsDialogVisible(false);
                startEditCustomer(currentCustomer);
              }}
            >
              Editar
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      {/* Loyalty Points Dialog */}
      <Portal>
        <Dialog visible={loyaltyDialogVisible} onDismiss={() => setLoyaltyDialogVisible(false)}>
          <Dialog.Title>Adicionar Pontos de Fidelidade</Dialog.Title>
          <Dialog.Content>
            {currentCustomer && (
              <>
                <Text style={styles.loyaltyDialogText}>
                  Cliente: <Text style={styles.loyaltyDialogHighlight}>{currentCustomer.name}</Text>
                </Text>
                <Text style={styles.loyaltyDialogText}>
                  Pontos Atuais: <Text style={styles.loyaltyDialogHighlight}>{currentCustomer.loyaltyPoints || 0}</Text>
                </Text>
                <TextInput
                  label="Pontos a Adicionar"
                  value={pointsToAdd}
                  onChangeText={setPointsToAdd}
                  style={styles.dialogInput}
                  mode="outlined"
                  keyboardType="numeric"
                />
              </>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setLoyaltyDialogVisible(false)}>Cancelar</Button>
            <Button onPress={handleAddLoyaltyPoints}>Adicionar</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      {/* Redeem Reward Dialog */}
      <Portal>
        <Dialog visible={rewardDialogVisible} onDismiss={() => setRewardDialogVisible(false)}>
          <Dialog.Title>Resgatar Recompensa</Dialog.Title>
          <Dialog.Content>
            {currentCustomer && (
              <>
                <Text style={styles.loyaltyDialogText}>
                  Cliente: <Text style={styles.loyaltyDialogHighlight}>{currentCustomer.name}</Text>
                </Text>
                <Text style={styles.loyaltyDialogText}>
                  Pontos Disponíveis: <Text style={styles.loyaltyDialogHighlight}>{currentCustomer.loyaltyPoints || 0}</Text>
                </Text>
                <TextInput
                  label="Pontos a Utilizar"
                  value={pointsToUse}
                  onChangeText={setPointsToUse}
                  style={styles.dialogInput}
                  mode="outlined"
                  keyboardType="numeric"
                />
                <TextInput
                  label="Descrição da Recompensa"
                  value={rewardDescription}
                  onChangeText={setRewardDescription}
                  style={styles.dialogInput}
                  mode="outlined"
                />
              </>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setRewardDialogVisible(false)}>Cancelar</Button>
            <Button onPress={handleUseLoyaltyPoints}>Resgatar</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      <Feedback
        type={feedback.type}
        message={feedback.message}
        visible={feedback.visible}
        onDismiss={hideFeedback}
        duration={feedback.duration}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  searchBar: {
    margin: 16,
    elevation: 2
  },
  statsCard: {
    margin: 16,
    marginBottom: 8
  },
  cardTitle: {
    fontSize: 18,
    marginBottom: 8
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  statItem: {
    alignItems: 'center',
    paddingVertical: 8
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.primary
  },
  statLabel: {
    fontSize: 14,
    color: theme.colors.text
  },
  card: {
    margin: 16,
    marginBottom: 8
  },
  emptyText: {
    textAlign: 'center',
    color: theme.colors.placeholder
  },
  customerCard: {
    marginHorizontal: 16,
    marginBottom: 16
  },
  customerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12
  },
  avatar: {
    marginRight: 12
  },
  customerInfo: {
    flex: 1
  },
  customerName: {
    fontSize: 16,
    marginBottom: 0
  },
  customerContact: {
    fontSize: 14,
    color: theme.colors.text
  },
  actionButtons: {
    flexDirection: 'row'
  },
  customerDetails: {
    marginTop: 4
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  detailItem: {
    marginBottom: 8
  },
  detailLabel: {
    fontSize: 14,
    color: theme.colors.textSecondary
  },
  detailValue: {
    fontSize: 14,
    fontWeight: 'bold'
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.primary
  },
  dialogInput: {
    marginBottom: 12
  },
  detailsContainer: {
    paddingHorizontal: 8,
    paddingBottom: 16
  },
  detailsLabel: {
    fontSize: 14,
    width: '35%',
    fontWeight: 'bold',
    color: theme.colors.textSecondary
  },
  detailsValue: {
    fontSize: 14,
    flex: 1
  },
  detailsDialog: {
    maxHeight: '80%',
  },
  divider: {
    marginVertical: 16
  },
  loyaltyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8
  },
  loyaltyChip: {
    height: 28
  },
  loyaltyPoints: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.primary
  },
  levelDistribution: {
    marginTop: 16
  },
  levelItem: {
    marginBottom: 12
  },
  levelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4
  },
  levelName: {
    fontSize: 14,
    fontWeight: 'bold'
  },
  levelPercentage: {
    fontSize: 12,
    color: theme.colors.textSecondary
  },
  levelProgress: {
    height: 6,
    borderRadius: 3
  },
  loyaltyActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16
  },
  loyaltyButton: {
    flex: 1,
    marginHorizontal: 4
  },
  notesSection: {
    marginTop: 16
  },
  notesLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
    color: theme.colors.textSecondary
  },
  notesText: {
    fontSize: 14
  },
  loyaltyDialogText: {
    fontSize: 14,
    marginBottom: 8
  },
  loyaltyDialogHighlight: {
    fontWeight: 'bold',
    color: theme.colors.primary
  },
  detailTabs: {
    marginBottom: 16,
  },
  feedbackContainer: {
    marginTop: 8,
  },
  feedbackStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 16,
    marginBottom: 16,
    elevation: 1,
    borderRadius: 8,
  },
  feedbackStatsItem: {
    alignItems: 'center',
  },
  feedbackStatsValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  feedbackStatsLabel: {
    fontSize: 12,
    color: theme.colors.placeholder,
  },
  noFeedbackText: {
    textAlign: 'center',
    fontStyle: 'italic',
    color: theme.colors.placeholder,
  },
  viewFeedbackButton: {
    marginTop: 8,
  },
  segmentFilterContainer: {
    marginHorizontal: 16,
    marginBottom: 8
  },
  segmentFilterChip: {
    marginRight: 8,
    marginBottom: 8
  },
  segmentsContainer: {
    marginTop: 8,
    marginBottom: 8
  },
});

export default CustomersScreen;