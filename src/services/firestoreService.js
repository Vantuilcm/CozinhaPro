import { 
  collection, 
  doc, 
  addDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  query, 
  where,
  orderBy,
  limit,
  startAfter,
  serverTimestamp
} from 'firebase/firestore';

// Import Firebase configuration
import { db } from '../config/firebase';

// Função auxiliar para converter documentos do Firestore
const convertDoc = (doc) => {
  return {
    id: doc.id,
    ...doc.data()
  };
};

// Funções genéricas CRUD para qualquer coleção
export const createDocument = async (collectionName, data) => {
  try {
    // Adicionar timestamp de criação
    const dataWithTimestamp = {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    
    const docRef = await addDoc(collection(db, collectionName), dataWithTimestamp);
    return { id: docRef.id, ...data };
  } catch (error) {
    console.error(`Erro ao criar documento em ${collectionName}:`, error);
    throw error;
  }
};

export const getDocument = async (collectionName, documentId) => {
  try {
    const docRef = doc(db, collectionName, documentId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return convertDoc(docSnap);
    } else {
      return null;
    }
  } catch (error) {
    console.error(`Erro ao buscar documento ${documentId} em ${collectionName}:`, error);
    throw error;
  }
};

export const updateDocument = async (collectionName, documentId, data) => {
  try {
    // Adicionar timestamp de atualização
    const dataWithTimestamp = {
      ...data,
      updatedAt: serverTimestamp()
    };
    
    const docRef = doc(db, collectionName, documentId);
    await updateDoc(docRef, dataWithTimestamp);
    return { id: documentId, ...data };
  } catch (error) {
    console.error(`Erro ao atualizar documento ${documentId} em ${collectionName}:`, error);
    throw error;
  }
};

export const deleteDocument = async (collectionName, documentId) => {
  try {
    const docRef = doc(db, collectionName, documentId);
    await deleteDoc(docRef);
    return { success: true };
  } catch (error) {
    console.error(`Erro ao excluir documento ${documentId} em ${collectionName}:`, error);
    throw error;
  }
};

export const getCollection = async (collectionName, options = {}) => {
  try {
    const {
      filters = [],
      sort = null,
      pageSize = 20,
      startAfterDoc = null
    } = options;
    
    let q = collection(db, collectionName);
    
    // Aplicar filtros
    if (filters.length > 0) {
      filters.forEach((filter) => {
        q = query(q, where(filter.field, filter.operator, filter.value));
      });
    }
    
    // Aplicar ordenação
    if (sort) {
      q = query(q, orderBy(sort.field, sort.direction || 'asc'));
    }
    
    // Aplicar paginação
    if (pageSize) {
      q = query(q, limit(pageSize));
    }
    
    // Aplicar cursor para paginação
    if (startAfterDoc) {
      q = query(q, startAfter(startAfterDoc));
    }
    
    const querySnapshot = await getDocs(q);
    const documents = [];
    
    querySnapshot.forEach((doc) => {
      documents.push(convertDoc(doc));
    });
    
    return {
      documents,
      lastDoc: querySnapshot.docs[querySnapshot.docs.length - 1] || null
    };
  } catch (error) {
    console.error(`Erro ao buscar coleção ${collectionName}:`, error);
    throw error;
  }
};

// Funções específicas para entidades comuns do sistema

// Produtos
export const getProducts = async (options = {}) => {
  return getCollection('products', options);
};

export const createProduct = async (productData) => {
  return createDocument('products', productData);
};

export const updateProduct = async (productId, productData) => {
  return updateDocument('products', productId, productData);
};

export const deleteProduct = async (productId) => {
  return deleteDocument('products', productId);
};

// Clientes
export const getCustomers = async (options = {}) => {
  return getCollection('customers', options);
};

export const createCustomer = async (customerData) => {
  return createDocument('customers', customerData);
};

export const updateCustomer = async (customerId, customerData) => {
  return updateDocument('customers', customerId, customerData);
};

export const deleteCustomer = async (customerId) => {
  return deleteDocument('customers', customerId);
};

// Pedidos
export const getOrders = async (options = {}) => {
  return getCollection('orders', options);
};

export const createOrder = async (orderData) => {
  return createDocument('orders', orderData);
};

export const updateOrder = async (orderId, orderData) => {
  return updateDocument('orders', orderId, orderData);
};

export const deleteOrder = async (orderId) => {
  return deleteDocument('orders', orderId);
};

// Vendas
export const getSales = async (options = {}) => {
  return getCollection('sales', options);
};

export const createSale = async (saleData) => {
  return createDocument('sales', saleData);
};

export const updateSale = async (saleId, saleData) => {
  return updateDocument('sales', saleId, saleData);
};

export const deleteSale = async (saleId) => {
  return deleteDocument('sales', saleId);
};

// Estoque/Inventário
export const getInventoryItems = async (options = {}) => {
  return getCollection('inventory', options);
};

export const createInventoryItem = async (itemData) => {
  return createDocument('inventory', itemData);
};

export const updateInventoryItem = async (itemId, itemData) => {
  return updateDocument('inventory', itemId, itemData);
};

export const deleteInventoryItem = async (itemId) => {
  return deleteDocument('inventory', itemId);
};

// Transações financeiras
export const getFinancialTransactions = async (options = {}) => {
  return getCollection('financial_transactions', options);
};

export const createFinancialTransaction = async (transactionData) => {
  return createDocument('financial_transactions', transactionData);
};

export const updateFinancialTransaction = async (transactionId, transactionData) => {
  return updateDocument('financial_transactions', transactionId, transactionData);
};

export const deleteFinancialTransaction = async (transactionId) => {
  return deleteDocument('financial_transactions', transactionId);
};

// Promoções
export const getPromotions = async (options = {}) => {
  return getCollection('promotions', options);
};

export const createPromotion = async (promotionData) => {
  return createDocument('promotions', promotionData);
};

export const updatePromotion = async (promotionId, promotionData) => {
  return updateDocument('promotions', promotionId, promotionData);
};

export const deletePromotion = async (promotionId) => {
  return deleteDocument('promotions', promotionId);
};

// Planejamento de produção
export const getProductionPlans = async (options = {}) => {
  return getCollection('production_plans', options);
};

export const createProductionPlan = async (planData) => {
  return createDocument('production_plans', planData);
};

export const updateProductionPlan = async (planId, planData) => {
  return updateDocument('production_plans', planId, planData);
};

export const deleteProductionPlan = async (planId) => {
  return deleteDocument('production_plans', planId);
};