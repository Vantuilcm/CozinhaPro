import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { firebase } from '../services/firebaseConfig';
import useInventory from './useInventory';
import useFeedback from './useFeedback';
import useOfflineSync from './useOfflineSync';

const STORAGE_KEY = 'recipes_data';

export const useRecipes = () => {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showSuccess, showError } = useFeedback();
  const { checkIngredientStock } = useInventory();
  const { isOnline, addPendingOperation } = useOfflineSync();

  // Carregar receitas
  useEffect(() => {
    loadRecipes();
  }, []);

  // Carregar receitas do Firestore e/ou AsyncStorage
  const loadRecipes = async () => {
    setLoading(true);
    try {
      if (isOnline) {
        // Buscar do Firestore
        const recipesRef = firebase.firestore().collection('recipes');
        const snapshot = await recipesRef.get();
        
        const recipesList = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        
        setRecipes(recipesList);
        
        // Salvar no AsyncStorage para acesso offline
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(recipesList));
      } else {
        // Buscar do AsyncStorage (modo offline)
        const storedRecipes = await AsyncStorage.getItem(STORAGE_KEY);
        if (storedRecipes) {
          setRecipes(JSON.parse(storedRecipes));
        }
      }
    } catch (error) {
      console.error('Erro ao carregar receitas:', error);
      showError('Não foi possível carregar as receitas');
      
      // Tentar carregar do AsyncStorage em caso de erro
      try {
        const storedRecipes = await AsyncStorage.getItem(STORAGE_KEY);
        if (storedRecipes) {
          setRecipes(JSON.parse(storedRecipes));
        }
      } catch (storageError) {
        console.error('Erro ao carregar receitas do armazenamento local:', storageError);
      }
    } finally {
      setLoading(false);
    }
  };

  // Adicionar nova receita
  const addRecipe = async (recipe) => {
    try {
      const newRecipe = {
        ...recipe,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      if (isOnline) {
        // Adicionar ao Firestore
        const docRef = await firebase.firestore().collection('recipes').add(newRecipe);
        newRecipe.id = docRef.id;
        
        setRecipes(prev => [...prev, newRecipe]);
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([...recipes, newRecipe]));
        showSuccess('Receita adicionada com sucesso');
      } else {
        // Em modo offline, gera um ID temporário e adiciona à lista pendente
        newRecipe.id = `temp_${Date.now()}`;
        newRecipe.pendingSync = true;
        
        setRecipes(prev => [...prev, newRecipe]);
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([...recipes, newRecipe]));
        
        // Adicionar à lista de operações pendentes
        addPendingOperation({
          type: 'add',
          collection: 'recipes',
          data: newRecipe
        });
        
        showSuccess('Receita adicionada localmente (será sincronizada quando online)');
      }
      
      return newRecipe;
    } catch (error) {
      console.error('Erro ao adicionar receita:', error);
      showError('Não foi possível adicionar a receita');
      return null;
    }
  };

  // Atualizar receita
  const updateRecipe = async (id, updatedData) => {
    try {
      const updatedRecipe = {
        ...updatedData,
        updatedAt: new Date()
      };
      
      if (isOnline) {
        // Atualizar no Firestore
        await firebase.firestore().collection('recipes').doc(id).update(updatedRecipe);
        
        setRecipes(prev => 
          prev.map(recipe => recipe.id === id ? { ...recipe, ...updatedRecipe } : recipe)
        );
        
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(
          recipes.map(recipe => recipe.id === id ? { ...recipe, ...updatedRecipe } : recipe)
        ));
        
        showSuccess('Receita atualizada com sucesso');
      } else {
        // Em modo offline, marca como pendente de sincronização
        updatedRecipe.pendingSync = true;
        
        setRecipes(prev => 
          prev.map(recipe => recipe.id === id ? { ...recipe, ...updatedRecipe } : recipe)
        );
        
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(
          recipes.map(recipe => recipe.id === id ? { ...recipe, ...updatedRecipe } : recipe)
        ));
        
        // Adicionar à lista de operações pendentes
        addPendingOperation({
          type: 'update',
          collection: 'recipes',
          docId: id,
          data: updatedRecipe
        });
        
        showSuccess('Receita atualizada localmente (será sincronizada quando online)');
      }
      
      return true;
    } catch (error) {
      console.error('Erro ao atualizar receita:', error);
      showError('Não foi possível atualizar a receita');
      return false;
    }
  };

  // Excluir receita
  const deleteRecipe = async (id) => {
    try {
      if (isOnline) {
        // Excluir do Firestore
        await firebase.firestore().collection('recipes').doc(id).delete();
        
        setRecipes(prev => prev.filter(recipe => recipe.id !== id));
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(
          recipes.filter(recipe => recipe.id !== id)
        ));
        
        showSuccess('Receita excluída com sucesso');
      } else {
        // Em modo offline, marca para exclusão na sincronização
        setRecipes(prev => prev.filter(recipe => recipe.id !== id));
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(
          recipes.filter(recipe => recipe.id !== id)
        ));
        
        // Adicionar à lista de operações pendentes
        addPendingOperation({
          type: 'delete',
          collection: 'recipes',
          docId: id
        });
        
        showSuccess('Receita excluída localmente (será sincronizada quando online)');
      }
      
      return true;
    } catch (error) {
      console.error('Erro ao excluir receita:', error);
      showError('Não foi possível excluir a receita');
      return false;
    }
  };

  // Verificar disponibilidade de ingredientes para uma receita
  const checkIngredientsAvailability = (recipeId, quantity = 1) => {
    const recipe = recipes.find(r => r.id === recipeId);
    if (!recipe || !recipe.ingredients) {
      return { available: false, missing: [] };
    }
    
    const missingIngredients = [];
    let allAvailable = true;
    
    recipe.ingredients.forEach(ingredient => {
      const requiredQuantity = ingredient.quantity * quantity;
      const stockInfo = checkIngredientStock(ingredient.id, requiredQuantity);
      
      if (!stockInfo.available) {
        allAvailable = false;
        missingIngredients.push({
          id: ingredient.id,
          name: ingredient.name,
          required: requiredQuantity,
          available: stockInfo.currentStock,
          unit: ingredient.unit
        });
      }
    });
    
    return {
      available: allAvailable,
      missing: missingIngredients
    };
  };

  // Calcular custo total de uma receita
  const calculateRecipeCost = (recipeId) => {
    const recipe = recipes.find(r => r.id === recipeId);
    if (!recipe || !recipe.ingredients) {
      return 0;
    }
    
    return recipe.ingredients.reduce((total, ingredient) => {
      return total + (ingredient.cost * ingredient.quantity);
    }, 0);
  };

  // Filtrar receitas por categoria
  const filterRecipesByCategory = (category) => {
    if (!category) return recipes;
    return recipes.filter(recipe => recipe.category === category);
  };

  // Buscar receita por ID
  const getRecipeById = (id) => {
    return recipes.find(recipe => recipe.id === id) || null;
  };

  return {
    recipes,
    loading,
    loadRecipes,
    addRecipe,
    updateRecipe,
    deleteRecipe,
    checkIngredientsAvailability,
    calculateRecipeCost,
    filterRecipesByCategory,
    getRecipeById
  };
}; 