import { firebase } from '../firebase/config';

/**
 * Serviço para gerenciar movimentações de inventário
 * Fornece funções para registrar entradas, saídas e ajustes de estoque
 */
const inventoryMovementService = {
  /**
   * Registra uma movimentação de inventário
   * @param {Object} movementData - Dados da movimentação
   * @returns {Promise<string>} - ID da movimentação criada
   */
  registerMovement: async (movementData) => {
    try {
      const userID = firebase.auth().currentUser.uid;
      
      // Validar dados obrigatórios
      if (!movementData.productId || !movementData.quantity || !movementData.type) {
        throw new Error('Dados incompletos para registrar movimentação');
      }
      
      // Criar objeto de movimentação
      const movement = {
        productId: movementData.productId,
        quantity: Number(movementData.quantity),
        type: movementData.type, // 'in', 'out', 'adjustment'
        reason: movementData.reason || '',
        reference: movementData.reference || '',
        userId: userID,
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
      };
      
      // Adicionar movimentação ao Firestore
      const docRef = await firebase.firestore().collection('inventory_movements').add(movement);
      
      // Atualizar quantidade do produto no inventário
      const productRef = firebase.firestore().collection('products').doc(movementData.productId);
      const productDoc = await productRef.get();
      
      if (productDoc.exists) {
        const productData = productDoc.data();
        let newQuantity = productData.quantity || 0;
        
        // Calcular nova quantidade baseada no tipo de movimentação
        if (movement.type === 'in') {
          newQuantity += movement.quantity;
        } else if (movement.type === 'out') {
          newQuantity -= movement.quantity;
          // Evitar quantidade negativa
          if (newQuantity < 0) newQuantity = 0;
        } else if (movement.type === 'adjustment') {
          // Para ajustes, a quantidade informada é o valor final
          newQuantity = movement.quantity;
        }
        
        // Atualizar produto
        await productRef.update({ 
          quantity: newQuantity,
          lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        // Verificar se precisa criar notificação de estoque baixo
        if (newQuantity <= (productData.minQuantity || 0) && newQuantity > 0) {
          await createLowStockNotification(productData, newQuantity);
        }
      }
      
      return docRef.id;
    } catch (error) {
      console.error('Erro ao registrar movimentação:', error);
      throw error;
    }
  },
  
  /**
   * Busca movimentações de um produto específico
   * @param {string} productId - ID do produto
   * @param {number} limit - Limite de resultados
   * @returns {Promise<Array>} - Lista de movimentações
   */
  getProductMovements: async (productId, limit = 10) => {
    try {
      const movementsRef = firebase.firestore().collection('inventory_movements')
        .where('productId', '==', productId)
        .orderBy('timestamp', 'desc')
        .limit(limit);
      
      const snapshot = await movementsRef.get();
      const movements = [];
      
      snapshot.forEach(doc => {
        const movement = doc.data();
        movement.id = doc.id;
        movements.push(movement);
      });
      
      return movements;
    } catch (error) {
      console.error('Erro ao buscar movimentações do produto:', error);
      throw error;
    }
  },
  
  /**
   * Busca todas as movimentações com opções de filtro
   * @param {Object} options - Opções de filtro
   * @returns {Promise<Array>} - Lista de movimentações
   */
  getAllMovements: async (options = {}) => {
    try {
      let query = firebase.firestore().collection('inventory_movements')
        .orderBy('timestamp', 'desc');
      
      // Aplicar filtros
      if (options.type) {
        query = query.where('type', '==', options.type);
      }
      
      if (options.startDate) {
        query = query.where('timestamp', '>=', options.startDate);
      }
      
      if (options.endDate) {
        query = query.where('timestamp', '<=', options.endDate);
      }
      
      if (options.limit) {
        query = query.limit(options.limit);
      }
      
      const snapshot = await query.get();
      const movements = [];
      
      // Processar resultados
      const promises = snapshot.docs.map(async (doc) => {
        const movement = doc.data();
        movement.id = doc.id;
        
        // Buscar informações do produto
        if (movement.productId) {
          try {
            const productDoc = await firebase.firestore()
              .collection('products')
              .doc(movement.productId)
              .get();
              
            if (productDoc.exists) {
              movement.productName = productDoc.data().name;
              movement.productUnit = productDoc.data().unit;
            }
          } catch (error) {
            console.error('Erro ao buscar produto:', error);
          }
        }
        
        return movement;
      });
      
      return Promise.all(promises);
    } catch (error) {
      console.error('Erro ao buscar movimentações:', error);
      throw error;
    }
  },
};

/**
 * Cria uma notificação de estoque baixo
 * @param {Object} product - Dados do produto
 * @param {number} currentQuantity - Quantidade atual
 */
async function createLowStockNotification(product, currentQuantity) {
  try {
    const userID = firebase.auth().currentUser.uid;
    
    // Verificar se já existe uma notificação recente para este produto
    const recentNotifications = await firebase.firestore().collection('notifications')
      .where('userID', '==', userID)
      .where('type', '==', 'inventory')
      .where('data.productId', '==', product.id)
      .where('createdAt', '>=', new Date(Date.now() - 24 * 60 * 60 * 1000)) // Últimas 24h
      .get();
    
    // Se já existe notificação recente, não criar outra
    if (!recentNotifications.empty) return;
    
    // Criar notificação
    const notification = {
      userID,
      title: 'Estoque Baixo',
      message: `${product.name} está com estoque baixo (${currentQuantity} ${product.unit || 'unidades'})`,
      type: 'inventory',
      priority: 'high',
      read: false,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      data: {
        screen: 'Inventory',
        productId: product.id,
        currentQuantity
      }
    };
    
    await firebase.firestore().collection('notifications').add(notification);
  } catch (error) {
    console.error('Erro ao criar notificação de estoque baixo:', error);
  }
}

export default inventoryMovementService;