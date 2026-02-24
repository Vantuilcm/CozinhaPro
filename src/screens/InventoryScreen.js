import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, Alert } from 'react-native';
import { Card, Title, Paragraph, Button, TextInput, Text, DataTable, FAB, Dialog, Portal, IconButton, Chip, Searchbar } from 'react-native-paper';
import { BarCodeScanner } from 'expo-barcode-scanner';
import theme from '../theme';
import useInventory from '../hooks/useInventory';
import Feedback from '../components/Feedback';
import useFeedback from '../hooks/useFeedback';

const InventoryScreen = () => {
  const { feedback, hideFeedback, showSuccess, showError } = useFeedback();
  const {
    inventoryItems,
    categories,
    searchQuery,
    setSearchQuery,
    activeFilter,
    setActiveFilter,
    loading,
    refreshing,
    refreshInventory,
    addInventoryItem,
    updateInventoryItem,
    removeInventoryItem,
    getFilteredItems,
    getLowStockCount
  } = useInventory();
  
  // State for new item
  const [newItem, setNewItem] = useState({
    name: '',
    quantity: '',
    unit: '',
    minQuantity: '',
    category: '',
    barcode: ''
  });
  
  // Scanner states
  const [hasPermission, setHasPermission] = useState(null);
  const [scannerVisible, setScannerVisible] = useState(false);
  const [scannedData, setScannedData] = useState(null);
  const [scannerMode, setScannerMode] = useState('add'); // add, edit ou search
  
  // Dialog visibility
  const [dialogVisible, setDialogVisible] = useState(false);
  const [editDialogVisible, setEditDialogVisible] = useState(false);
  const [currentEditItem, setCurrentEditItem] = useState(null);
  
  // Solicitar permissão da câmera quando necessário
  useEffect(() => {
    if (scannerVisible) {
      (async () => {
        const { status } = await BarCodeScanner.requestPermissionsAsync();
        setHasPermission(status === 'granted');
        
        if (status !== 'granted') {
          showError('É necessário permissão para acessar a câmera');
          setScannerVisible(false);
        }
      })();
    }
  }, [scannerVisible, showError]);
  
  // Add new inventory item
  const handleAddInventoryItem = async () => {
    if (newItem.name && newItem.quantity && newItem.unit && newItem.minQuantity && newItem.category) {
      const result = await addInventoryItem(newItem);
      if (result) {
        setNewItem({
          name: '',
          quantity: '',
          unit: '',
          minQuantity: '',
          category: '',
          barcode: ''
        });
        setDialogVisible(false);
      }
    }
  };
  
  // Edit inventory item
  const startEditItem = (item) => {
    setCurrentEditItem(item);
    setEditDialogVisible(true);
  };
  
  const saveEditItem = async () => {
    if (currentEditItem) {
      const result = await updateInventoryItem(currentEditItem.id, currentEditItem);
      if (result) {
        setEditDialogVisible(false);
        setCurrentEditItem(null);
      }
    }
  };
  
  // Remove inventory item
  const handleRemoveInventoryItem = async (id) => {
    await removeInventoryItem(id);
  };
  
  // Handler para leitura de código de barras
  const handleBarCodeScanned = ({ type, data }) => {
    setScannedData({ type, data });
    
    // Parar o scanner
    setScannerVisible(false);
    
    if (scannerMode === 'add') {
      // Adicionar o código ao novo item
      setNewItem({ ...newItem, barcode: data });
      setDialogVisible(true);
      showSuccess('Código lido com sucesso!');
    } else if (scannerMode === 'edit') {
      // Adicionar o código ao item em edição
      setCurrentEditItem({ ...currentEditItem, barcode: data });
      showSuccess('Código atualizado com sucesso!');
    } else if (scannerMode === 'search') {
      // Buscar item pelo código de barras
      const foundItem = inventoryItems.find(item => item.barcode === data);
      if (foundItem) {
        setSearchQuery('');
        setActiveFilter('all');
        setTimeout(() => {
          startEditItem(foundItem);
          showSuccess('Item encontrado!');
        }, 100);
      } else {
        // Se não encontrar, perguntar se quer criar um novo item
        Alert.alert(
          'Item não encontrado',
          'Deseja adicionar um novo item com este código?',
          [
            { text: 'Não', style: 'cancel' },
            { 
              text: 'Sim', 
              onPress: () => {
                setNewItem({ ...newItem, barcode: data });
                setDialogVisible(true);
              }
            }
          ]
        );
      }
    }
  };
  
  // Iniciar scanner para adicionar novo item
  const startScannerForNewItem = () => {
    setScannerMode('add');
    setScannerVisible(true);
  };
  
  // Iniciar scanner para editar item
  const startScannerForEdit = () => {
    if (currentEditItem) {
      setScannerMode('edit');
      setScannerVisible(true);
    }
  };
  
  // Iniciar scanner para buscar item
  const startScannerForSearch = () => {
    setScannerMode('search');
    setScannerVisible(true);
  };
  
  return (
    <View style={styles.container}>
      {scannerVisible ? (
        <View style={styles.scannerContainer}>
          {hasPermission === null ? (
            <Text>Solicitando permissão para câmera...</Text>
          ) : hasPermission === false ? (
            <Text>Sem acesso à câmera</Text>
          ) : (
            <>
              <BarCodeScanner
                onBarCodeScanned={handleBarCodeScanned}
                style={StyleSheet.absoluteFillObject}
              />
              <View style={styles.scannerOverlay}>
                <View style={styles.scannerFrame} />
              </View>
              <Text style={styles.scannerText}>
                Posicione o código de barras dentro da área
              </Text>
              <Button 
                mode="contained" 
                onPress={() => setScannerVisible(false)}
                style={styles.scannerButton}
              >
                Cancelar
              </Button>
            </>
          )}
        </View>
      ) : (
        <>
          <View style={styles.headerContainer}>
            <Searchbar
              placeholder="Buscar item ou categoria"
              onChangeText={setSearchQuery}
              value={searchQuery}
              style={styles.searchBar}
            />
            <IconButton
              icon="barcode-scan"
              size={24}
              onPress={startScannerForSearch}
              style={styles.scanButton}
            />
          </View>
          
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false} 
            style={styles.filterContainer}
          >
            <Chip 
              selected={activeFilter === 'all'} 
              onPress={() => setActiveFilter('all')} 
              style={styles.filterChip}
              selectedColor={theme.colors.primary}
            >
              Todos
            </Chip>
            <Chip 
              selected={activeFilter === 'low'} 
              onPress={() => setActiveFilter('low')} 
              style={styles.filterChip}
              selectedColor={theme.colors.error}
            >
              Estoque Baixo ({getLowStockCount()})
            </Chip>
            {categories.map(category => (
              <Chip 
                key={category}
                selected={activeFilter === category} 
                onPress={() => setActiveFilter(category)} 
                style={styles.filterChip}
                selectedColor={theme.colors.primary}
              >
                {category}
              </Chip>
            ))}
          </ScrollView>
          
          <Card style={styles.card}>
            <Card.Content>
              <ScrollView
                refreshControl={
                  <RefreshControl 
                    refreshing={refreshing} 
                    onRefresh={refreshInventory}
                    colors={[theme.colors.primary]} 
                  />
                }
              >
                <DataTable>
                  <DataTable.Header>
                    <DataTable.Title>Item</DataTable.Title>
                    <DataTable.Title numeric>Quantidade</DataTable.Title>
                    <DataTable.Title>Categoria</DataTable.Title>
                    <DataTable.Title>Ações</DataTable.Title>
                  </DataTable.Header>
                  
                  {getFilteredItems().length === 0 ? (
                    <View style={styles.emptyContainer}>
                      <Paragraph style={styles.emptyText}>Nenhum item encontrado</Paragraph>
                    </View>
                  ) : (
                    getFilteredItems().map((item) => (
                      <DataTable.Row key={item.id}>
                        <DataTable.Cell>
                          <View>
                            <Text>{item.name}</Text>
                            {item.barcode && (
                              <Text style={styles.barcodeText}>Código: {item.barcode}</Text>
                            )}
                          </View>
                        </DataTable.Cell>
                        <DataTable.Cell numeric>
                          <Text style={item.quantity <= item.minQuantity ? styles.lowStock : null}>
                            {item.quantity} {item.unit}
                          </Text>
                        </DataTable.Cell>
                        <DataTable.Cell>{item.category}</DataTable.Cell>
                        <DataTable.Cell>
                          <View style={styles.actionButtons}>
                            <IconButton
                              icon="pencil"
                              size={20}
                              onPress={() => startEditItem(item)}
                            />
                            <IconButton
                              icon="delete"
                              size={20}
                              onPress={() => handleRemoveInventoryItem(item.id)}
                            />
                          </View>
                        </DataTable.Cell>
                      </DataTable.Row>
                    ))
                  )}
                </DataTable>
              </ScrollView>
            </Card.Content>
          </Card>
          
          <Portal>
            <FAB.Group
              open={false}
              icon="plus"
              actions={[
                {
                  icon: 'barcode-scan',
                  label: 'Escanear Código',
                  onPress: startScannerForNewItem,
                },
                {
                  icon: 'plus',
                  label: 'Adicionar Manualmente',
                  onPress: () => setDialogVisible(true),
                },
              ]}
              onStateChange={() => {}}
              style={styles.fab}
              fabStyle={{ backgroundColor: theme.colors.primary }}
            />
          </Portal>
          
          {/* Add Item Dialog */}
          <Portal>
            <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)}>
              <Dialog.Title>Adicionar Item ao Estoque</Dialog.Title>
              <Dialog.Content>
                <TextInput
                  label="Nome do Item"
                  value={newItem.name}
                  onChangeText={(text) => setNewItem({...newItem, name: text})}
                  style={styles.dialogInput}
                  mode="outlined"
                />
                <View style={styles.row}>
                  <TextInput
                    label="Quantidade"
                    value={newItem.quantity}
                    onChangeText={(text) => setNewItem({...newItem, quantity: text})}
                    style={[styles.dialogInput, styles.halfInput]}
                    keyboardType="numeric"
                    mode="outlined"
                  />
                  <TextInput
                    label="Unidade"
                    value={newItem.unit}
                    onChangeText={(text) => setNewItem({...newItem, unit: text})}
                    style={[styles.dialogInput, styles.halfInput]}
                    mode="outlined"
                  />
                </View>
                <View style={styles.row}>
                  <TextInput
                    label="Quantidade Mínima"
                    value={newItem.minQuantity}
                    onChangeText={(text) => setNewItem({...newItem, minQuantity: text})}
                    style={[styles.dialogInput, styles.halfInput]}
                    keyboardType="numeric"
                    mode="outlined"
                  />
                  <TextInput
                    label="Categoria"
                    value={newItem.category}
                    onChangeText={(text) => setNewItem({...newItem, category: text})}
                    style={[styles.dialogInput, styles.halfInput]}
                    mode="outlined"
                  />
                </View>
                <TextInput
                  label="Código de Barras/QR Code"
                  value={newItem.barcode}
                  onChangeText={(text) => setNewItem({...newItem, barcode: text})}
                  style={styles.dialogInput}
                  mode="outlined"
                  right={
                    <TextInput.Icon 
                      icon="barcode-scan" 
                      onPress={startScannerForNewItem} 
                    />
                  }
                />
              </Dialog.Content>
              <Dialog.Actions>
                <Button onPress={() => setDialogVisible(false)}>Cancelar</Button>
                <Button onPress={handleAddInventoryItem}>Adicionar</Button>
              </Dialog.Actions>
            </Dialog>
          </Portal>
          
          {/* Edit Item Dialog */}
          <Portal>
            <Dialog visible={editDialogVisible} onDismiss={() => setEditDialogVisible(false)}>
              <Dialog.Title>Editar Item</Dialog.Title>
              <Dialog.Content>
                {currentEditItem && (
                  <>
                    <TextInput
                      label="Nome do Item"
                      value={currentEditItem.name}
                      onChangeText={(text) => setCurrentEditItem({...currentEditItem, name: text})}
                      style={styles.dialogInput}
                      mode="outlined"
                    />
                    <View style={styles.row}>
                      <TextInput
                        label="Quantidade"
                        value={currentEditItem.quantity.toString()}
                        onChangeText={(text) => setCurrentEditItem({...currentEditItem, quantity: parseFloat(text) || 0})}
                        style={[styles.dialogInput, styles.halfInput]}
                        keyboardType="numeric"
                        mode="outlined"
                      />
                      <TextInput
                        label="Unidade"
                        value={currentEditItem.unit}
                        onChangeText={(text) => setCurrentEditItem({...currentEditItem, unit: text})}
                        style={[styles.dialogInput, styles.halfInput]}
                        mode="outlined"
                      />
                    </View>
                    <View style={styles.row}>
                      <TextInput
                        label="Quantidade Mínima"
                        value={currentEditItem.minQuantity.toString()}
                        onChangeText={(text) => setCurrentEditItem({...currentEditItem, minQuantity: parseFloat(text) || 0})}
                        style={[styles.dialogInput, styles.halfInput]}
                        keyboardType="numeric"
                        mode="outlined"
                      />
                      <TextInput
                        label="Categoria"
                        value={currentEditItem.category}
                        onChangeText={(text) => setCurrentEditItem({...currentEditItem, category: text})}
                        style={[styles.dialogInput, styles.halfInput]}
                        mode="outlined"
                      />
                    </View>
                    <TextInput
                      label="Código de Barras/QR Code"
                      value={currentEditItem.barcode || ''}
                      onChangeText={(text) => setCurrentEditItem({...currentEditItem, barcode: text})}
                      style={styles.dialogInput}
                      mode="outlined"
                      right={
                        <TextInput.Icon 
                          icon="barcode-scan" 
                          onPress={startScannerForEdit} 
                        />
                      }
                    />
                  </>
                )}
              </Dialog.Content>
              <Dialog.Actions>
                <Button onPress={() => setEditDialogVisible(false)}>Cancelar</Button>
                <Button onPress={saveEditItem}>Salvar</Button>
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
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    padding: 16,
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  searchBar: {
    flex: 1,
    elevation: 0,
    backgroundColor: '#fff',
  },
  scanButton: {
    marginLeft: 8,
    backgroundColor: theme.colors.primary,
    borderRadius: 4,
  },
  filterContainer: {
    marginBottom: 12,
  },
  filterChip: {
    marginRight: 8,
  },
  card: {
    flex: 1,
    marginBottom: 16,
  },
  emptyContainer: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
    opacity: 0.6,
  },
  lowStock: {
    color: theme.colors.error,
    fontWeight: 'bold',
  },
  actionButtons: {
    flexDirection: 'row',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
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
  barcodeText: {
    fontSize: 12,
    color: theme.colors.primary,
  },
  scannerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scannerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  scannerFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    backgroundColor: 'transparent',
  },
  scannerText: {
    position: 'absolute',
    bottom: 120,
    color: 'white',
    textAlign: 'center',
    fontSize: 16,
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 10,
    borderRadius: 5,
  },
  scannerButton: {
    position: 'absolute',
    bottom: 50,
    width: 200,
  },
});

export default InventoryScreen;