import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Card, Title, Paragraph, TextInput, Button, IconButton, Divider, List, Dialog, Portal, Chip, DataTable } from 'react-native-paper';
import { useRecipes } from '../hooks/useRecipes';
import { useInventory } from '../hooks/useInventory';
import theme from '../theme';

const RecipeManager = ({ recipe = null, onSave, onCancel }) => {
  // Estado inicial para uma nova receita ou edição de uma existente
  const [recipeData, setRecipeData] = useState({
    name: '',
    category: '',
    prepTime: '',
    cookTime: '',
    yield: '',
    ingredients: [],
    steps: [],
    notes: '',
    difficulty: 'medium',
    ...recipe
  });

  // Estados para diálogos
  const [ingredientDialogVisible, setIngredientDialogVisible] = useState(false);
  const [stepDialogVisible, setStepDialogVisible] = useState(false);
  const [currentIngredient, setCurrentIngredient] = useState({ name: '', quantity: '', unit: '', id: '', cost: '' });
  const [currentStep, setCurrentStep] = useState({ description: '', time: '' });
  const [currentIngredientIndex, setCurrentIngredientIndex] = useState(-1);
  const [currentStepIndex, setCurrentStepIndex] = useState(-1);

  const [errors, setErrors] = useState({});
  const { loading: recipesLoading } = useRecipes();
  const { inventory, loading: inventoryLoading } = useInventory();

  // Calculando o tempo total
  const totalTime = () => {
    const prepTime = parseInt(recipeData.prepTime) || 0;
    const cookTime = parseInt(recipeData.cookTime) || 0;
    return prepTime + cookTime;
  };

  // Calculando o custo total
  const totalCost = () => {
    return recipeData.ingredients.reduce((total, ingredient) => {
      return total + (parseFloat(ingredient.cost) || 0) * (parseFloat(ingredient.quantity) || 0);
    }, 0);
  };

  // Manipuladores de eventos para ingredientes
  const openIngredientDialog = (ingredient = null, index = -1) => {
    if (ingredient) {
      setCurrentIngredient(ingredient);
      setCurrentIngredientIndex(index);
    } else {
      setCurrentIngredient({ name: '', quantity: '', unit: '', id: '', cost: '' });
      setCurrentIngredientIndex(-1);
    }
    setIngredientDialogVisible(true);
  };

  const saveIngredient = () => {
    if (!currentIngredient.name || !currentIngredient.quantity || !currentIngredient.unit) {
      return; // Validação básica
    }

    let updatedIngredients = [...recipeData.ingredients];
    if (currentIngredientIndex >= 0) {
      // Edição de ingrediente existente
      updatedIngredients[currentIngredientIndex] = currentIngredient;
    } else {
      // Novo ingrediente
      updatedIngredients.push({
        ...currentIngredient,
        id: currentIngredient.id || `ing_${Date.now()}`
      });
    }

    setRecipeData({ ...recipeData, ingredients: updatedIngredients });
    setIngredientDialogVisible(false);
    setCurrentIngredient({ name: '', quantity: '', unit: '', id: '', cost: '' });
    setCurrentIngredientIndex(-1);
  };

  const removeIngredient = (index) => {
    const updatedIngredients = [...recipeData.ingredients];
    updatedIngredients.splice(index, 1);
    setRecipeData({ ...recipeData, ingredients: updatedIngredients });
  };

  // Manipuladores de eventos para passos
  const openStepDialog = (step = null, index = -1) => {
    if (step) {
      setCurrentStep(step);
      setCurrentStepIndex(index);
    } else {
      setCurrentStep({ description: '', time: '' });
      setCurrentStepIndex(-1);
    }
    setStepDialogVisible(true);
  };

  const saveStep = () => {
    if (!currentStep.description) {
      return; // Validação básica
    }

    let updatedSteps = [...recipeData.steps];
    if (currentStepIndex >= 0) {
      // Edição de passo existente
      updatedSteps[currentStepIndex] = currentStep;
    } else {
      // Novo passo
      updatedSteps.push(currentStep);
    }

    setRecipeData({ ...recipeData, steps: updatedSteps });
    setStepDialogVisible(false);
    setCurrentStep({ description: '', time: '' });
    setCurrentStepIndex(-1);
  };

  const removeStep = (index) => {
    const updatedSteps = [...recipeData.steps];
    updatedSteps.splice(index, 1);
    setRecipeData({ ...recipeData, steps: updatedSteps });
  };

  // Validar receita antes de salvar
  const validateRecipe = () => {
    const newErrors = {};
    
    if (!recipeData.name) newErrors.name = 'O nome da receita é obrigatório';
    if (!recipeData.category) newErrors.category = 'A categoria é obrigatória';
    if (recipeData.ingredients.length === 0) newErrors.ingredients = 'Adicione pelo menos um ingrediente';
    if (recipeData.steps.length === 0) newErrors.steps = 'Adicione pelo menos um passo';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Salvar receita
  const handleSave = () => {
    if (validateRecipe()) {
      onSave(recipeData);
    }
  };

  // Formatação de moeda
  const formatCurrency = (value) => {
    const number = parseFloat(value);
    if (isNaN(number)) return 'R$ 0,00';
    return `R$ ${number.toFixed(2)}`.replace('.', ',');
  };

  return (
    <View style={styles.container}>
      <ScrollView>
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.title}>Informações Básicas</Title>

            <TextInput
              label="Nome da Receita*"
              value={recipeData.name}
              onChangeText={(text) => setRecipeData({ ...recipeData, name: text })}
              style={styles.input}
              error={errors.name}
              mode="outlined"
            />
            {errors.name && <Paragraph style={styles.errorText}>{errors.name}</Paragraph>}

            <TextInput
              label="Categoria*"
              value={recipeData.category}
              onChangeText={(text) => setRecipeData({ ...recipeData, category: text })}
              style={styles.input}
              error={errors.category}
              mode="outlined"
            />
            {errors.category && <Paragraph style={styles.errorText}>{errors.category}</Paragraph>}

            <View style={styles.row}>
              <TextInput
                label="Tempo de Preparo (min)"
                value={recipeData.prepTime}
                onChangeText={(text) => setRecipeData({ ...recipeData, prepTime: text })}
                style={[styles.input, styles.halfInput]}
                keyboardType="numeric"
                mode="outlined"
              />

              <TextInput
                label="Tempo de Cozimento (min)"
                value={recipeData.cookTime}
                onChangeText={(text) => setRecipeData({ ...recipeData, cookTime: text })}
                style={[styles.input, styles.halfInput]}
                keyboardType="numeric"
                mode="outlined"
              />
            </View>

            <View style={styles.row}>
              <TextInput
                label="Rendimento (porções)"
                value={recipeData.yield}
                onChangeText={(text) => setRecipeData({ ...recipeData, yield: text })}
                style={[styles.input, styles.halfInput]}
                keyboardType="numeric"
                mode="outlined"
              />

              <View style={[styles.halfInput, styles.infoDisplay]}>
                <Paragraph style={styles.infoLabel}>Tempo Total:</Paragraph>
                <Paragraph style={styles.infoValue}>{totalTime()} min</Paragraph>
              </View>
            </View>

            <View style={styles.difficultyContainer}>
              <Paragraph style={styles.infoLabel}>Dificuldade:</Paragraph>
              <View style={styles.chipContainer}>
                <Chip
                  selected={recipeData.difficulty === 'easy'}
                  onPress={() => setRecipeData({ ...recipeData, difficulty: 'easy' })}
                  style={styles.chip}
                >
                  Fácil
                </Chip>
                <Chip
                  selected={recipeData.difficulty === 'medium'}
                  onPress={() => setRecipeData({ ...recipeData, difficulty: 'medium' })}
                  style={styles.chip}
                >
                  Média
                </Chip>
                <Chip
                  selected={recipeData.difficulty === 'hard'}
                  onPress={() => setRecipeData({ ...recipeData, difficulty: 'hard' })}
                  style={styles.chip}
                >
                  Difícil
                </Chip>
              </View>
            </View>
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.sectionHeader}>
              <Title style={styles.title}>Ingredientes</Title>
              <Button onPress={() => openIngredientDialog()} mode="contained">
                Adicionar
              </Button>
            </View>

            {errors.ingredients && <Paragraph style={styles.errorText}>{errors.ingredients}</Paragraph>}

            {recipeData.ingredients.length === 0 ? (
              <Paragraph style={styles.emptyText}>Nenhum ingrediente adicionado</Paragraph>
            ) : (
              <DataTable>
                <DataTable.Header>
                  <DataTable.Title>Ingrediente</DataTable.Title>
                  <DataTable.Title numeric>Qtd</DataTable.Title>
                  <DataTable.Title numeric>Custo</DataTable.Title>
                  <DataTable.Title style={styles.actionsColumn}></DataTable.Title>
                </DataTable.Header>

                {recipeData.ingredients.map((ingredient, index) => (
                  <DataTable.Row key={index}>
                    <DataTable.Cell>{ingredient.name}</DataTable.Cell>
                    <DataTable.Cell numeric>{`${ingredient.quantity} ${ingredient.unit}`}</DataTable.Cell>
                    <DataTable.Cell numeric>{formatCurrency(ingredient.cost * ingredient.quantity)}</DataTable.Cell>
                    <DataTable.Cell style={styles.actionsColumn}>
                      <View style={styles.rowActions}>
                        <IconButton
                          icon="pencil"
                          size={20}
                          onPress={() => openIngredientDialog(ingredient, index)}
                        />
                        <IconButton
                          icon="delete"
                          size={20}
                          onPress={() => removeIngredient(index)}
                        />
                      </View>
                    </DataTable.Cell>
                  </DataTable.Row>
                ))}

                <DataTable.Row>
                  <DataTable.Cell style={{ opacity: 0 }}></DataTable.Cell>
                  <DataTable.Cell style={{ opacity: 0 }}></DataTable.Cell>
                  <DataTable.Cell numeric>
                    <Paragraph style={styles.totalCost}>Total: {formatCurrency(totalCost())}</Paragraph>
                  </DataTable.Cell>
                  <DataTable.Cell style={{ opacity: 0 }}></DataTable.Cell>
                </DataTable.Row>
              </DataTable>
            )}
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.sectionHeader}>
              <Title style={styles.title}>Modo de Preparo</Title>
              <Button onPress={() => openStepDialog()} mode="contained">
                Adicionar
              </Button>
            </View>

            {errors.steps && <Paragraph style={styles.errorText}>{errors.steps}</Paragraph>}

            {recipeData.steps.length === 0 ? (
              <Paragraph style={styles.emptyText}>Nenhum passo adicionado</Paragraph>
            ) : (
              recipeData.steps.map((step, index) => (
                <List.Item
                  key={index}
                  title={`Passo ${index + 1}`}
                  description={step.description}
                  descriptionNumberOfLines={3}
                  left={props => <List.Icon {...props} icon="format-list-numbered" />}
                  right={props => (
                    <View style={styles.rowActions}>
                      {step.time && (
                        <Chip style={styles.timeChip}>{step.time} min</Chip>
                      )}
                      <IconButton
                        icon="pencil"
                        size={20}
                        onPress={() => openStepDialog(step, index)}
                      />
                      <IconButton
                        icon="delete"
                        size={20}
                        onPress={() => removeStep(index)}
                      />
                    </View>
                  )}
                />
              ))
            )}
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.title}>Observações</Title>
            <TextInput
              label="Observações e Dicas"
              value={recipeData.notes}
              onChangeText={(text) => setRecipeData({ ...recipeData, notes: text })}
              style={styles.input}
              multiline
              numberOfLines={4}
              mode="outlined"
            />
          </Card.Content>
        </Card>

        <View style={styles.buttonContainer}>
          <Button mode="outlined" onPress={onCancel} style={styles.button}>
            Cancelar
          </Button>
          <Button mode="contained" onPress={handleSave} style={styles.button}>
            Salvar
          </Button>
        </View>
      </ScrollView>

      {/* Diálogo para adicionar/editar ingrediente */}
      <Portal>
        <Dialog visible={ingredientDialogVisible} onDismiss={() => setIngredientDialogVisible(false)}>
          <Dialog.Title>{currentIngredientIndex >= 0 ? 'Editar Ingrediente' : 'Adicionar Ingrediente'}</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Nome do Ingrediente"
              value={currentIngredient.name}
              onChangeText={(text) => setCurrentIngredient({ ...currentIngredient, name: text })}
              style={styles.dialogInput}
              mode="outlined"
            />
            <View style={styles.row}>
              <TextInput
                label="Quantidade"
                value={currentIngredient.quantity}
                onChangeText={(text) => setCurrentIngredient({ ...currentIngredient, quantity: text })}
                style={[styles.dialogInput, styles.halfInput]}
                keyboardType="decimal-pad"
                mode="outlined"
              />
              <TextInput
                label="Unidade"
                value={currentIngredient.unit}
                onChangeText={(text) => setCurrentIngredient({ ...currentIngredient, unit: text })}
                style={[styles.dialogInput, styles.halfInput]}
                mode="outlined"
              />
            </View>
            <TextInput
              label="Custo Unitário (R$)"
              value={currentIngredient.cost}
              onChangeText={(text) => setCurrentIngredient({ ...currentIngredient, cost: text })}
              style={styles.dialogInput}
              keyboardType="decimal-pad"
              mode="outlined"
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setIngredientDialogVisible(false)}>Cancelar</Button>
            <Button onPress={saveIngredient}>Salvar</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Diálogo para adicionar/editar passo */}
      <Portal>
        <Dialog visible={stepDialogVisible} onDismiss={() => setStepDialogVisible(false)}>
          <Dialog.Title>{currentStepIndex >= 0 ? 'Editar Passo' : 'Adicionar Passo'}</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Descrição"
              value={currentStep.description}
              onChangeText={(text) => setCurrentStep({ ...currentStep, description: text })}
              style={styles.dialogInput}
              multiline
              numberOfLines={3}
              mode="outlined"
            />
            <TextInput
              label="Tempo (min)"
              value={currentStep.time}
              onChangeText={(text) => setCurrentStep({ ...currentStep, time: text })}
              style={styles.dialogInput}
              keyboardType="numeric"
              mode="outlined"
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setStepDialogVisible(false)}>Cancelar</Button>
            <Button onPress={saveStep}>Salvar</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  card: {
    marginBottom: 16,
  },
  title: {
    marginBottom: 16,
    color: theme.colors.primary,
  },
  input: {
    marginBottom: 12,
  },
  halfInput: {
    flex: 1,
    marginHorizontal: 4,
  },
  row: {
    flexDirection: 'row',
    marginHorizontal: -4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyText: {
    fontStyle: 'italic',
    color: theme.colors.placeholder,
    textAlign: 'center',
    marginVertical: 20,
  },
  errorText: {
    color: theme.colors.error,
    marginBottom: 12,
    fontSize: 12,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 16,
  },
  button: {
    width: '45%',
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionsColumn: {
    justifyContent: 'flex-end',
  },
  dialogInput: {
    marginBottom: 12,
  },
  difficultyContainer: {
    marginVertical: 12,
  },
  chipContainer: {
    flexDirection: 'row',
    marginTop: 8,
  },
  chip: {
    marginRight: 8,
  },
  infoDisplay: {
    justifyContent: 'center',
    padding: 8,
  },
  infoLabel: {
    fontSize: 14,
    color: theme.colors.placeholder,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  totalCost: {
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  timeChip: {
    marginRight: 8,
    height: 28,
  },
});

export default RecipeManager; 