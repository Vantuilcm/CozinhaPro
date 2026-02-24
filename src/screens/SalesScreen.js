import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Dimensions, RefreshControl } from 'react-native';
import { Card, Title, Paragraph, Button, TextInput, Text, DataTable, FAB, Dialog, Portal, IconButton, Chip, Searchbar, SegmentedButtons, Divider } from 'react-native-paper';
import { BarChart, PieChart } from 'react-native-chart-kit';
import theme from '../theme';
import useSales from '../hooks/useSales';
import useFeedback from '../hooks/useFeedback';
import Feedback from '../components/Feedback';
import SalesReportComponent from '../components/SalesReportComponent';

const SalesScreen = () => {
  const { feedback, hideFeedback } = useFeedback();
  const {
    loading,
    refreshing,
    searchQuery,
    setSearchQuery,
    dateFilter,
    setDateFilter,
    paymentFilter,
    setPaymentFilter,
    reportPeriod,
    setReportPeriod,
    refreshSales,
    addSale,
    updateSale,
    removeSale,
    updateSaleStatus,
    getPaymentMethods,
    getProductCategories,
    getFilteredSales,
    getSalesSummary,
    generateReportData,
    formatCurrency,
    formatDate,
    exportSalesData
  } = useSales();
  
  // State for new sale
  const [newSale, setNewSale] = useState({
    date: new Date().toISOString().split('T')[0],
    customer: '',
    items: [],
    total: 0,
    paymentMethod: 'Dinheiro',
    status: 'completed'
  });
  
  // State for new item in sale
  const [newItem, setNewItem] = useState({
    name: '',
    quantity: '',
    price: '',
    category: 'Outros'
  });
  
  // Dialog visibility
  const [saleDialogVisible, setSaleDialogVisible] = useState(false);
  const [itemDialogVisible, setItemDialogVisible] = useState(false);
  const [detailsDialogVisible, setDetailsDialogVisible] = useState(false);
  const [reportDialogVisible, setReportDialogVisible] = useState(false);
  const [currentSale, setCurrentSale] = useState(null);
  
  // Add new item to current sale
  const addItemToSale = () => {
    if (newItem.name && newItem.quantity && newItem.price) {
      const itemTotal = parseFloat(newItem.quantity) * parseFloat(newItem.price);
      const updatedItems = [...newSale.items, {
        ...newItem,
        quantity: parseFloat(newItem.quantity),
        price: parseFloat(newItem.price),
        total: itemTotal
      }];
      
      setNewSale({
        ...newSale,
        items: updatedItems,
        total: updatedItems.reduce((sum, item) => sum + (item.quantity * item.price), 0)
      });
      
      setNewItem({
        name: '',
        quantity: '',
        price: '',
        category: 'Outros'
      });
      
      setItemDialogVisible(false);
    }
  };
  
  // Remove item from current sale
  const removeItemFromSale = (index) => {
    const updatedItems = [...newSale.items];
    updatedItems.splice(index, 1);
    
    setNewSale({
      ...newSale,
      items: updatedItems,
      total: updatedItems.reduce((sum, item) => sum + (item.quantity * item.price), 0)
    });
  };
  
  // Add new sale
  const handleAddSale = async () => {
    if (newSale.customer && newSale.items.length > 0) {
      const result = await addSale(newSale);
      if (result) {
        setNewSale({
          date: new Date().toISOString().split('T')[0],
          customer: '',
          items: [],
          total: 0,
          paymentMethod: 'Dinheiro',
          status: 'completed'
        });
        setSaleDialogVisible(false);
      }
    }
  };
  
  // View sale details
  const viewSaleDetails = (sale) => {
    setCurrentSale(sale);
    setDetailsDialogVisible(true);
  };
  
  // Handle export data
  const handleExportData = async () => {
    const exportData = exportSalesData();
    if (exportData) {
      // Em uma aplicação real, aqui usaríamos expo-sharing para compartilhar o arquivo
      alert('Dados exportados com sucesso! Em uma versão completa, este arquivo seria salvo ou compartilhado.');
    }
  };
  
  // Open Sales Report
  const openSalesReport = () => {
    setReportDialogVisible(true);
  };
  
  const summary = getSalesSummary();
  
  return (
    <View style={styles.container}>
      <Card style={styles.summaryCard}>
        <Card.Content>
          <View style={styles.summaryHeader}>
            <Title style={styles.cardTitle}>Resumo de Vendas</Title>
            <Button 
              mode="contained" 
              icon="chart-bar" 
              onPress={openSalesReport}
              style={styles.reportButton}
            >
              Relatórios
            </Button>
          </View>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{summary.totalSales}</Text>
              <Text style={styles.summaryLabel}>Total de Vendas</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{formatCurrency(summary.totalRevenue)}</Text>
              <Text style={styles.summaryLabel}>Receita Total</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{formatCurrency(summary.averageSale)}</Text>
              <Text style={styles.summaryLabel}>Ticket Médio</Text>
            </View>
          </View>
        </Card.Content>
      </Card>
      
      <View style={styles.filterContainer}>
        <SegmentedButtons
          value={dateFilter}
          onValueChange={setDateFilter}
          buttons={[
            { value: 'today', label: 'Hoje' },
            { value: 'week', label: 'Semana' },
            { value: 'month', label: 'Mês' },
            { value: 'all', label: 'Todos' }
          ]}
          style={styles.segmentedButtons}
        />
        
        <View style={styles.filterRow}>
          <Searchbar
            placeholder="Buscar cliente ou produto"
            onChangeText={setSearchQuery}
            value={searchQuery}
            style={styles.searchBar}
          />
          
          <Button 
            mode="outlined" 
            onPress={handleExportData}
            icon="file-export"
            style={styles.exportButton}
          >
            Exportar
          </Button>
        </View>
        
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.paymentFilterContainer}>
          {getPaymentMethods().map(method => (
            <Chip
              key={method}
              selected={paymentFilter === method}
              onPress={() => setPaymentFilter(method)}
              style={styles.paymentChip}
              mode={paymentFilter === method ? 'flat' : 'outlined'}
            >
              {method === 'all' ? 'Todos os pagamentos' : method}
            </Chip>
          ))}
        </ScrollView>
      </View>
      
      <ScrollView 
        style={styles.salesList}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={refreshSales}
            colors={[theme.colors.primary]} 
          />
        }
      >
        {getFilteredSales().length === 0 ? (
          <Card style={styles.emptyCard}>
            <Card.Content>
              <Paragraph style={styles.emptyText}>Nenhuma venda encontrada</Paragraph>
            </Card.Content>
          </Card>
        ) : (
          getFilteredSales().map((sale) => (
            <Card 
              key={sale.id} 
              style={styles.saleCard}
              onPress={() => viewSaleDetails(sale)}
            >
              <Card.Content>
                <View style={styles.saleHeader}>
                  <View>
                    <Text style={styles.saleDate}>{formatDate(sale.date)}</Text>
                    <Title style={styles.saleCustomer}>{sale.customer}</Title>
                  </View>
                  <View>
                    <Text style={styles.saleTotal}>{formatCurrency(sale.total)}</Text>
                    <Chip 
                      style={[styles.statusChip, { backgroundColor: sale.status === 'completed' ? theme.colors.success + '20' : theme.colors.warning + '20' }]}
                      textStyle={{ color: sale.status === 'completed' ? theme.colors.success : theme.colors.warning }}
                    >
                      {sale.status === 'completed' ? 'Concluída' : 'Pendente'}
                    </Chip>
                  </View>
                </View>
                <Divider style={styles.divider} />
                <View style={styles.saleItems}>
                  <Text style={styles.itemsLabel}>Itens: {sale.items.length}</Text>
                  <Text style={styles.paymentMethod}>Pagamento: {sale.paymentMethod}</Text>
                </View>
                <View style={styles.actionButtons}>
                  {sale.status === 'pending' && (
                    <Button 
                      mode="text" 
                      compact 
                      onPress={(e) => {
                        e.stopPropagation();
                        updateSaleStatus(sale.id, 'completed');
                      }}
                      style={styles.actionButton}
                    >
                      Concluir
                    </Button>
                  )}
                  <Button 
                    mode="text" 
                    compact 
                    onPress={(e) => {
                      e.stopPropagation();
                      removeSale(sale.id);
                    }}
                    textColor={theme.colors.error}
                    style={styles.actionButton}
                  >
                    Excluir
                  </Button>
                </View>
              </Card.Content>
            </Card>
          ))
        )}
      </ScrollView>
      
      <FAB
        style={styles.fab}
        icon="plus"
        onPress={() => setSaleDialogVisible(true)}
        color="white"
      />
      
      {/* Add Sale Dialog */}
      <Portal>
        <Dialog visible={saleDialogVisible} onDismiss={() => setSaleDialogVisible(false)} style={styles.dialog}>
          <Dialog.Title>Nova Venda</Dialog.Title>
          <Dialog.ScrollArea>
            <ScrollView>
              <View style={styles.dialogContent}>
                <TextInput
                  label="Data"
                  value={newSale.date}
                  onChangeText={(text) => setNewSale({...newSale, date: text})}
                  style={styles.input}
                  mode="outlined"
                />
                <TextInput
                  label="Cliente"
                  value={newSale.customer}
                  onChangeText={(text) => setNewSale({...newSale, customer: text})}
                  style={styles.input}
                  mode="outlined"
                />
                <TextInput
                  label="Método de Pagamento"
                  value={newSale.paymentMethod}
                  onChangeText={(text) => setNewSale({...newSale, paymentMethod: text})}
                  style={styles.input}
                  mode="outlined"
                />
                <View style={styles.statusSelection}>
                  <Text style={styles.statusLabel}>Status:</Text>
                  <SegmentedButtons
                    value={newSale.status}
                    onValueChange={(value) => setNewSale({...newSale, status: value})}
                    buttons={[
                      { value: 'completed', label: 'Concluída' },
                      { value: 'pending', label: 'Pendente' }
                    ]}
                  />
                </View>
                
                <Divider style={styles.divider} />
                
                <Title style={styles.itemsTitle}>Itens da Venda</Title>
                {newSale.items.map((item, index) => (
                  <View key={index} style={styles.itemRow}>
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemName}>{item.name}</Text>
                      <Text style={styles.itemDetail}>
                        {item.quantity} x {formatCurrency(item.price)} = {formatCurrency(item.quantity * item.price)}
                      </Text>
                    </View>
                    <IconButton
                      icon="delete"
                      size={20}
                      onPress={() => removeItemFromSale(index)}
                    />
                  </View>
                ))}
                
                <Button 
                  mode="outlined" 
                  icon="plus" 
                  onPress={() => setItemDialogVisible(true)}
                  style={styles.addItemButton}
                >
                  Adicionar Item
                </Button>
                
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total:</Text>
                  <Text style={styles.totalValue}>{formatCurrency(newSale.total)}</Text>
                </View>
              </View>
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setSaleDialogVisible(false)}>Cancelar</Button>
            <Button onPress={handleAddSale}>Salvar</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      {/* Add Item Dialog */}
      <Portal>
        <Dialog visible={itemDialogVisible} onDismiss={() => setItemDialogVisible(false)}>
          <Dialog.Title>Adicionar Item</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Nome do Produto"
              value={newItem.name}
              onChangeText={(text) => setNewItem({...newItem, name: text})}
              style={styles.input}
              mode="outlined"
            />
            <View style={styles.row}>
              <TextInput
                label="Quantidade"
                value={newItem.quantity}
                onChangeText={(text) => setNewItem({...newItem, quantity: text})}
                keyboardType="numeric"
                style={[styles.input, styles.halfInput]}
                mode="outlined"
              />
              <TextInput
                label="Preço"
                value={newItem.price}
                onChangeText={(text) => setNewItem({...newItem, price: text})}
                keyboardType="numeric"
                style={[styles.input, styles.halfInput]}
                mode="outlined"
              />
            </View>
            <TextInput
              label="Categoria"
              value={newItem.category}
              onChangeText={(text) => setNewItem({...newItem, category: text})}
              style={styles.input}
              mode="outlined"
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setItemDialogVisible(false)}>Cancelar</Button>
            <Button onPress={addItemToSale}>Adicionar</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      {/* Sale Details Dialog */}
      <Portal>
        <Dialog visible={detailsDialogVisible} onDismiss={() => setDetailsDialogVisible(false)} style={styles.detailsDialog}>
          <Dialog.Title>Detalhes da Venda</Dialog.Title>
          <Dialog.ScrollArea>
            {currentSale && (
              <ScrollView>
                <View style={styles.detailsContent}>
                  <View style={styles.detailsHeader}>
                    <View>
                      <Text style={styles.detailsDate}>{formatDate(currentSale.date)}</Text>
                      <Title style={styles.detailsCustomer}>{currentSale.customer}</Title>
                    </View>
                    <Chip 
                      style={[styles.statusChip, { backgroundColor: currentSale.status === 'completed' ? theme.colors.success + '20' : theme.colors.warning + '20' }]}
                      textStyle={{ color: currentSale.status === 'completed' ? theme.colors.success : theme.colors.warning }}
                    >
                      {currentSale.status === 'completed' ? 'Concluída' : 'Pendente'}
                    </Chip>
                  </View>
                  
                  <Divider style={styles.divider} />
                  
                  <Text style={styles.sectionTitle}>Itens da Venda</Text>
                  {currentSale.items.map((item, index) => (
                    <View key={index} style={styles.detailsItemRow}>
                      <View style={styles.detailsItemInfo}>
                        <Text style={styles.detailsItemName}>{item.name}</Text>
                        <Text style={styles.detailsItemCategory}>{item.category || 'Sem categoria'}</Text>
                      </View>
                      <View style={styles.detailsItemPrice}>
                        <Text style={styles.detailsItemQuantity}>{item.quantity} x {formatCurrency(item.price)}</Text>
                        <Text style={styles.detailsItemTotal}>{formatCurrency(item.quantity * item.price)}</Text>
                      </View>
                    </View>
                  ))}
                  
                  <Divider style={styles.divider} />
                  
                  <View style={styles.detailsFooter}>
                    <Text style={styles.detailsPaymentMethod}>Método de Pagamento: {currentSale.paymentMethod}</Text>
                    <View style={styles.detailsTotalRow}>
                      <Text style={styles.detailsTotalLabel}>Total:</Text>
                      <Text style={styles.detailsTotalValue}>{formatCurrency(currentSale.total)}</Text>
                    </View>
                  </View>
                </View>
              </ScrollView>
            )}
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setDetailsDialogVisible(false)}>Fechar</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      {/* Sales Report Dialog */}
      <Portal>
        <Dialog visible={reportDialogVisible} onDismiss={() => setReportDialogVisible(false)} style={styles.reportDialog}>
          <Dialog.Title>Relatórios de Vendas</Dialog.Title>
          <Dialog.ScrollArea>
            <SalesReportComponent 
              reportData={generateReportData()}
              reportPeriod={reportPeriod}
              setReportPeriod={setReportPeriod}
              formatCurrency={formatCurrency}
              formatDate={formatDate}
            />
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setReportDialogVisible(false)}>Fechar</Button>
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
  summaryCard: {
    margin: 16,
    marginBottom: 8
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8
  },
  cardTitle: {
    fontSize: 18
  },
  reportButton: {
    height: 36
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  summaryItem: {
    alignItems: 'center',
    paddingVertical: 8
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.primary
  },
  summaryLabel: {
    fontSize: 14,
    color: theme.colors.text
  },
  filterContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8
  },
  segmentedButtons: {
    marginBottom: 8
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8
  },
  searchBar: {
    flex: 1,
    height: 40,
    marginRight: 8
  },
  exportButton: {
    height: 40,
    justifyContent: 'center'
  },
  paymentFilterContainer: {
    flexDirection: 'row',
    marginBottom: 8
  },
  paymentChip: {
    marginRight: 8
  },
  salesList: {
    flex: 1,
    paddingHorizontal: 16
  },
  emptyCard: {
    marginVertical: 16,
    padding: 16
  },
  emptyText: {
    textAlign: 'center',
    color: theme.colors.placeholder
  },
  saleCard: {
    marginBottom: 16
  },
  saleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start'
  },
  saleDate: {
    fontSize: 14,
    color: theme.colors.text
  },
  saleCustomer: {
    fontSize: 16,
    marginTop: 2
  },
  saleTotal: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'right'
  },
  statusChip: {
    marginTop: 4,
    height: 26
  },
  divider: {
    marginVertical: 8
  },
  saleItems: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  itemsLabel: {
    fontSize: 14
  },
  paymentMethod: {
    fontSize: 14,
    color: theme.colors.text
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 8
  },
  actionButton: {
    marginLeft: 8
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.primary
  },
  dialog: {
    maxWidth: 500
  },
  dialogContent: {
    paddingVertical: 8
  },
  input: {
    marginBottom: 12
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  halfInput: {
    width: '48%'
  },
  statusSelection: {
    marginBottom: 12
  },
  statusLabel: {
    marginBottom: 8
  },
  itemsTitle: {
    fontSize: 16,
    marginTop: 8,
    marginBottom: 12
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4
  },
  itemInfo: {
    flex: 1
  },
  itemName: {
    fontWeight: 'bold'
  },
  itemDetail: {
    color: theme.colors.text,
    fontSize: 14
  },
  addItemButton: {
    marginVertical: 16
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold'
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.primary
  },
  detailsDialog: {
    maxWidth: 500
  },
  detailsContent: {
    padding: 8
  },
  detailsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start'
  },
  detailsDate: {
    fontSize: 14,
    color: theme.colors.text
  },
  detailsCustomer: {
    fontSize: 18,
    marginTop: 2
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginVertical: 8
  },
  detailsItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8
  },
  detailsItemInfo: {
    flex: 1
  },
  detailsItemName: {
    fontSize: 16,
    fontWeight: 'bold'
  },
  detailsItemCategory: {
    fontSize: 14,
    color: theme.colors.text
  },
  detailsItemPrice: {
    alignItems: 'flex-end'
  },
  detailsItemQuantity: {
    fontSize: 14
  },
  detailsItemTotal: {
    fontSize: 16,
    fontWeight: 'bold'
  },
  detailsFooter: {
    marginTop: 16
  },
  detailsPaymentMethod: {
    fontSize: 16,
    marginBottom: 8
  },
  detailsTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  detailsTotalLabel: {
    fontSize: 18,
    fontWeight: 'bold'
  },
  detailsTotalValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.primary
  },
  reportDialog: {
    maxWidth: 600
  }
});

export default SalesScreen;