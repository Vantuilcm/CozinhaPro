import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, FlatList, TextInput } from 'react-native';
import { Card, Text, IconButton, Button, FAB, Dialog, Portal, RadioButton, Title, Paragraph, Divider, Badge } from 'react-native-paper';
import { useCashFlow } from '../../hooks/useCashFlow';
import { useTheme } from '../../contexts/ThemeContext';
import ColorPicker from 'react-native-wheel-color-picker';

const ExpenseCategoryManager = () => {
  const { theme } = useTheme();
  const { 
    expenseCategories, 
    incomeCategories, 
    addExpenseCategory, 
    updateExpenseCategory, 
    deleteExpenseCategory,
    addIncomeCategory,
    updateIncomeCategory,
    deleteIncomeCategory
  } = useCashFlow();
  
  const [activeType, setActiveType] = useState('expense');
  const [dialogVisible, setDialogVisible] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [currentCategory, setCurrentCategory] = useState({
    name: '',
    color: '#FF5252',
    budget: '0'
  });
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [colorPickerVisible, setColorPickerVisible] = useState(false);
  
  // Manipuladores de eventos
  const handleAddCategory = () => {
    setCurrentCategory({
      name: '',
      color: activeType === 'expense' ? '#FF5252' : '#4CAF50',
      budget: '0'
    });
    setIsEditMode(false);
    setDialogVisible(true);
  };
  
  const handleEditCategory = (category) => {
    setCurrentCategory({
      ...category,
      budget: category.budget ? category.budget.toString() : '0'
    });
    setIsEditMode(true);
    setDialogVisible(true);
  };
  
  const handleSaveCategory = () => {
    // Validação básica
    if (!currentCategory.name) {
      return;
    }
    
    const categoryData = {
      ...currentCategory,
      budget: parseFloat(currentCategory.budget || 0)
    };
    
    if (isEditMode) {
      if (activeType === 'expense') {
        updateExpenseCategory(currentCategory.id, categoryData);
      } else {
        updateIncomeCategory(currentCategory.id, categoryData);
      }
    } else {
      if (activeType === 'expense') {
        addExpenseCategory(categoryData);
      } else {
        addIncomeCategory(categoryData);
      }
    }
    
    setDialogVisible(false);
  };
  
  const handleConfirmDelete = (category) => {
    setCategoryToDelete(category);
    setDeleteDialogVisible(true);
  };
  
  const handleDeleteCategory = () => {
    if (categoryToDelete) {
      if (activeType === 'expense') {
        deleteExpenseCategory(categoryToDelete.id);
      } else {
        deleteIncomeCategory(categoryToDelete.id);
      }
      setDeleteDialogVisible(false);
      setCategoryToDelete(null);
    }
  };
  
  const onColorChange = (color) => {
    setCurrentCategory({ ...currentCategory, color });
  };

  // Renderizadores
  const renderCategoryItem = ({ item }) => (
    <Card style={styles.categoryCard}>
      <Card.Content style={styles.categoryCardContent}>
        <View style={styles.categoryHeader}>
          <View style={styles.categoryInfo}>
            <View style={[styles.colorDot, { backgroundColor: item.color }]} />
            <Text style={styles.categoryName}>{item.name}</Text>
          </View>
          
          {activeType === 'expense' && item.budget > 0 && (
            <Badge style={[styles.budgetBadge, { backgroundColor: theme.colors.primary + '30' }]}>
              R$ {item.budget.toFixed(2)}
            </Badge>
          )}
        </View>
        
        <View style={styles.actionButtons}>
          <IconButton
            icon="pencil"
            size={20}
            onPress={() => handleEditCategory(item)}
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

  return (
    <View style={styles.container}>
      <Card style={styles.typeSelector}>
        <Card.Content>
          <RadioButton.Group
            onValueChange={value => setActiveType(value)}
            value={activeType}
          >
            <View style={styles.radioButtonRow}>
              <RadioButton.Item
                label="Categorias de Despesa"
                value="expense"
                labelStyle={styles.radioLabel}
              />
              <RadioButton.Item
                label="Categorias de Receita"
                value="income"
                labelStyle={styles.radioLabel}
              />
            </View>
          </RadioButton.Group>
        </Card.Content>
      </Card>
      
      <View style={styles.headerContainer}>
        <Text style={styles.sectionTitle}>
          {activeType === 'expense' ? 'Categorias de Despesa' : 'Categorias de Receita'}
        </Text>
        <Text style={styles.categoriesCount}>
          {activeType === 'expense' 
            ? `${expenseCategories.length} categorias` 
            : `${incomeCategories.length} categorias`}
        </Text>
      </View>
      
      <FlatList
        data={activeType === 'expense' ? expenseCategories : incomeCategories}
        renderItem={renderCategoryItem}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
      
      <FAB
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        icon="plus"
        onPress={handleAddCategory}
      />
      
      {/* Diálogo para adicionar/editar categoria */}
      <Portal>
        <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)}>
          <Dialog.Title>
            {isEditMode 
              ? activeType === 'expense' ? 'Editar Categoria de Despesa' : 'Editar Categoria de Receita'
              : activeType === 'expense' ? 'Nova Categoria de Despesa' : 'Nova Categoria de Receita'
            }
          </Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Nome da Categoria"
              value={currentCategory.name}
              onChangeText={text => setCurrentCategory({ ...currentCategory, name: text })}
              style={styles.input}
              placeholder="Ex: Aluguel"
            />
            
            <View style={styles.colorPickerContainer}>
              <Text style={styles.colorPickerLabel}>Cor:</Text>
              <Button 
                mode="outlined" 
                onPress={() => setColorPickerVisible(true)}
                style={[styles.colorButton, { borderColor: currentCategory.color }]}
              >
                <View style={[styles.colorPreview, { backgroundColor: currentCategory.color }]} />
                <Text style={{ color: currentCategory.color }}>{currentCategory.color}</Text>
              </Button>
            </View>
            
            {activeType === 'expense' && (
              <TextInput
                label="Orçamento (opcional)"
                value={currentCategory.budget}
                onChangeText={text => {
                  // Permitir apenas números e ponto
                  const filteredText = text.replace(/[^0-9.]/g, '');
                  setCurrentCategory({ ...currentCategory, budget: filteredText });
                }}
                keyboardType="numeric"
                style={styles.input}
                placeholder="0.00"
              />
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)}>Cancelar</Button>
            <Button onPress={handleSaveCategory}>Salvar</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      {/* Diálogo do seletor de cores */}
      <Portal>
        <Dialog visible={colorPickerVisible} onDismiss={() => setColorPickerVisible(false)}>
          <Dialog.Title>Escolha uma cor</Dialog.Title>
          <Dialog.Content>
            <View style={styles.colorPickerWrapper}>
              <ColorPicker
                color={currentCategory.color}
                onColorChange={onColorChange}
                thumbSize={30}
                sliderSize={20}
                noSnap={true}
                row={false}
              />
            </View>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setColorPickerVisible(false)}>OK</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      {/* Diálogo de confirmação de exclusão */}
      <Portal>
        <Dialog visible={deleteDialogVisible} onDismiss={() => setDeleteDialogVisible(false)}>
          <Dialog.Title>Confirmar Exclusão</Dialog.Title>
          <Dialog.Content>
            <Paragraph>
              Tem certeza que deseja excluir esta categoria? Esta ação não poderá ser desfeita.
              {'\n\n'}
              Nota: Transações existentes com esta categoria não serão excluídas, mas perderão a referência à categoria.
            </Paragraph>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeleteDialogVisible(false)}>Cancelar</Button>
            <Button onPress={handleDeleteCategory} color={theme.colors.error}>Excluir</Button>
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
  typeSelector: {
    marginBottom: 16,
  },
  radioButtonRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  radioLabel: {
    fontSize: 14,
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  categoriesCount: {
    fontSize: 14,
    opacity: 0.7,
  },
  listContent: {
    paddingBottom: 80,
  },
  categoryCard: {
    marginBottom: 8,
  },
  categoryCardContent: {
    padding: 8,
    paddingLeft: 16,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  colorDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginRight: 12,
  },
  categoryName: {
    fontSize: 16,
  },
  budgetBadge: {
    marginRight: 8,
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
  input: {
    marginBottom: 16,
    backgroundColor: 'transparent',
  },
  colorPickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  colorPickerLabel: {
    fontSize: 16,
    marginRight: 16,
  },
  colorButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorPreview: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginRight: 8,
  },
  colorPickerWrapper: {
    height: 250,
  },
});

export default ExpenseCategoryManager; 