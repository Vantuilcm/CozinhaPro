import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Card, Title, Paragraph, Button, Text, Chip, FAB, SegmentedButtons, useTheme as usePaperTheme } from 'react-native-paper';
import { useTheme } from '../contexts/ThemeContext';
import { useRecipes } from '../hooks/useRecipes';
import { useInventory } from '../hooks/useInventory';
import ProductionCalendar from './ProductionCalendar';
import ProductionTimer from './ProductionTimer';
import IngredientCalculator from './IngredientCalculator';

const ProductionDashboard = ({ 
  productionItems, 
  onAddItem, 
  onEditItem, 
  onUpdateStatus, 
  onDeleteItem, 
  onCheckIngredients,
  onStartTimer
}) => {
  const { theme } = useTheme();
  const paperTheme = usePaperTheme();
  const { recipes } = useRecipes();
  const { inventory } = useInventory();
  
  const [viewMode, setViewMode] = useState('summary');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedRecipes, setSelectedRecipes] = useState([]);
  const [pendingProduction, setPendingProduction] = useState([]);
  const [inProgressProduction, setInProgressProduction] = useState([]);
  const [upcomingDeadlines, setUpcomingDeadlines] = useState([]);
  const [lowStockIngredients, setLowStockIngredients] = useState([]);

  useEffect(() => {
    if (productionItems && productionItems.length > 0) {
      // Filtrar os itens pendentes e em progresso
      const pending = productionItems.filter(item => item.status === 'pending');
      const inProgress = productionItems.filter(item => item.status === 'in_progress');
      
      // Ordenar por data para prazos próximos
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const upcoming = productionItems
        .filter(item => {
          const itemDate = new Date(item.date);
          itemDate.setHours(0, 0, 0, 0);
          const diffTime = Math.abs(itemDate - today);
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          return diffDays <= 3 && item.status !== 'completed'; // Prazos para os próximos 3 dias
        })
        .sort((a, b) => new Date(a.date) - new Date(b.date));
      
      setPendingProduction(pending);
      setInProgressProduction(inProgress);
      setUpcomingDeadlines(upcoming);
    }
  }, [productionItems]);

  useEffect(() => {
    if (inventory && recipes) {
      // Detectar ingredientes com estoque baixo para receitas pendentes
      const criticalIngredients = [];
      
      // Para cada item de produção pendente
      pendingProduction.forEach(item => {
        if (!item.recipeId) return;
        
        const recipe = recipes.find(r => r.id === item.recipeId);
        if (!recipe || !recipe.ingredients) return;
        
        // Verificar cada ingrediente
        recipe.ingredients.forEach(ingredient => {
          const inventoryItem = inventory.find(inv => 
            inv.name === ingredient.name && inv.unit === ingredient.unit
          );
          
          const requiredAmount = ingredient.quantity * item.quantity;
          
          if (!inventoryItem || inventoryItem.quantity < requiredAmount) {
            // Se não existe no estoque ou estoque é insuficiente
            const existingEntry = criticalIngredients.find(e => 
              e.name === ingredient.name && e.unit === ingredient.unit
            );
            
            if (existingEntry) {
              existingEntry.requiredQuantity += requiredAmount;
              if (!existingEntry.recipes.includes(recipe.name)) {
                existingEntry.recipes.push(recipe.name);
              }
            } else {
              criticalIngredients.push({
                name: ingredient.name,
                unit: ingredient.unit,
                availableQuantity: inventoryItem ? inventoryItem.quantity : 0,
                requiredQuantity: requiredAmount,
                recipes: [recipe.name]
              });
            }
          }
        });
      });
      
      setLowStockIngredients(criticalIngredients);
    }
  }, [pendingProduction, inventory, recipes]);

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const [year, month, day] = dateString.split('-');
    return `${day}/${month}/${year}`;
  };
  
  const getStatusLabel = (status) => {
    switch (status) {
      case 'pending': return 'Pendente';
      case 'in_progress': return 'Em Produção';
      case 'completed': return 'Concluído';
      default: return status;
    }
  };
  
  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return theme.colors.warning;
      case 'in_progress': return theme.colors.info;
      case 'completed': return theme.colors.success;
      default: return theme.colors.text;
    }
  };

  const renderSummaryView = () => (
    <ScrollView style={styles.scrollView}>
      {/* Prazos Próximos */}
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.cardTitle}>Prazos Próximos</Title>
          {upcomingDeadlines.length === 0 ? (
            <Paragraph>Não há itens com prazo próximo.</Paragraph>
          ) : (
            upcomingDeadlines.map((item, index) => (
              <View key={index} style={styles.deadlineItem}>
                <Text style={styles.deadlineDate}>{formatDate(item.date)}</Text>
                <View style={styles.deadlineInfo}>
                  <Text style={styles.deadlineName}>{item.name}</Text>
                  <Text style={styles.deadlineClient}>Cliente: {item.client}</Text>
                </View>
                <Chip 
                  style={[styles.statusChip, { backgroundColor: getStatusColor(item.status) + '20' }]}
                  textStyle={{ color: getStatusColor(item.status) }}
                >
                  {getStatusLabel(item.status)}
                </Chip>
              </View>
            ))
          )}
        </Card.Content>
      </Card>
      
      {/* Ingredientes com Estoque Baixo */}
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.cardTitle}>Ingredientes Críticos</Title>
          {lowStockIngredients.length === 0 ? (
            <Paragraph>Todos os ingredientes estão em estoque suficiente.</Paragraph>
          ) : (
            lowStockIngredients.map((item, index) => (
              <View key={index} style={styles.ingredientItem}>
                <Text style={styles.ingredientName}>{item.name}</Text>
                <View style={styles.ingredientInfo}>
                  <Text style={styles.ingredientQuantity}>
                    Disponível: {item.availableQuantity} {item.unit}
                  </Text>
                  <Text style={styles.ingredientRequired}>
                    Necessário: {item.requiredQuantity} {item.unit}
                  </Text>
                </View>
                <Text style={styles.ingredientRecipes}>
                  Usado em: {item.recipes.join(', ')}
                </Text>
              </View>
            ))
          )}
          {lowStockIngredients.length > 0 && (
            <Button 
              mode="contained" 
              onPress={() => setViewMode('ingredients')}
              style={styles.viewButton}
              icon="cart"
            >
              Ver Calculador de Ingredientes
            </Button>
          )}
        </Card.Content>
      </Card>
      
      {/* Produção em Andamento */}
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.cardTitle}>Em Produção</Title>
          {inProgressProduction.length === 0 ? (
            <Paragraph>Não há itens em produção no momento.</Paragraph>
          ) : (
            inProgressProduction.map((item, index) => (
              <View key={index} style={styles.productionItem}>
                <Text style={styles.productionName}>{item.name}</Text>
                <Text style={styles.productionQuantity}>Quantidade: {item.quantity}</Text>
                <View style={styles.buttonRow}>
                  <Button 
                    mode="outlined"
                    onPress={() => onEditItem(item)}
                    icon="pencil"
                    style={styles.actionButton}
                    compact
                  >
                    Editar
                  </Button>
                  <Button 
                    mode="outlined"
                    onPress={() => onUpdateStatus(item.id, 'completed')}
                    icon="check"
                    style={styles.actionButton}
                    compact
                  >
                    Concluir
                  </Button>
                  {item.recipeId && (
                    <Button 
                      mode="outlined"
                      onPress={() => onStartTimer(item.recipeId)}
                      icon="timer"
                      style={styles.actionButton}
                      compact
                    >
                      Timer
                    </Button>
                  )}
                </View>
              </View>
            ))
          )}
          {inProgressProduction.length > 0 && (
            <Button 
              mode="contained" 
              onPress={() => setViewMode('timer')}
              style={styles.viewButton}
              icon="clock-outline"
            >
              Ver Controle de Tempo
            </Button>
          )}
        </Card.Content>
      </Card>
      
      {/* Próximas Produções */}
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.cardTitle}>Próximas Produções</Title>
          {pendingProduction.length === 0 ? (
            <Paragraph>Não há itens pendentes de produção.</Paragraph>
          ) : (
            pendingProduction.slice(0, 3).map((item, index) => (
              <View key={index} style={styles.productionItem}>
                <Text style={styles.productionName}>{item.name}</Text>
                <Text style={styles.productionDetails}>
                  {item.quantity} unidades • {formatDate(item.date)}
                </Text>
                <View style={styles.buttonRow}>
                  <Button 
                    mode="outlined"
                    onPress={() => onUpdateStatus(item.id, 'in_progress')}
                    icon="play"
                    style={styles.actionButton}
                    compact
                  >
                    Iniciar
                  </Button>
                  {item.recipeId && (
                    <Button 
                      mode="outlined"
                      onPress={() => onCheckIngredients(item.id)}
                      icon="checklist"
                      style={styles.actionButton}
                      compact
                    >
                      Verificar
                    </Button>
                  )}
                </View>
              </View>
            ))
          )}
          <Button 
            mode="contained" 
            onPress={() => setViewMode('calendar')}
            style={styles.viewButton}
            icon="calendar-month"
          >
            Ver Calendário Completo
          </Button>
        </Card.Content>
      </Card>
    </ScrollView>
  );

  return (
    <View style={styles.container}>
      <SegmentedButtons
        value={viewMode}
        onValueChange={setViewMode}
        buttons={[
          { value: 'summary', label: 'Resumo', icon: 'view-dashboard-outline' },
          { value: 'calendar', label: 'Calendário', icon: 'calendar-month' },
          { value: 'timer', label: 'Tempo', icon: 'clock-outline' },
          { value: 'ingredients', label: 'Ingredientes', icon: 'food-variant' }
        ]}
        style={styles.segmentedButtons}
      />
      
      {viewMode === 'summary' && renderSummaryView()}
      
      {viewMode === 'calendar' && (
        <ProductionCalendar 
          productionItems={productionItems}
          onItemPress={onEditItem}
        />
      )}
      
      {viewMode === 'timer' && (
        <ProductionTimer 
          recipe={recipes.find(r => r.id === (inProgressProduction[0]?.recipeId || selectedRecipes[0]))}
          onTimerComplete={() => {}}
          onSaveTimeLog={() => {}}
        />
      )}
      
      {viewMode === 'ingredients' && (
        <IngredientCalculator 
          selectedRecipes={selectedRecipes.length > 0 ? selectedRecipes : 
            pendingProduction
              .filter(item => item.recipeId)
              .map(item => item.recipeId)
          }
          onGenerateShoppingList={() => {}}
        />
      )}
      
      <FAB
        style={styles.fab}
        icon="plus"
        onPress={onAddItem}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  segmentedButtons: {
    margin: 16,
  },
  card: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    marginBottom: 12,
  },
  deadlineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    padding: 8,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
  },
  deadlineDate: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  deadlineInfo: {
    flex: 1,
    marginHorizontal: 12,
  },
  deadlineName: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  deadlineClient: {
    fontSize: 12,
    opacity: 0.7,
  },
  statusChip: {
    height: 24,
  },
  ingredientItem: {
    marginBottom: 12,
    padding: 8,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
  },
  ingredientName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  ingredientInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  ingredientQuantity: {
    fontSize: 14,
  },
  ingredientRequired: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  ingredientRecipes: {
    fontSize: 12,
    fontStyle: 'italic',
    opacity: 0.7,
  },
  productionItem: {
    marginBottom: 12,
    padding: 8,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
  },
  productionName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  productionQuantity: {
    fontSize: 14,
    marginBottom: 8,
  },
  productionDetails: {
    fontSize: 14,
    marginBottom: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionButton: {
    marginLeft: 8,
  },
  viewButton: {
    marginTop: 16,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
});

export default ProductionDashboard; 