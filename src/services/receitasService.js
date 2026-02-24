import { collection, addDoc, updateDoc, deleteDoc, doc, getDocs, getDoc, query, where, orderBy, limit } from 'firebase/firestore';
import { db } from '../config/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Coleções do Firestore
const RECEITAS_COLLECTION = 'receitas';
const INGREDIENTES_COLLECTION = 'ingredientes';
const PRODUTOS_COLLECTION = 'produtos';

// ==================== GESTÃO DE INGREDIENTES ====================

/**
 * Busca todos os ingredientes disponíveis
 */
export const getIngredientes = async () => {
  try {
    const ingredientesRef = collection(db, INGREDIENTES_COLLECTION);
    const snapshot = await getDocs(query(ingredientesRef, orderBy('nome')));
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Erro ao buscar ingredientes:', error);
    throw error;
  }
};

/**
 * Adiciona um novo ingrediente
 */
export const addIngrediente = async (ingrediente) => {
  try {
    const ingredienteData = {
      ...ingrediente,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const docRef = await addDoc(collection(db, INGREDIENTES_COLLECTION), ingredienteData);
    return { id: docRef.id, ...ingredienteData };
  } catch (error) {
    console.error('Erro ao adicionar ingrediente:', error);
    throw error;
  }
};

/**
 * Atualiza um ingrediente existente
 */
export const updateIngrediente = async (id, ingrediente) => {
  try {
    const ingredienteRef = doc(db, INGREDIENTES_COLLECTION, id);
    const updateData = {
      ...ingrediente,
      updatedAt: new Date()
    };
    
    await updateDoc(ingredienteRef, updateData);
    return { id, ...updateData };
  } catch (error) {
    console.error('Erro ao atualizar ingrediente:', error);
    throw error;
  }
};

// ==================== CÁLCULO AUTOMÁTICO DE CUSTOS ====================

/**
 * Calcula o custo total de uma receita baseado nos ingredientes
 */
export const calcularCustoReceita = async (ingredientesReceita) => {
  try {
    let custoTotal = 0;
    const detalhesCalculo = [];
    
    for (const item of ingredientesReceita) {
      const ingredienteRef = doc(db, INGREDIENTES_COLLECTION, item.ingredienteId);
      const ingredienteDoc = await getDoc(ingredienteRef);
      
      if (ingredienteDoc.exists()) {
        const ingrediente = ingredienteDoc.data();
        
        // Calcula o custo baseado na quantidade e unidade
        const custoUnitario = ingrediente.precoUnitario || 0;
        const quantidade = item.quantidade || 0;
        const custoItem = custoUnitario * quantidade;
        
        custoTotal += custoItem;
        
        detalhesCalculo.push({
          ingredienteId: item.ingredienteId,
          nome: ingrediente.nome,
          quantidade: quantidade,
          unidade: item.unidade,
          precoUnitario: custoUnitario,
          custoItem: custoItem
        });
      }
    }
    
    return {
      custoTotal,
      detalhesCalculo,
      calculadoEm: new Date()
    };
  } catch (error) {
    console.error('Erro ao calcular custo da receita:', error);
    throw error;
  }
};

/**
 * Calcula o custo por porção
 */
export const calcularCustoPorPorcao = (custoTotal, numeroPorcoes) => {
  if (!numeroPorcoes || numeroPorcoes <= 0) {
    throw new Error('Número de porções deve ser maior que zero');
  }
  
  return {
    custoPorPorcao: custoTotal / numeroPorcoes,
    custoTotal,
    numeroPorcoes
  };
};

// ==================== CONTROLE DE PORÇÕES ====================

/**
 * Ajusta as quantidades dos ingredientes baseado no número de porções
 */
export const ajustarPorcoes = (ingredientesOriginais, porcaoOriginal, novaPorcao) => {
  const fatorAjuste = novaPorcao / porcaoOriginal;
  
  return ingredientesOriginais.map(ingrediente => ({
    ...ingrediente,
    quantidade: ingrediente.quantidade * fatorAjuste
  }));
};

/**
 * Calcula informações nutricionais por porção
 */
export const calcularNutricaoPorPorcao = async (ingredientesReceita, numeroPorcoes) => {
  try {
    let nutricaoTotal = {
      calorias: 0,
      proteinas: 0,
      carboidratos: 0,
      gorduras: 0,
      fibras: 0
    };
    
    for (const item of ingredientesReceita) {
      const ingredienteRef = doc(db, INGREDIENTES_COLLECTION, item.ingredienteId);
      const ingredienteDoc = await getDoc(ingredienteRef);
      
      if (ingredienteDoc.exists()) {
        const ingrediente = ingredienteDoc.data();
        const quantidade = item.quantidade || 0;
        
        // Calcula valores nutricionais baseado na quantidade
        nutricaoTotal.calorias += (ingrediente.calorias || 0) * quantidade;
        nutricaoTotal.proteinas += (ingrediente.proteinas || 0) * quantidade;
        nutricaoTotal.carboidratos += (ingrediente.carboidratos || 0) * quantidade;
        nutricaoTotal.gorduras += (ingrediente.gorduras || 0) * quantidade;
        nutricaoTotal.fibras += (ingrediente.fibras || 0) * quantidade;
      }
    }
    
    // Calcula por porção
    const nutricaoPorPorcao = {
      calorias: nutricaoTotal.calorias / numeroPorcoes,
      proteinas: nutricaoTotal.proteinas / numeroPorcoes,
      carboidratos: nutricaoTotal.carboidratos / numeroPorcoes,
      gorduras: nutricaoTotal.gorduras / numeroPorcoes,
      fibras: nutricaoTotal.fibras / numeroPorcoes
    };
    
    return {
      nutricaoTotal,
      nutricaoPorPorcao,
      numeroPorcoes
    };
  } catch (error) {
    console.error('Erro ao calcular nutrição por porção:', error);
    throw error;
  }
};

// ==================== GESTÃO DE RECEITAS ====================

/**
 * Busca todas as receitas
 */
export const getReceitas = async () => {
  try {
    const receitasRef = collection(db, RECEITAS_COLLECTION);
    const snapshot = await getDocs(query(receitasRef, orderBy('createdAt', 'desc')));
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Erro ao buscar receitas:', error);
    throw error;
  }
};

/**
 * Busca uma receita específica por ID
 */
export const getReceitaById = async (id) => {
  try {
    const receitaRef = doc(db, RECEITAS_COLLECTION, id);
    const receitaDoc = await getDoc(receitaRef);
    
    if (receitaDoc.exists()) {
      return { id: receitaDoc.id, ...receitaDoc.data() };
    }
    
    throw new Error('Receita não encontrada');
  } catch (error) {
    console.error('Erro ao buscar receita:', error);
    throw error;
  }
};

/**
 * Adiciona uma nova receita com cálculo automático de custos
 */
export const addReceita = async (receita) => {
  try {
    // Calcula o custo da receita
    const custoInfo = await calcularCustoReceita(receita.ingredientes);
    
    // Calcula custo por porção
    const custoPorcaoInfo = calcularCustoPorPorcao(custoInfo.custoTotal, receita.porcoes);
    
    // Calcula informações nutricionais
    const nutricaoInfo = await calcularNutricaoPorPorcao(receita.ingredientes, receita.porcoes);
    
    const receitaCompleta = {
      ...receita,
      custoTotal: custoInfo.custoTotal,
      custoPorPorcao: custoPorcaoInfo.custoPorPorcao,
      detalhesCalculo: custoInfo.detalhesCalculo,
      nutricaoTotal: nutricaoInfo.nutricaoTotal,
      nutricaoPorPorcao: nutricaoInfo.nutricaoPorPorcao,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const docRef = await addDoc(collection(db, RECEITAS_COLLECTION), receitaCompleta);
    return { id: docRef.id, ...receitaCompleta };
  } catch (error) {
    console.error('Erro ao adicionar receita:', error);
    throw error;
  }
};

/**
 * Atualiza uma receita existente com recálculo automático
 */
export const updateReceita = async (id, receita) => {
  try {
    // Recalcula o custo da receita
    const custoInfo = await calcularCustoReceita(receita.ingredientes);
    
    // Recalcula custo por porção
    const custoPorcaoInfo = calcularCustoPorPorcao(custoInfo.custoTotal, receita.porcoes);
    
    // Recalcula informações nutricionais
    const nutricaoInfo = await calcularNutricaoPorPorcao(receita.ingredientes, receita.porcoes);
    
    const receitaAtualizada = {
      ...receita,
      custoTotal: custoInfo.custoTotal,
      custoPorPorcao: custoPorcaoInfo.custoPorPorcao,
      detalhesCalculo: custoInfo.detalhesCalculo,
      nutricaoTotal: nutricaoInfo.nutricaoTotal,
      nutricaoPorPorcao: nutricaoInfo.nutricaoPorPorcao,
      updatedAt: new Date()
    };
    
    const receitaRef = doc(db, RECEITAS_COLLECTION, id);
    await updateDoc(receitaRef, receitaAtualizada);
    
    return { id, ...receitaAtualizada };
  } catch (error) {
    console.error('Erro ao atualizar receita:', error);
    throw error;
  }
};

/**
 * Remove uma receita
 */
export const deleteReceita = async (id) => {
  try {
    const receitaRef = doc(db, RECEITAS_COLLECTION, id);
    await deleteDoc(receitaRef);
    return { success: true };
  } catch (error) {
    console.error('Erro ao deletar receita:', error);
    throw error;
  }
};

// ==================== UTILITÁRIOS ====================

/**
 * Busca receitas por categoria
 */
export const getReceitasPorCategoria = async (categoria) => {
  try {
    const receitasRef = collection(db, RECEITAS_COLLECTION);
    const q = query(receitasRef, where('categoria', '==', categoria), orderBy('nome'));
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Erro ao buscar receitas por categoria:', error);
    throw error;
  }
};

/**
 * Duplica uma receita existente
 */
export const duplicarReceita = async (receitaId, novoNome) => {
  try {
    const receitaOriginal = await getReceitaById(receitaId);
    
    const receitaDuplicada = {
      ...receitaOriginal,
      nome: novoNome,
      id: undefined // Remove o ID para criar uma nova receita
    };
    
    return await addReceita(receitaDuplicada);
  } catch (error) {
    console.error('Erro ao duplicar receita:', error);
    throw error;
  }
};

export default {
  // Ingredientes
  getIngredientes,
  addIngrediente,
  updateIngrediente,
  
  // Cálculos
  calcularCustoReceita,
  calcularCustoPorPorcao,
  ajustarPorcoes,
  calcularNutricaoPorPorcao,
  
  // Receitas
  getReceitas,
  getReceitaById,
  addReceita,
  updateReceita,
  deleteReceita,
  getReceitasPorCategoria,
  duplicarReceita
};