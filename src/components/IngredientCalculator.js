import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, DataTable, Surface, TextInput, Button, Chip, Divider, Title, useTheme as usePaperTheme } from 'react-native-paper';
import { useTheme } from '../contexts/ThemeContext';
import { useInventory } from '../hooks/useInventory';
import { useRecipes } from '../hooks/useRecipes';

const IngredientCalculator = ({ selectedRecipes = [], onGenerateShoppingList }) => {
  const { theme } = useTheme();
  const paperTheme = usePaperTheme();
  const { inventory } = useInventory();
  const { recipes } = useRecipes();
  
  const [quantities, setQuantities] = useState({});
  const [calculatedIngredients, setCalculatedIngredients] = useState([]);
  const [totalCost, setTotalCost] = useState(0);
  const [missingIngredients, setMissingIngredients] = useState([]);

  // Inicializar as quantidades para as receitas selecionadas
  useEffect(() => {
    const initialQuantities = {};
    selectedRecipes.forEach(recipeId => {
      initialQuantities[recipeId] = 1;
    });
    setQuantities(initialQuantities);
  }, [selectedRecipes]);

  // Recalcular ingredientes quando as quantidades mudarem
  useEffect(() => {
    if (selectedRecipes.length > 0) {
      calculateIngredients();
    }
  }, [quantities, selectedRecipes, inventory]);

  const updateQuantity = (recipeId, value) => {
    const numValue = parseInt(value) || 1;
    setQuantities(prev => ({
      ...prev,
      [recipeId]: numValue
    }));
  };

  const calculateIngredients = () => {
    if (!selectedRecipes.length) {
      setCalculatedIngredients([]);
      setTotalCost(0);
      setMissingIngredients([]);
      return;
    }

    // Mapa para armazenar ingredientes agrupados
    const ingredientMap = {};
    let calculatedTotalCost = 0;
    
    // Para cada receita selecionada
    selectedRecipes.forEach(recipeId => {
      const recipe = recipes.find(r => r.id === recipeId);
      if (!recipe || !recipe.ingredients) return;
      
      const quantity = quantities[recipeId] || 1;
      
      // Para cada ingrediente na receita
      recipe.ingredients.forEach(ingredient => {
        const requiredQuantity = ingredient.quantity * quantity;
        const ingredientCost = (ingredient.cost || 0) * requiredQuantity;
        calculatedTotalCost += ingredientCost;
        
        const key = `${ingredient.name}_${ingredient.unit}`;
        
        if (ingredientMap[key]) {
          ingredientMap[key].quantity += requiredQuantity;
          ingredientMap[key].cost += ingredientCost;
          // Adicionar esta receita à lista de receitas que usam este ingrediente
          if (!ingredientMap[key].recipes.includes(recipe.name)) {
            ingredientMap[key].recipes.push(recipe.name);
          }
        } else {
          ingredientMap[key] = {
            id: ingredient.id,
            name: ingredient.name,
            quantity: requiredQuantity,
            unit: ingredient.unit,
            cost: ingredientCost,
            recipes: [recipe.name]
          };
        }
      });
    });
    
    // Converter o mapa em array
    const calculated = Object.values(ingredientMap);
    
    // Verificar quais ingredientes estão em falta no estoque
    const missing = checkMissingIngredients(calculated);
    
    setCalculatedIngredients(calculated);
    setTotalCost(calculatedTotalCost);
    setMissingIngredients(missing);
  };

  const checkMissingIngredients = (ingredients) => {
    if (!inventory) return [];
    
    return ingredients.filter(ingredient => {
      // Encontrar o item correspondente no inventário
      const inventoryItem = inventory.find(item => 
        item.id === ingredient.id || item.name === ingredient.name
      );
      
      // Se não existir no inventário ou a quantidade em estoque for menor que a necessária
      return !inventoryItem || inventoryItem.quantity < ingredient.quantity;
    }).map(ingredient => {
      // Encontrar o item correspondente no inventário
      const inventoryItem = inventory.find(item => 
        item.id === ingredient.id || item.name === ingredient.name
      );
      
      return {
        ...ingredient,
        inStock: inventoryItem ? inventoryItem.quantity : 0,
        missing: inventoryItem 
          ? Math.max(0, ingredient.quantity - inventoryItem.quantity) 
          : ingredient.quantity
      };
    });
  };

  const generateShoppingList = () => {
    if (onGenerateShoppingList && missingIngredients.length > 0) {
      onGenerateShoppingList(missingIngredients);
    }
  };

  const formatCurrency = (value) => {
    const number = parseFloat(value);
    if (isNaN(number)) return 'R$ 0,00';
    return `R$ ${number.toFixed(2)}`.replace('.', ',');
  };

  if (selectedRecipes.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>
          Selecione uma ou mais receitas para calcular ingredientes.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Title style={styles.title}>Receitas Selecionadas</Title>
      
      <Surface style={styles.recipesContainer}>
        {selectedRecipes.map(recipeId => {
          const recipe = recipes.find(r => r.id === recipeId);
          if (!recipe) return null;
          
          return (
            <View key={recipeId} style={styles.recipeItem}>
              <View style={styles.recipeInfo}>
                <Text style={styles.recipeName}>{recipe.name}</Text>
                <Chip style={styles.yieldChip}>{recipe.yield} porções</Chip>
              </View>
              
              <View style={styles.quantityContainer}>
                <Text style={styles.quantityLabel}>Quantidade:</Text>
                <TextInput
                  value={quantities[recipeId]?.toString() || '1'}
                  onChangeText={(value) => updateQuantity(recipeId, value)}
                  keyboardType="numeric"
                  mode="outlined"
                  style={styles.quantityInput}
                  dense
                />
              </View>
            </View>
          );
        })}
      </Surface>
      
      <Title style={styles.ingredientsTitle}>Ingredientes Necessários</Title>
      
      <Surface style={styles.ingredientsContainer}>
        <DataTable>
          <DataTable.Header>
            <DataTable.Title>Ingrediente</DataTable.Title>
            <DataTable.Title numeric>Quantidade</DataTable.Title>
            <DataTable.Title numeric>Custo</DataTable.Title>
          </DataTable.Header>
          
          <ScrollView style={styles.ingredientsList}>
            {calculatedIngredients.map((ingredient, index) => (
              <DataTable.Row 
                key={index}
                style={missingIngredients.some(
                  item => item.name === ingredient.name && item.unit === ingredient.unit
                ) ? styles.missingRow : null}
              >
                <DataTable.Cell>
                  <View>
                    <Text>{ingredient.name}</Text>
                    <Text style={styles.recipesUsed}>
                      {ingredient.recipes.join(', ')}
                    </Text>
                  </View>
                </DataTable.Cell>
                <DataTable.Cell numeric>
                  {`${ingredient.quantity.toFixed(2)} ${ingredient.unit}`}
                </DataTable.Cell>
                <DataTable.Cell numeric>
                  {formatCurrency(ingredient.cost)}
                </DataTable.Cell>
              </DataTable.Row>
            ))}
          </ScrollView>
          
          <Divider style={styles.divider} />
          
          <DataTable.Row style={styles.totalRow}>
            <DataTable.Cell>
              <Text style={styles.totalLabel}>Total</Text>
            </DataTable.Cell>
            <DataTable.Cell>
              <Text></Text>
            </DataTable.Cell>
            <DataTable.Cell numeric>
              <Text style={styles.totalValue}>{formatCurrency(totalCost)}</Text>
            </DataTable.Cell>
          </DataTable.Row>
        </DataTable>
      </Surface>
      
      {missingIngredients.length > 0 && (
        <View style={styles.missingContainer}>
          <Title style={styles.missingTitle}>Ingredientes em Falta</Title>
          
          <DataTable>
            <DataTable.Header>
              <DataTable.Title>Ingrediente</DataTable.Title>
              <DataTable.Title numeric>Necessário</DataTable.Title>
              <DataTable.Title numeric>Em Estoque</DataTable.Title>
              <DataTable.Title numeric>Falta</DataTable.Title>
            </DataTable.Header>
            
            <ScrollView style={styles.missingList}>
              {missingIngredients.map((ingredient, index) => (
                <DataTable.Row key={index}>
                  <DataTable.Cell>{ingredient.name}</DataTable.Cell>
                  <DataTable.Cell numeric>{`${ingredient.quantity.toFixed(2)} ${ingredient.unit}`}</DataTable.Cell>
                  <DataTable.Cell numeric>{`${ingredient.inStock.toFixed(2)} ${ingredient.unit}`}</DataTable.Cell>
                  <DataTable.Cell numeric style={styles.missingCell}>
                    {`${ingredient.missing.toFixed(2)} ${ingredient.unit}`}
                  </DataTable.Cell>
                </DataTable.Row>
              ))}
            </ScrollView>
          </DataTable>
          
          <Button 
            mode="contained" 
            icon="cart" 
            onPress={generateShoppingList}
            style={styles.shoppingButton}
          >
            Gerar Lista de Compras
          </Button>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    marginBottom: 12,
    fontSize: 18,
  },
  recipesContainer: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  recipeItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  recipeInfo: {
    flex: 2,
  },
  recipeName: {
    fontWeight: 'bold',
    marginBottom: 4,
  },
  yieldChip: {
    alignSelf: 'flex-start',
    height: 24,
  },
  quantityContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  quantityLabel: {
    marginRight: 8,
  },
  quantityInput: {
    width: 60,
    height: 40,
  },
  ingredientsTitle: {
    marginBottom: 12,
    fontSize: 18,
  },
  ingredientsContainer: {
    borderRadius: 8,
    marginBottom: 16,
  },
  ingredientsList: {
    maxHeight: 200,
  },
  recipesUsed: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 2,
  },
  divider: {
    marginVertical: 8,
  },
  totalRow: {
    backgroundColor: '#f9f9f9',
  },
  totalLabel: {
    fontWeight: 'bold',
  },
  totalValue: {
    fontWeight: 'bold',
    color: '#FF6B6B',
  },
  missingContainer: {
    marginBottom: 16,
  },
  missingTitle: {
    marginBottom: 12,
    fontSize: 18,
    color: '#FF6B6B',
  },
  missingList: {
    maxHeight: 150,
  },
  missingRow: {
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
  },
  missingCell: {
    color: '#FF6B6B',
  },
  shoppingButton: {
    marginTop: 16,
    backgroundColor: '#4ECDC4',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    textAlign: 'center',
    opacity: 0.7,
  },
});

export default IngredientCalculator; 