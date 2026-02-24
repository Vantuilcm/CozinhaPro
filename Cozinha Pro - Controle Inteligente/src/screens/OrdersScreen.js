import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, ActivityIndicator } from 'react-native';
import { Card, Title, Paragraph, Button, TextInput, Text, DataTable, FAB, Dialog, Portal, IconButton, Chip, Searchbar, Avatar, SegmentedButtons, Divider } from 'react-native-paper';
import theme from '../theme';
import useOrders from '../hooks/useOrders';
import useFeedback from '../hooks/useFeedback';
import Feedback from '../components/Feedback';

const OrdersScreen = () => {
  const {
    orders,
    loading,
    refreshing,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    refreshOrders,
    addOrder,
    updateOrder,
    removeOrder,
    updateOrderStatus,
    updatePaymentStatus,
    getFilteredOrders,
    getOrderCountByStatus,
    formatCurrency,
    formatDate,
    getStatusLabel,
    getStatusColor
  } = useOrders();
  
  const { feedback, showError, showSuccess, hideFeedback } = useFeedback();
  
  // State for new order
  const [newOrder, setNewOrder] = useState({
    customer: '',
    items: [],
    total: 0,
    status: 'pending',
    date: new Date().toISOString().split('T')[0],
    deliveryDate: '',
    paymentStatus: 'pending',
    notes: ''
  });
  
  // State for new item in order
  const [newItem, setNewItem] = useState({
    name: '',
    quantity: '',
    price: ''
  });
  
  // Dialog visibility
  const [dialogVisible, setDialogVisible] = useState(false);
  const [itemDialogVisible, setItemDialogVisible] = useState(false);
  const [detailsDialogVisible, setDetailsDialogVisible] = useState(false);
  const [editDialogVisible, setEditDialogVisible] = useState(false);
  const [currentOrder, setCurrentOrder] = useState(null);
  
  // Add new item to order
  const addItemToOrder = () => {
    if (newItem.name && newItem.quantity && newItem.price) {
      const item = {
        name: newItem.name,
        quantity: parseInt(newItem.quantity),
        price: parseFloat(newItem.price)
      };
      
      const updatedItems = [...newOrder.items, item];
      const total = updatedItems.reduce((sum, item) => sum + (item.quantity * item.price), 0);
      
      setNewOrder({
        ...newOrder,
        items: updatedItems,
        total: total
      });
      
      setNewItem({
        name: '',
        quantity: '',
        price: ''
      });
      
      setItemDialogVisible(false);
    }
  };
  
  // Remove item from order
  const removeItemFromOrder = (index) => {
    const updatedItems = [...newOrder.items];
    updatedItems.splice(index, 1);
    
    const total = updatedItems.reduce((sum, item) => sum + (item.quantity * item.price), 0);
    
    setNewOrder({
      ...newOrder,
      items: updatedItems,
      total: total
    });
  };
  
  // View order details
  const viewOrderDetails = (order) => {
    setCurrentOrder(order);
    setDetailsDialogVisible(true);
  };
  
  // Edit order
  const startEditOrder = (order) => {
    setCurrentOrder(order);
    setEditDialogVisible(true);
  };
  
  const saveEditOrder = () => {
    if (currentOrder) {
      updateOrder(currentOrder);
      setEditDialogVisible(false);
      setCurrentOrder(null);
    }
  };
  
  // Get payment status label
  const getPaymentStatusLabel = (status) => {
    switch (status) {
      case 'pending':
        return 'Pendente';
      case 'partial':
        return 'Parcial';
      case 'paid':
        return 'Pago';
      default:
        return status;
    }
  };
  
  // Get payment status color
  const getPaymentStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return theme.colors.warning;
      case 'partial':
        return theme.colors.info;
      case 'paid':
        return theme.colors.success;
      default:
        return theme.colors.text;
    }
  };
  
  return (
    <View style={styles.container}>
      <View style={styles.filterContainer}>
        <Searchbar
          placeholder="Buscar por cliente ou número do pedido"
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchBar}
        />
        
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <SegmentedButtons
          value={statusFilter}
          onValueChange={setStatusFilter}
          buttons={[
              { value: 'all', label: `Todos (${orders.length})` },
              { value: 'pending', label: `Pendentes (${getOrderCountByStatus('pending')})` },
              { value: 'confirmed', label: `Confirmados (${getOrderCountByStatus('confirmed')})` },
              { value: 'in_production', label: `Em Produção (${getOrderCountByStatus('in_production')})` },
              { value: 'ready', label: `Prontos (${getOrderCountByStatus('ready')})` },
              { value: 'delivered', label: `Entregues (${getOrderCountByStatus('delivered')})` },
              { value: 'cancelled', label: `Cancelados (${getOrderCountByStatus('cancelled')})` }
          ]}
          style={styles.segmentedButtons}
        />
        </ScrollView>
      </View>
      
      <ScrollView
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={refreshOrders}
            colors={[theme.colors.primary]} 
          />
        }
      >
        <Card style={styles.summaryCard}>
          <Card.Content>
            <Title style={styles.cardTitle}>Resumo de Pedidos</Title>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>{orders.filter(order => 
                  order.status === 'pending' || 
                  order.status === 'confirmed' || 
                  order.status === 'in_production' || 
                  order.status === 'ready'
                ).length}</Text>
                <Text style={styles.summaryLabel}>Ativos</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>{getOrderCountByStatus('delivered')}</Text>
                <Text style={styles.summaryLabel}>Entregues</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>
                  {formatCurrency(orders.reduce((sum, order) => sum + (order.total || 0), 0))}
                </Text>
                <Text style={styles.summaryLabel}>Total</Text>
              </View>
            </View>
          </Card.Content>
        </Card>
        
        {loading && !refreshing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={styles.loadingText}>Carregando pedidos...</Text>
          </View>
        ) : getFilteredOrders().length === 0 ? (
          <Card style={styles.card}>
            <Card.Content>
              <Paragraph style={styles.emptyText}>Nenhum pedido encontrado</Paragraph>
            </Card.Content>
          </Card>
        ) : (
          getFilteredOrders().map(order => (
            <Card key={order.id} style={styles.orderCard}>
              <Card.Content>
                <View style={styles.orderHeader}>
                  <View>
                    <Text style={styles.orderId}>Pedido #{order.id.slice(-6)}</Text>
                    <Text style={styles.orderCustomer}>{order.customer}</Text>
                  </View>
                  <Chip 
                    style={[styles.statusChip, { backgroundColor: getStatusColor(order.status) }]}
                    textStyle={styles.statusChipText}
                  >
                    {getStatusLabel(order.status)}
                  </Chip>
                </View>
                
                <Divider style={styles.divider} />
                
                <View style={styles.orderDetails}>
                  <View style={styles.orderDetail}>
                    <Text style={styles.orderDetailLabel}>Data:</Text>
                    <Text style={styles.orderDetailValue}>{formatDate(order.date)}</Text>
                  </View>
                  <View style={styles.orderDetail}>
                    <Text style={styles.orderDetailLabel}>Entrega:</Text>
                    <Text style={styles.orderDetailValue}>{formatDate(order.deliveryDate)}</Text>
                  </View>
                  <View style={styles.orderDetail}>
                    <Text style={styles.orderDetailLabel}>Total:</Text>
                    <Text style={styles.orderDetailValue}>{formatCurrency(order.total)}</Text>
                  </View>
                  <View style={styles.orderDetail}>
                    <Text style={styles.orderDetailLabel}>Pagamento:</Text>
                    <Chip 
                      style={[styles.paymentChip, { backgroundColor: getPaymentStatusColor(order.paymentStatus) }]}
                      textStyle={styles.statusChipText}
                      small
                    >
                      {getPaymentStatusLabel(order.paymentStatus)}
                    </Chip>
                  </View>
                </View>
                
                <Divider style={styles.divider} />
                
                <View style={styles.orderActions}>
                  <Button 
                    mode="text" 
                    onPress={() => viewOrderDetails(order)}
                    icon="eye"
                  >
                    Detalhes
                  </Button>
                  
                  {order.status !== 'delivered' && order.status !== 'cancelled' && (
                    <Button 
                      mode="text" 
                      onPress={() => startEditOrder(order)}
                    icon="pencil"
                    >
                      Editar
                    </Button>
                  )}
                  
                  {order.status === 'pending' && (
                    <Button 
                      mode="text" 
                      onPress={() => updateOrderStatus(order.id, 'confirmed')}
                      icon="check"
                      color={theme.colors.info}
                    >
                      Confirmar
                    </Button>
                  )}
                  
                  {order.status === 'confirmed' && (
                    <Button 
                      mode="text" 
                      onPress={() => updateOrderStatus(order.id, 'in_production')}
                      icon="progress-check"
                      color={theme.colors.accent}
                    >
                      Produção
                    </Button>
                  )}
                  
                  {order.status === 'in_production' && (
                    <Button 
                      mode="text" 
                      onPress={() => updateOrderStatus(order.id, 'ready')}
                      icon="package-variant-closed"
                      color={theme.colors.success}
                    >
                      Pronto
                    </Button>
                  )}
                  
                  {order.status === 'ready' && (
                    <Button 
                      mode="text" 
                      onPress={() => updateOrderStatus(order.id, 'delivered')}
                      icon="truck-delivery"
                      color={theme.colors.primary}
                    >
                      Entregar
                    </Button>
                  )}
                  
                  {(order.status === 'pending' || order.status === 'confirmed') && (
                    <Button 
                      mode="text" 
                      onPress={() => updateOrderStatus(order.id, 'cancelled')}
                      icon="cancel"
                      color={theme.colors.error}
                    >
                      Cancelar
                    </Button>
                  )}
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
      
      <Dialog
        visible={dialogVisible}
        onDismiss={() => setDialogVisible(false)}
      >
        <Dialog.Title>Novo Pedido</Dialog.Title>
        <Dialog.Content>
          <TextInput
            label="Cliente"
            value={newOrder.customer}
            onChangeText={(text) => setNewOrder({ ...newOrder, customer: text })}
          />
          <TextInput
            label="Data de Entrega"
            value={newOrder.deliveryDate}
            onChangeText={(text) => setNewOrder({ ...newOrder, deliveryDate: text })}
          />
          <TextInput
            label="Status"
            value={newOrder.status}
            onChangeText={(text) => setNewOrder({ ...newOrder, status: text })}
          />
          <TextInput
            label="Pagamento"
            value={newOrder.paymentStatus}
            onChangeText={(text) => setNewOrder({ ...newOrder, paymentStatus: text })}
          />
          <TextInput
            label="Notas"
            value={newOrder.notes}
            onChangeText={(text) => setNewOrder({ ...newOrder, notes: text })}
          />
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={() => setDialogVisible(false)}>Cancelar</Button>
          <Button onPress={addOrder}>Adicionar</Button>
        </Dialog.Actions>
      </Dialog>
      
      <Dialog
        visible={itemDialogVisible}
        onDismiss={() => setItemDialogVisible(false)}
      >
        <Dialog.Title>Novo Item</Dialog.Title>
        <Dialog.Content>
          <TextInput
            label="Nome"
            value={newItem.name}
            onChangeText={(text) => setNewItem({ ...newItem, name: text })}
          />
          <TextInput
            label="Quantidade"
            value={newItem.quantity}
            onChangeText={(text) => setNewItem({ ...newItem, quantity: text })}
          />
          <TextInput
            label="Preço"
            value={newItem.price}
            onChangeText={(text) => setNewItem({ ...newItem, price: text })}
          />
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={() => setItemDialogVisible(false)}>Cancelar</Button>
          <Button onPress={addItemToOrder}>Adicionar</Button>
        </Dialog.Actions>
      </Dialog>
      
      <Portal>
        <Dialog visible={detailsDialogVisible} onDismiss={() => setDetailsDialogVisible(false)} style={styles.detailsDialog}>
          <Dialog.Title>Detalhes do Pedido</Dialog.Title>
          {currentOrder && (
            <Dialog.Content>
              <View style={styles.detailsHeader}>
                <View>
                  <Text style={styles.detailsOrderId}>Pedido #{currentOrder.id.slice(-6)}</Text>
                  <Text style={styles.detailsCustomer}>{currentOrder.customer}</Text>
                </View>
                <Chip 
                  style={[styles.statusChip, { backgroundColor: getStatusColor(currentOrder.status) }]}
                  textStyle={styles.statusChipText}
                >
                  {getStatusLabel(currentOrder.status)}
                </Chip>
              </View>
              
              <View style={styles.detailsDates}>
                <View style={styles.detailsDate}>
                  <Text style={styles.detailsDateLabel}>Data do Pedido:</Text>
                  <Text style={styles.detailsDateValue}>{formatDate(currentOrder.date)}</Text>
                </View>
                <View style={styles.detailsDate}>
                  <Text style={styles.detailsDateLabel}>Data de Entrega:</Text>
                  <Text style={styles.detailsDateValue}>{formatDate(currentOrder.deliveryDate)}</Text>
                </View>
              </View>
              
              <Divider style={styles.divider} />
              
              <Text style={styles.detailsSectionTitle}>Itens do Pedido</Text>
              {currentOrder.items.map((item, index) => (
                <View key={index} style={styles.detailsItem}>
                  <View style={styles.detailsItemInfo}>
                    <Text style={styles.detailsItemName}>{item.name}</Text>
                    <Text style={styles.detailsItemQuantity}>{item.quantity}x</Text>
                  </View>
                  <Text style={styles.detailsItemPrice}>
                    {formatCurrency(item.price * item.quantity)}
                  </Text>
                </View>
              ))}
              
              <Divider style={styles.divider} />
              
              <View style={styles.detailsTotal}>
                <Text style={styles.detailsTotalLabel}>Total:</Text>
                <Text style={styles.detailsTotalValue}>{formatCurrency(currentOrder.total)}</Text>
              </View>
              
              <View style={styles.detailsPayment}>
                <Text style={styles.detailsPaymentLabel}>Status de Pagamento:</Text>
                <Chip 
                  style={[styles.paymentChip, { backgroundColor: getPaymentStatusColor(currentOrder.paymentStatus) }]}
                  textStyle={styles.statusChipText}
                >
                  {getPaymentStatusLabel(currentOrder.paymentStatus)}
                </Chip>
              </View>
              
              {currentOrder.notes && (
                <>
                  <Divider style={styles.divider} />
                  <Text style={styles.detailsSectionTitle}>Observações</Text>
                  <Text style={styles.detailsNotes}>{currentOrder.notes}</Text>
                </>
              )}
              
              <View style={styles.detailsStatusHistory}>
                <Text style={styles.detailsSectionTitle}>Histórico de Status</Text>
                <View style={styles.statusTimeline}>
                  <View style={[
                    styles.statusTimelineItem, 
                    { opacity: currentOrder.status !== 'cancelled' ? 1 : 0.5 }
                  ]}>
                    <View style={[
                      styles.statusTimelineDot, 
                      { backgroundColor: currentOrder.status === 'cancelled' ? theme.colors.error : '#4caf50' }
                    ]} />
                    <Text style={styles.statusTimelineText}>Pedido Criado</Text>
                  </View>
                  
                  <View style={[
                    styles.statusTimelineItem, 
                    { 
                      opacity: ['confirmed', 'in_production', 'ready', 'delivered'].includes(currentOrder.status) ? 1 : 0.5 
                    }
                  ]}>
                    <View style={[
                      styles.statusTimelineDot, 
                      { 
                        backgroundColor: ['confirmed', 'in_production', 'ready', 'delivered'].includes(currentOrder.status) 
                          ? '#2196f3' 
                          : '#757575' 
                      }
                    ]} />
                    <Text style={styles.statusTimelineText}>Confirmado</Text>
                  </View>
                  
                  <View style={[
                    styles.statusTimelineItem, 
                    { 
                      opacity: ['in_production', 'ready', 'delivered'].includes(currentOrder.status) ? 1 : 0.5 
                    }
                  ]}>
                    <View style={[
                      styles.statusTimelineDot, 
                      { 
                        backgroundColor: ['in_production', 'ready', 'delivered'].includes(currentOrder.status) 
                          ? '#9c27b0' 
                          : '#757575' 
                      }
                    ]} />
                    <Text style={styles.statusTimelineText}>Em Produção</Text>
                  </View>
                  
                  <View style={[
                    styles.statusTimelineItem, 
                    { 
                      opacity: ['ready', 'delivered'].includes(currentOrder.status) ? 1 : 0.5 
                    }
                  ]}>
                    <View style={[
                      styles.statusTimelineDot, 
                      { 
                        backgroundColor: ['ready', 'delivered'].includes(currentOrder.status) 
                          ? '#4caf50' 
                          : '#757575' 
                      }
                    ]} />
                    <Text style={styles.statusTimelineText}>Pronto</Text>
                  </View>
                  
                  <View style={[
                    styles.statusTimelineItem, 
                    { 
                      opacity: currentOrder.status === 'delivered' ? 1 : 0.5 
                    }
                  ]}>
                    <View style={[
                      styles.statusTimelineDot, 
                      { 
                        backgroundColor: currentOrder.status === 'delivered' 
                          ? '#3f51b5' 
                          : '#757575' 
                      }
                    ]} />
                    <Text style={styles.statusTimelineText}>Entregue</Text>
                  </View>
                </View>
              </View>
              
            </Dialog.Content>
          )}
          <Dialog.Actions>
            <Button onPress={() => setDetailsDialogVisible(false)}>Fechar</Button>
            {currentOrder && currentOrder.status !== 'delivered' && currentOrder.status !== 'cancelled' && (
              <Button onPress={() => {
                setDetailsDialogVisible(false);
                startEditOrder(currentOrder);
              }}>Editar</Button>
            )}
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
    backgroundColor: theme.colors.background,
  },
  filterContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    backgroundColor: '#fff',
    elevation: 4,
  },
  searchBar: {
    marginBottom: 8,
    elevation: 0,
  },
  segmentedButtons: {
    marginBottom: 8,
  },
  summaryCard: {
    margin: 16,
    marginBottom: 8,
    elevation: 4,
  },
  cardTitle: {
    fontSize: 18,
    marginBottom: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryItem: {
    alignItems: 'center',
    padding: 8,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  summaryLabel: {
    fontSize: 14,
    color: theme.colors.text,
  },
  card: {
    margin: 16,
    marginBottom: 8,
    elevation: 2,
  },
  emptyText: {
    textAlign: 'center',
    padding: 16,
    color: theme.colors.text,
  },
  orderCard: {
    margin: 16,
    marginBottom: 8,
    elevation: 2,
    borderRadius: 8,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  orderId: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  orderCustomer: {
    fontSize: 14,
    color: theme.colors.text,
    opacity: 0.8,
  },
  statusChip: {
    height: 28,
  },
  statusChipText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  divider: {
    marginVertical: 8,
  },
  orderDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  orderDetail: {
    marginBottom: 4,
    width: '48%',
  },
  orderDetailLabel: {
    fontSize: 12,
    color: theme.colors.text,
    opacity: 0.7,
  },
  orderDetailValue: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  paymentChip: {
    height: 24,
    marginTop: 2,
  },
  orderActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.primary,
  },
  dialogInput: {
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfInput: {
    width: '48%',
  },
  itemsList: {
    marginVertical: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontWeight: 'bold',
  },
  itemDetail: {
    color: theme.colors.text,
    fontSize: 12,
  },
  dialogActions: {
    justifyContent: 'flex-end',
    marginTop: 16,
  },
  detailsDialog: {
    maxWidth: 500,
  },
  detailsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  detailsOrderId: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  detailsCustomer: {
    fontSize: 16,
    marginTop: 4,
  },
  detailsDates: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  detailsDate: {
    width: '48%',
  },
  detailsDateLabel: {
    fontSize: 14,
    color: theme.colors.text,
    opacity: 0.7,
  },
  detailsDateValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  detailsSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginVertical: 8,
  },
  detailsItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingVertical: 4,
  },
  detailsItemInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailsItemName: {
    fontSize: 15,
    marginRight: 8,
  },
  detailsItemQuantity: {
    fontSize: 14,
    color: theme.colors.text,
    opacity: 0.7,
  },
  detailsItemPrice: {
    fontSize: 15,
    fontWeight: 'bold',
  },
  detailsTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 8,
  },
  detailsTotalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  detailsTotalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  detailsPayment: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 8,
  },
  detailsPaymentLabel: {
    fontSize: 15,
    fontWeight: 'bold',
  },
  detailsNotes: {
    fontSize: 14,
    paddingVertical: 8,
    fontStyle: 'italic',
  },
  detailsStatusHistory: {
    marginTop: 16,
    marginBottom: 8,
  },
  statusTimeline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  statusTimelineItem: {
    flex: 1,
    alignItems: 'center',
    position: 'relative',
  },
  statusTimelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginBottom: 4,
  },
  statusTimelineText: {
    fontSize: 10,
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: theme.colors.text,
  },
});

export default OrdersScreen;