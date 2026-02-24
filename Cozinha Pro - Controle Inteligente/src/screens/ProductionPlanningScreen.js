import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Card, Title, Paragraph, Button, TextInput, Text, DataTable, FAB, Dialog, Portal, IconButton, Chip, SegmentedButtons, Divider, ActivityIndicator, List } from 'react-native-paper';
import { useRecipes } from '../hooks/useRecipes';
import { useInventory } from '../hooks/useInventory';
import { useTheme } from '../contexts/ThemeContext';
import RecipeManager from '../components/RecipeManager';
import ProductionCalendar from '../components/ProductionCalendar';
import ProductionTimer from '../components/ProductionTimer';
import IngredientCalculator from '../components/IngredientCalculator';
import theme from '../theme';
import ProductionDashboard from '../components/ProductionDashboard';

const ProductionPlanningScreen = () => {
  // Hooks para receitas e inventário
  const { recipes, loading: recipesLoading, addRecipe, updateRecipe, deleteRecipe, getRecipeById, checkIngredientsAvailability } = useRecipes();
  const { loading: inventoryLoading } = useInventory();
  const { theme } = useTheme();

  // State for production items
  const [productionItems, setProductionItems] = useState([
    { id: '1', name: 'Bolo de Chocolate', recipeId: null, quantity: 5, date: '2023-07-15', status: 'pending', client: 'Maria Silva', notes: 'Com cobertura de brigadeiro' },
    { id: '2', name: 'Cupcakes', recipeId: null, quantity: 24, date: '2023-07-16', status: 'in_progress', client: 'João Pereira', notes: 'Metade baunilha, metade chocolate' },
    { id: '3', name: 'Torta de Limão', recipeId: null, quantity: 2, date: '2023-07-17', status: 'completed', client: 'Ana Souza', notes: 'Sem açúcar' },
    { id: '4', name: 'Pão de Queijo', recipeId: null, quantity: 50, date: '2023-07-15', status: 'pending', client: 'Restaurante Sabor', notes: 'Entregar até 9h' },
    { id: '5', name: 'Cookies', recipeId: null, quantity: 30, date: '2023-07-18', status: 'pending', client: 'Café Central', notes: 'Cookies grandes' },
  ]);
  
  // State for new production item
  const [newItem, setNewItem] = useState({
    name: '',
    recipeId: null,
    quantity: '',
    date: new Date().toISOString().split('T')[0],
    status: 'pending',
    client: '',
    notes: ''
  });
  
  // Dialog visibility
  const [dialogVisible, setDialogVisible] = useState(false);
  const [editDialogVisible, setEditDialogVisible] = useState(false);
  const [currentEditItem, setCurrentEditItem] = useState(null);
  const [recipeDialogVisible, setRecipeDialogVisible] = useState(false);
  const [currentRecipe, setCurrentRecipe] = useState(null);
  const [recipeListDialogVisible, setRecipeListDialogVisible] = useState(false);
  const [ingredientsDialogVisible, setIngredientsDialogVisible] = useState(false);
  const [currentIngredientsCheck, setCurrentIngredientsCheck] = useState(null);
  
  // Filter state
  const [dateFilter, setDateFilter] = useState('today');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState('list'); // 'list', 'calendar', 'timer', ou 'ingredients'
  
  // Novos estados para as novas funcionalidades
  const [selectedRecipes, setSelectedRecipes] = useState([]);
  const [shoppingList, setShoppingList] = useState([]);
  const [shoppingListDialogVisible, setShoppingListDialogVisible] = useState(false);
  const [timerRecipe, setTimerRecipe] = useState(null);
  const [productionTimeLog, setProductionTimeLog] = useState([]);
  const [timeLogDialogVisible, setTimeLogDialogVisible] = useState(false);
  
  // Handle creating/editing recipe
  const openRecipeDialog = (recipe = null) => {
    setCurrentRecipe(recipe);
    setRecipeDialogVisible(true);
  };
  
  const handleSaveRecipe = async (recipeData) => {
    try {
      if (currentRecipe) {
        // Update existing recipe
        await updateRecipe(currentRecipe.id, recipeData);
      } else {
        // Create new recipe
        await addRecipe(recipeData);
      }
      setRecipeDialogVisible(false);
      setCurrentRecipe(null);
    } catch (error) {
      console.error('Erro ao salvar receita:', error);
    }
  };
  
  const openRecipeList = () => {
    setRecipeListDialogVisible(true);
  };
  
  const selectRecipeForItem = (recipeId) => {
    if (editDialogVisible && currentEditItem) {
      // Selecting recipe for existing item
      const recipe = recipes.find(r => r.id === recipeId);
      setCurrentEditItem({
        ...currentEditItem,
        recipeId,
        name: recipe ? recipe.name : currentEditItem.name
      });
    } else {
      // Selecting recipe for new item
      const recipe = recipes.find(r => r.id === recipeId);
      setNewItem({
        ...newItem,
        recipeId,
        name: recipe ? recipe.name : newItem.name
      });
    }
    setRecipeListDialogVisible(false);
  };
  
  // Check ingredients availability
  const checkIngredients = (itemId) => {
    const item = productionItems.find(i => i.id === itemId);
    if (!item || !item.recipeId) return;
    
    const result = checkIngredientsAvailability(item.recipeId, item.quantity);
    setCurrentIngredientsCheck({
      itemName: item.name,
      itemQuantity: item.quantity,
      ...result
    });
    setIngredientsDialogVisible(true);
  };
  
  // Add new production item
  const addProductionItem = () => {
    if (newItem.name && newItem.quantity && newItem.date) {
      setProductionItems([...productionItems, { ...newItem, id: Date.now().toString(), quantity: parseInt(newItem.quantity) }]);
      setNewItem({
        name: '',
        recipeId: null,
        quantity: '',
        date: new Date().toISOString().split('T')[0],
        status: 'pending',
        client: '',
        notes: ''
      });
      setDialogVisible(false);
    }
  };
  
  // Edit production item
  const startEditItem = (item) => {
    setCurrentEditItem(item);
    setEditDialogVisible(true);
  };
  
  const saveEditItem = () => {
    if (currentEditItem) {
      setProductionItems(productionItems.map(item => 
        item.id === currentEditItem.id ? currentEditItem : item
      ));
      setEditDialogVisible(false);
      setCurrentEditItem(null);
    }
  };
  
  // Remove production item
  const removeProductionItem = (id) => {
    setProductionItems(productionItems.filter(item => item.id !== id));
  };
  
  // Update item status
  const updateItemStatus = (id, status) => {
    setProductionItems(productionItems.map(item => 
      item.id === id ? { ...item, status } : item
    ));
  };
  
  // Métodos para o Calendário de Produção
  const handleCalendarItemPress = (item) => {
    setCurrentEditItem(item);
    setEditDialogVisible(true);
  };
  
  // Métodos para o Timer de Produção
  const selectRecipeForTimer = (recipeId) => {
    const recipe = recipes.find(r => r.id === recipeId);
    if (recipe) {
      setTimerRecipe(recipe);
      setViewMode('timer');
    }
  };
  
  const handleTimerComplete = (result) => {
    setProductionTimeLog([...productionTimeLog, result]);
    // Voltar para a lista de receitas
    setViewMode('list');
    setTimerRecipe(null);
  };
  
  const saveTimeLog = (logs) => {
    setProductionTimeLog([...productionTimeLog, { logs, timestamp: new Date().toISOString() }]);
  };
  
  // Métodos para o Calculador de Ingredientes
  const toggleRecipeSelection = (recipeId) => {
    if (selectedRecipes.includes(recipeId)) {
      setSelectedRecipes(selectedRecipes.filter(id => id !== recipeId));
    } else {
      setSelectedRecipes([...selectedRecipes, recipeId]);
    }
  };
  
  const handleGenerateShoppingList = (missingItems) => {
    setShoppingList(missingItems);
    setShoppingListDialogVisible(true);
  };
  
  // Filter production items by date and status
  const getFilteredItems = () => {
    let filtered = [...productionItems];
    
    // Apply date filter
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);
    
    if (dateFilter === 'today') {
      filtered = filtered.filter(item => {
        const itemDate = new Date(item.date);
        itemDate.setHours(0, 0, 0, 0);
        return itemDate.getTime() === today.getTime();
      });
    } else if (dateFilter === 'tomorrow') {
      filtered = filtered.filter(item => {
        const itemDate = new Date(item.date);
        itemDate.setHours(0, 0, 0, 0);
        return itemDate.getTime() === tomorrow.getTime();
      });
    } else if (dateFilter === 'week') {
      filtered = filtered.filter(item => {
        const itemDate = new Date(item.date);
        itemDate.setHours(0, 0, 0, 0);
        return itemDate >= today && itemDate < nextWeek;
      });
    }
    
    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(item => item.status === statusFilter);
    }
    
    // Sort by date
    return filtered.sort((a, b) => new Date(a.date) - new Date(b.date));
  };
  
  // Get status label
  const getStatusLabel = (status) => {
    switch (status) {
      case 'pending':
        return 'Pendente';
      case 'in_progress':
        return 'Em Produção';
      case 'completed':
        return 'Concluído';
      default:
        return status;
    }
  };
  
  // Get status color
  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return theme.colors.warning;
      case 'in_progress':
        return theme.colors.info;
      case 'completed':
        return theme.colors.success;
      default:
        return theme.colors.text;
    }
  };
  
  // Calculate production summary
  const getProductionSummary = () => {
    const pending = productionItems.filter(item => item.status === 'pending').length;
    const inProgress = productionItems.filter(item => item.status === 'in_progress').length;
    const completed = productionItems.filter(item => item.status === 'completed').length;
    
    return { pending, inProgress, completed };
  };
  
  const summary = getProductionSummary();
  const filteredItems = getFilteredItems();
  
  // Handlers for ProductionDashboard
  const handleAddItem = () => {
    setDialogVisible(true);
  };
  
  const handleEditItem = (item) => {
    setCurrentEditItem(item);
    setEditDialogVisible(true);
  };
  
  const handleUpdateStatus = (id, status) => {
    setProductionItems(productionItems.map(item => 
      item.id === id ? { ...item, status } : item
    ));
  };
  
  const handleDeleteItem = (id) => {
    setProductionItems(productionItems.filter(item => item.id !== id));
  };
  
  const handleCheckIngredients = (itemId) => {
    const item = productionItems.find(i => i.id === itemId);
    if (!item || !item.recipeId) return;
    
    const result = checkIngredientsAvailability(item.recipeId, item.quantity);
    setCurrentIngredientsCheck({
      itemName: item.name,
      itemQuantity: item.quantity,
      ...result
    });
    setIngredientsDialogVisible(true);
  };
  
  const handleStartTimer = (recipeId) => {
    // Implementar lógica para iniciar o timer com o ID da receita
    console.log('Iniciar timer para a receita:', recipeId);
  };
  
  return (
    <View style={styles.container}>
      <ProductionDashboard 
        productionItems={productionItems}
        onAddItem={handleAddItem}
        onEditItem={handleEditItem}
        onUpdateStatus={handleUpdateStatus}
        onDeleteItem={handleDeleteItem}
        onCheckIngredients={handleCheckIngredients}
        onStartTimer={handleStartTimer}
      />
      
      {/* Dialog para adicionar item de produção */}
      <Portal>
        <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)} style={styles.dialog}>
          <Dialog.Title>Adicionar Item de Produção</Dialog.Title>
          <Dialog.Content>
            <View style={styles.recipeSelection}>
              <RecipeDialogContent 
                item={newItem}
                setItem={setNewItem}
                openRecipeList={openRecipeList}
              />
            </View>
          </Dialog.Content>
          <Dialog.Actions>
            <DialogActions 
              onCancel={() => setDialogVisible(false)}
              onConfirm={addProductionItem}
              confirmLabel="Adicionar"
            />
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      {/* Dialog para editar item de produção */}
      <Portal>
        <Dialog visible={editDialogVisible} onDismiss={() => setEditDialogVisible(false)} style={styles.dialog}>
          <Dialog.Title>Editar Item de Produção</Dialog.Title>
          <Dialog.Content>
            {currentEditItem && (
              <RecipeDialogContent 
                item={currentEditItem}
                setItem={setCurrentEditItem}
                openRecipeList={openRecipeList}
              />
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <DialogActions 
              onCancel={() => setEditDialogVisible(false)}
              onConfirm={saveEditItem}
              confirmLabel="Salvar"
            />
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      {/* Dialog para selecionar receita */}
      <Portal>
        <Dialog visible={recipeListDialogVisible} onDismiss={() => setRecipeListDialogVisible(false)} style={styles.dialog}>
          <Dialog.Title>Selecionar Receita</Dialog.Title>
          <Dialog.Content>
            <RecipeListContent 
              recipes={recipes}
              loading={recipesLoading}
              onSelectRecipe={selectRecipeForItem}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <DialogActions 
              onCancel={() => setRecipeListDialogVisible(false)}
              onAlternate={() => {
                setRecipeListDialogVisible(false);
                openRecipeDialog();
              }}
              alternateLabel="Nova Receita"
              alternateIcon="plus"
            />
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      {/* Dialog para criar/editar receita */}
      <Portal>
        <Dialog visible={recipeDialogVisible} onDismiss={() => setRecipeDialogVisible(false)} style={styles.fullScreenDialog}>
          <Dialog.Title>{currentRecipe ? 'Editar Receita' : 'Nova Receita'}</Dialog.Title>
          <Dialog.Content>
            <RecipeManager 
              recipe={currentRecipe} 
              onSave={handleSaveRecipe} 
              onCancel={() => setRecipeDialogVisible(false)} 
            />
          </Dialog.Content>
        </Dialog>
      </Portal>
      
      {/* Dialog para verificar disponibilidade de ingredientes */}
      <Portal>
        <Dialog visible={ingredientsDialogVisible} onDismiss={() => setIngredientsDialogVisible(false)} style={styles.dialog}>
          <Dialog.Title>Verificação de Ingredientes</Dialog.Title>
          <Dialog.Content>
            <IngredientsCheckContent 
              check={currentIngredientsCheck}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <DialogActions 
              onCancel={() => setIngredientsDialogVisible(false)}
              cancelLabel="Fechar"
            />
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
};

// Componente para o conteúdo do diálogo de receita
const RecipeDialogContent = ({ item, setItem, openRecipeList, recipes = [] }) => {
  const { TextInput } = require('react-native-paper');
  const { View, StyleSheet } = require('react-native');
  const { Text, Button, IconButton } = require('react-native-paper');
  
  return (
    <>
      <View style={localStyles.recipeSelection}>
        <Text style={localStyles.recipeLabel}>Receita:</Text>
        {item.recipeId ? (
          <View style={localStyles.selectedRecipeContainer}>
            <Text style={localStyles.selectedRecipe}>
              {recipes.find(r => r.id === item.recipeId)?.name || 'Receita selecionada'}
            </Text>
            <IconButton icon="close" size={20} onPress={() => setItem({...item, recipeId: null})} />
          </View>
        ) : (
          <Button 
            mode="outlined" 
            icon="book" 
            onPress={openRecipeList}
            style={localStyles.recipeButton}
          >
            Selecionar Receita
          </Button>
        )}
      </View>
      
      <TextInput
        label="Nome do Item*"
        value={item.name}
        onChangeText={(text) => setItem({...item, name: text})}
        style={localStyles.input}
        mode="outlined"
      />
      
      <TextInput
        label="Quantidade*"
        value={item.quantity?.toString() || ''}
        onChangeText={(text) => setItem({...item, quantity: text})}
        style={localStyles.input}
        keyboardType="numeric"
        mode="outlined"
      />
      
      <TextInput
        label="Data*"
        value={item.date}
        onChangeText={(text) => setItem({...item, date: text})}
        style={localStyles.input}
        mode="outlined"
      />
      
      <TextInput
        label="Cliente"
        value={item.client}
        onChangeText={(text) => setItem({...item, client: text})}
        style={localStyles.input}
        mode="outlined"
      />
      
      <TextInput
        label="Observações"
        value={item.notes}
        onChangeText={(text) => setItem({...item, notes: text})}
        style={localStyles.input}
        multiline
        numberOfLines={3}
        mode="outlined"
      />
    </>
  );
};

// Componente para o conteúdo do diálogo de lista de receitas
const RecipeListContent = ({ recipes, loading, onSelectRecipe }) => {
  const { View, StyleSheet, ScrollView } = require('react-native');
  const { ActivityIndicator, Paragraph, List } = require('react-native-paper');
  const { useTheme } = require('../contexts/ThemeContext');
  const { theme } = useTheme();
  
  if (loading) {
    return <ActivityIndicator size="large" color={theme.colors.primary} style={localStyles.loader} />;
  }
  
  if (!recipes || recipes.length === 0) {
    return <Paragraph style={localStyles.emptyText}>Nenhuma receita cadastrada</Paragraph>;
  }
  
  return (
    <ScrollView style={localStyles.recipeList}>
      {recipes.map(recipe => (
        <List.Item
          key={recipe.id}
          title={recipe.name}
          description={`Rendimento: ${recipe.yield || '-'} porções | Dificuldade: ${
            recipe.difficulty === 'easy' ? 'Fácil' : 
            recipe.difficulty === 'medium' ? 'Média' : 'Difícil'
          }`}
          left={props => <List.Icon {...props} icon="food" />}
          onPress={() => onSelectRecipe(recipe.id)}
          style={localStyles.recipeItem}
        />
      ))}
    </ScrollView>
  );
};

// Componente para o conteúdo do diálogo de verificação de ingredientes
const IngredientsCheckContent = ({ check }) => {
  const { View, StyleSheet } = require('react-native');
  const { Paragraph, IconButton, DataTable } = require('react-native-paper');
  const { useTheme } = require('../contexts/ThemeContext');
  const { theme } = useTheme();
  
  if (!check) return null;
  
  return (
    <>
      <Paragraph style={localStyles.ingredientsCheckTitle}>
        Item: {check.itemName} ({check.itemQuantity} unidades)
      </Paragraph>
      
      {check.available ? (
        <View style={localStyles.availabilityContainer}>
          <IconButton icon="check-circle" size={40} color={theme.colors.success} />
          <Paragraph style={[localStyles.availabilityText, { color: theme.colors.success }]}>
            Todos os ingredientes disponíveis em estoque!
          </Paragraph>
        </View>
      ) : (
        <>
          <View style={localStyles.availabilityContainer}>
            <IconButton icon="alert-circle" size={40} color={theme.colors.warning} />
            <Paragraph style={[localStyles.availabilityText, { color: theme.colors.warning }]}>
              Alguns ingredientes estão em falta no estoque
            </Paragraph>
          </View>
          
          <DataTable>
            <DataTable.Header>
              <DataTable.Title>Ingrediente</DataTable.Title>
              <DataTable.Title numeric>Necessário</DataTable.Title>
              <DataTable.Title numeric>Disponível</DataTable.Title>
            </DataTable.Header>
            
            {check.missing.map((item, index) => (
              <DataTable.Row key={index}>
                <DataTable.Cell>{item.name}</DataTable.Cell>
                <DataTable.Cell numeric>{`${item.required} ${item.unit}`}</DataTable.Cell>
                <DataTable.Cell numeric>{`${item.available} ${item.unit}`}</DataTable.Cell>
              </DataTable.Row>
            ))}
          </DataTable>
        </>
      )}
    </>
  );
};

// Componente para ações de diálogo padronizadas
const DialogActions = ({ onCancel, onConfirm, onAlternate, cancelLabel = "Cancelar", confirmLabel, alternateLabel, alternateIcon }) => {
  const { Button } = require('react-native-paper');
  
  return (
    <>
      <Button onPress={onCancel}>{cancelLabel}</Button>
      {onConfirm && <Button onPress={onConfirm}>{confirmLabel}</Button>}
      {onAlternate && (
        <Button 
          icon={alternateIcon} 
          onPress={onAlternate}
        >
          {alternateLabel}
        </Button>
      )}
    </>
  );
};

const localStyles = StyleSheet.create({
  recipeSelection: {
    marginBottom: 16,
  },
  recipeLabel: {
    fontSize: 16,
    marginBottom: 8,
  },
  selectedRecipeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    padding: 8,
  },
  selectedRecipe: {
    fontSize: 16,
    flex: 1,
  },
  recipeButton: {
    marginVertical: 8,
  },
  input: {
    marginBottom: 12,
  },
  loader: {
    margin: 20,
  },
  recipeList: {
    maxHeight: 300,
  },
  recipeItem: {
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  emptyText: {
    fontSize: 16,
    opacity: 0.7,
    textAlign: 'center',
  },
  ingredientsCheckTitle: {
    fontSize: 16,
    marginBottom: 16,
    fontWeight: 'bold',
  },
  availabilityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  availabilityText: {
    fontSize: 16,
    flex: 1,
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  dialog: {
    maxHeight: '80%',
  },
  fullScreenDialog: {
    maxHeight: '90%',
    marginHorizontal: 0,
  },
});

export default ProductionPlanningScreen;