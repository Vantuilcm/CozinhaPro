import React, { useState } from 'react';
import { View, StyleSheet, FlatList, TextInput, TouchableOpacity } from 'react-native';
import { Card, Title, Paragraph, Button, Text, FAB, Dialog, Portal, IconButton, Divider, ActivityIndicator, Searchbar, Menu, RadioButton } from 'react-native-paper';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '../../contexts/ThemeContext';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const TransactionsListView = ({ 
  transactions = [], 
  onAdd, 
  onUpdate, 
  onDelete,
  expenseCategories = [],
  incomeCategories = []
}) => {
  const { theme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('all'); // 'all', 'income', 'expense'
  const [sortBy, setSortBy] = useState('date_desc'); // 'date_desc', 'date_asc', 'amount_desc', 'amount_asc'
  const [filterMenuVisible, setFilterMenuVisible] = useState(false);
  const [sortMenuVisible, setSortMenuVisible] = useState(false);
  
  // Estado para adicionar/editar transação
  const [transactionDialogVisible, setTransactionDialogVisible] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [currentTransaction, setCurrentTransaction] = useState({
    type: 'expense',
    amount: '',
    description: '',
    date: new Date(),
    categoryId: '',
    notes: ''
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [categoryDialogVisible, setCategoryDialogVisible] = useState(false);
  
  // Estado para confirmação de exclusão
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [transactionToDelete, setTransactionToDelete] = useState(null);
  
  // Filtragem de transações
  const filteredTransactions = transactions
    .filter(transaction => {
      // Filtro de texto
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesDescription = transaction.description?.toLowerCase().includes(query);
        const matchesNotes = transaction.notes?.toLowerCase().includes(query);
        const matchesAmount = transaction.amount?.toString().includes(query);
        
        if (!matchesDescription && !matchesNotes && !matchesAmount) {
          return false;
        }
      }
      
      // Filtro de tipo
      if (filter !== 'all' && transaction.type !== filter) {
        return false;
      }
      
      return true;
    })
    .sort((a, b) => {
      // Ordenação
      switch (sortBy) {
        case 'date_asc':
          return new Date(a.date) - new Date(b.date);
        case 'date_desc':
          return new Date(b.date) - new Date(a.date);
        case 'amount_asc':
          return parseFloat(a.amount) - parseFloat(b.amount);
        case 'amount_desc':
          return parseFloat(b.amount) - parseFloat(a.amount);
        default:
          return new Date(b.date) - new Date(a.date);
      }
    });
  
  // Abrir diálogo para adicionar transação
  const handleAddTransaction = () => {
    setCurrentTransaction({
      type: 'expense',
      amount: '',
      description: '',
      date: new Date(),
      categoryId: expenseCategories.length > 0 ? expenseCategories[0].id : '',
      notes: ''
    });
    setIsEditMode(false);
    setTransactionDialogVisible(true);
  };
  
  // Abrir diálogo para editar transação
  const handleEditTransaction = (transaction) => {
    setCurrentTransaction({
      ...transaction,
      date: new Date(transaction.date)
    });
    setIsEditMode(true);
    setTransactionDialogVisible(true);
  };
  
  // Confirmar exclusão de transação
  const handleConfirmDelete = (transaction) => {
    setTransactionToDelete(transaction);
    setDeleteDialogVisible(true);
  };
  
  // Excluir transação
  const handleDeleteTransaction = async () => {
    if (transactionToDelete) {
      await onDelete(transactionToDelete.id);
      setDeleteDialogVisible(false);
      setTransactionToDelete(null);
    }
  };
  
  // Salvar transação (nova ou editada)
  const handleSaveTransaction = async () => {
    // Validação básica
    if (!currentTransaction.description || !currentTransaction.amount || parseFloat(currentTransaction.amount) <= 0) {
      return;
    }
    
    const transactionData = {
      ...currentTransaction,
      amount: parseFloat(currentTransaction.amount),
      date: currentTransaction.date.toISOString().split('T')[0]
    };
    
    if (isEditMode) {
      await onUpdate(currentTransaction.id, transactionData);
    } else {
      await onAdd(transactionData);
    }
    
    setTransactionDialogVisible(false);
  };
  
  // Mudança de tipo de transação
  const handleTypeChange = (type) => {
    setCurrentTransaction({
      ...currentTransaction,
      type,
      categoryId: type === 'expense' 
        ? (expenseCategories.length > 0 ? expenseCategories[0].id : '') 
        : (incomeCategories.length > 0 ? incomeCategories[0].id : '')
    });
  };
  
  // Renderizar item da lista de transações
  const renderTransactionItem = ({ item }) => {
    // Encontrar categoria
    const category = item.type === 'expense'
      ? expenseCategories.find(cat => cat.id === item.categoryId)
      : incomeCategories.find(cat => cat.id === item.categoryId);
    
    return (
      <Card style={styles.transactionCard}>
        <Card.Content>
          <View style={styles.transactionHeader}>
            <View style={styles.transactionInfo}>
              <Text style={styles.transactionDate}>
                {new Date(item.date).toLocaleDateString()}
              </Text>
              <Text style={styles.transactionDescription}>{item.description}</Text>
              {category && (
                <View style={[styles.categoryChip, { backgroundColor: category.color + '30' }]}>
                  <Text style={[styles.categoryText, { color: category.color }]}>{category.name}</Text>
                </View>
              )}
            </View>
            <View style={styles.transactionAmount}>
              <Text 
                style={[
                  styles.amountText, 
                  item.type === 'income' ? styles.incomeText : styles.expenseText
                ]}
              >
                {item.type === 'income' ? '+' : '-'} R$ {parseFloat(item.amount).toFixed(2)}
              </Text>
            </View>
          </View>
          
          {item.notes && (
            <Paragraph style={styles.notesText}>{item.notes}</Paragraph>
          )}
          
          <View style={styles.actionButtons}>
            <IconButton
              icon="pencil"
              size={20}
              onPress={() => handleEditTransaction(item)}
            />
            <IconButton
              icon="delete"
              size={20}
              color={theme.colors.error}
              onPress={() => handleConfirmDelete(item)}
            />
          </View>
        </Card.Content>
      </Card>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.filterContainer}>
        <Searchbar
          placeholder="Buscar transação..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchBar}
        />
        
        <View style={styles.filterButtonsRow}>
          <Menu
            visible={filterMenuVisible}
            onDismiss={() => setFilterMenuVisible(false)}
            anchor={
              <Button 
                icon="filter-variant" 
                mode="outlined" 
                onPress={() => setFilterMenuVisible(true)}
                style={styles.filterButton}
              >
                {filter === 'all' ? 'Todos' : filter === 'income' ? 'Receitas' : 'Despesas'}
              </Button>
            }
          >
            <Menu.Item onPress={() => { setFilter('all'); setFilterMenuVisible(false) }} title="Todos" />
            <Menu.Item onPress={() => { setFilter('income'); setFilterMenuVisible(false) }} title="Receitas" />
            <Menu.Item onPress={() => { setFilter('expense'); setFilterMenuVisible(false) }} title="Despesas" />
          </Menu>
          
          <Menu
            visible={sortMenuVisible}
            onDismiss={() => setSortMenuVisible(false)}
            anchor={
              <Button 
                icon="sort" 
                mode="outlined" 
                onPress={() => setSortMenuVisible(true)}
                style={styles.filterButton}
              >
                {sortBy === 'date_desc' ? 'Recentes' : 
                 sortBy === 'date_asc' ? 'Antigos' : 
                 sortBy === 'amount_desc' ? 'Maior valor' : 'Menor valor'}
              </Button>
            }
          >
            <Menu.Item onPress={() => { setSortBy('date_desc'); setSortMenuVisible(false) }} title="Mais recentes" />
            <Menu.Item onPress={() => { setSortBy('date_asc'); setSortMenuVisible(false) }} title="Mais antigos" />
            <Menu.Item onPress={() => { setSortBy('amount_desc'); setSortMenuVisible(false) }} title="Maior valor" />
            <Menu.Item onPress={() => { setSortBy('amount_asc'); setSortMenuVisible(false) }} title="Menor valor" />
          </Menu>
        </View>
      </View>
      
      {filteredTransactions.length > 0 ? (
        <FlatList
          data={filteredTransactions}
          renderItem={renderTransactionItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="cash-remove" size={64} color={theme.colors.disabled} />
          <Text style={styles.emptyText}>Nenhuma transação encontrada</Text>
        </View>
      )}
      
      <FAB
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        icon="plus"
        onPress={handleAddTransaction}
      />
      
      {/* Diálogo para adicionar/editar transação */}
      <Portal>
        <Dialog visible={transactionDialogVisible} onDismiss={() => setTransactionDialogVisible(false)}>
          <Dialog.Title>{isEditMode ? 'Editar Transação' : 'Nova Transação'}</Dialog.Title>
          <Dialog.Content>
            <View style={styles.radioButtonRow}>
              <RadioButton.Group
                onValueChange={handleTypeChange}
                value={currentTransaction.type}
              >
                <View style={styles.radioButtonContainer}>
                  <RadioButton.Item 
                    label="Despesa" 
                    value="expense" 
                    labelStyle={styles.radioLabel}
                  />
                </View>
                <View style={styles.radioButtonContainer}>
                  <RadioButton.Item 
                    label="Receita" 
                    value="income" 
                    labelStyle={styles.radioLabel}
                  />
                </View>
              </RadioButton.Group>
            </View>
            
            <TextInput
              label="Descrição"
              value={currentTransaction.description}
              onChangeText={text => setCurrentTransaction({ ...currentTransaction, description: text })}
              style={styles.input}
              placeholder="Ex: Compra de ingredientes"
            />
            
            <TextInput
              label="Valor"
              value={currentTransaction.amount.toString()}
              onChangeText={text => {
                // Permitir apenas números e ponto
                const filteredText = text.replace(/[^0-9.]/g, '');
                setCurrentTransaction({ ...currentTransaction, amount: filteredText });
              }}
              keyboardType="numeric"
              style={styles.input}
              placeholder="0.00"
            />
            
            <TouchableOpacity onPress={() => setShowDatePicker(true)} style={styles.datePickerButton}>
              <Text style={styles.datePickerLabel}>Data:</Text>
              <Text style={styles.datePickerValue}>
                {currentTransaction.date.toLocaleDateString()}
              </Text>
            </TouchableOpacity>
            
            {showDatePicker && (
              <DateTimePicker
                value={currentTransaction.date}
                mode="date"
                display="default"
                onChange={(event, selectedDate) => {
                  setShowDatePicker(false);
                  if (selectedDate) {
                    setCurrentTransaction({ ...currentTransaction, date: selectedDate });
                  }
                }}
              />
            )}
            
            <TouchableOpacity onPress={() => setCategoryDialogVisible(true)} style={styles.categoryPickerButton}>
              <Text style={styles.categoryPickerLabel}>Categoria:</Text>
              <Text style={styles.categoryPickerValue}>
                {currentTransaction.type === 'expense'
                  ? expenseCategories.find(cat => cat.id === currentTransaction.categoryId)?.name || 'Selecione'
                  : incomeCategories.find(cat => cat.id === currentTransaction.categoryId)?.name || 'Selecione'
                }
              </Text>
            </TouchableOpacity>
            
            <TextInput
              label="Observações"
              value={currentTransaction.notes}
              onChangeText={text => setCurrentTransaction({ ...currentTransaction, notes: text })}
              style={styles.input}
              multiline
              numberOfLines={3}
              placeholder="Observações adicionais"
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setTransactionDialogVisible(false)}>Cancelar</Button>
            <Button onPress={handleSaveTransaction}>Salvar</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      {/* Diálogo para escolher categoria */}
      <Portal>
        <Dialog visible={categoryDialogVisible} onDismiss={() => setCategoryDialogVisible(false)}>
          <Dialog.Title>Selecionar Categoria</Dialog.Title>
          <Dialog.Content>
            <FlatList
              data={currentTransaction.type === 'expense' ? expenseCategories : incomeCategories}
              keyExtractor={item => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.categoryItem,
                    currentTransaction.categoryId === item.id && styles.selectedCategory
                  ]}
                  onPress={() => {
                    setCurrentTransaction({ ...currentTransaction, categoryId: item.id });
                    setCategoryDialogVisible(false);
                  }}
                >
                  <View style={[styles.categoryColor, { backgroundColor: item.color }]} />
                  <Text style={styles.categoryItemText}>{item.name}</Text>
                </TouchableOpacity>
              )}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setCategoryDialogVisible(false)}>Cancelar</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      {/* Diálogo de confirmação de exclusão */}
      <Portal>
        <Dialog visible={deleteDialogVisible} onDismiss={() => setDeleteDialogVisible(false)}>
          <Dialog.Title>Confirmar Exclusão</Dialog.Title>
          <Dialog.Content>
            <Paragraph>
              Tem certeza que deseja excluir esta transação? Esta ação não poderá ser desfeita.
            </Paragraph>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeleteDialogVisible(false)}>Cancelar</Button>
            <Button onPress={handleDeleteTransaction} color={theme.colors.error}>Excluir</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filterContainer: {
    marginBottom: 16,
  },
  searchBar: {
    marginBottom: 8,
  },
  filterButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  filterButton: {
    flex: 1,
    marginHorizontal: 4,
  },
  listContent: {
    paddingBottom: 80,
  },
  transactionCard: {
    marginBottom: 8,
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  transactionInfo: {
    flex: 1,
  },
  transactionAmount: {
    alignItems: 'flex-end',
  },
  transactionDate: {
    fontSize: 12,
    opacity: 0.7,
  },
  transactionDescription: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 4,
  },
  amountText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  incomeText: {
    color: '#4CAF50',
  },
  expenseText: {
    color: '#F44336',
  },
  categoryChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    marginTop: 4,
  },
  categoryText: {
    fontSize: 12,
  },
  notesText: {
    marginTop: 8,
    fontSize: 14,
    fontStyle: 'italic',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 8,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    opacity: 0.7,
  },
  input: {
    marginBottom: 16,
    backgroundColor: 'transparent',
  },
  radioButtonRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  radioButtonContainer: {
    flex: 1,
  },
  radioLabel: {
    fontSize: 14,
  },
  datePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  datePickerLabel: {
    fontSize: 14,
    marginRight: 8,
  },
  datePickerValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  categoryPickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  categoryPickerLabel: {
    fontSize: 14,
    marginRight: 8,
  },
  categoryPickerValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 4,
  },
  selectedCategory: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  categoryColor: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 12,
  },
  categoryItemText: {
    fontSize: 16,
  },
});

export default TransactionsListView; 