/**
 * Serviço de Processamento em Lote para Análise de Dados
 * 
 * Este serviço implementa funcionalidades para processamento eficiente de grandes
 * volumes de dados, otimizando consultas ao Firestore e reduzindo o tempo de resposta
 * para análises complexas.
 */

import { collection, query, where, orderBy, limit, getDocs, writeBatch } from 'firebase/firestore';
import { db } from '../../config/firebase';

class BatchProcessingService {
  /**
   * Processa dados em lote para análise
   * @param {string} collectionName - Nome da coleção no Firestore
   * @param {Object} queryParams - Parâmetros de consulta (filtros, ordenação)
   * @param {number} batchSize - Tamanho do lote para processamento
   * @param {Function} processFn - Função de processamento para cada lote
   * @returns {Promise<Array>} - Resultados processados
   */
  async processBatch(collectionName, queryParams, batchSize = 100, processFn) {
    const results = [];
    let lastDoc = null;
    let hasMore = true;
    
    try {
      while (hasMore) {
        // Construir consulta com paginação
        let q = collection(db, collectionName);
        
        // Aplicar filtros se fornecidos
        if (queryParams.filters) {
          queryParams.filters.forEach(filter => {
            q = query(q, where(filter.field, filter.operator, filter.value));
          });
        }
        
        // Aplicar ordenação
        if (queryParams.orderBy) {
          q = query(q, orderBy(queryParams.orderBy.field, queryParams.orderBy.direction || 'asc'));
        }
        
        // Aplicar cursor para paginação
        if (lastDoc) {
          q = query(q, startAfter(lastDoc));
        }
        
        // Limitar tamanho do lote
        q = query(q, limit(batchSize));
        
        // Executar consulta
        const snapshot = await getDocs(q);
        
        // Verificar se há mais dados
        if (snapshot.empty || snapshot.docs.length < batchSize) {
          hasMore = false;
        } else {
          lastDoc = snapshot.docs[snapshot.docs.length - 1];
        }
        
        // Processar documentos do lote atual
        const batchData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        
        // Aplicar função de processamento personalizada
        const processedData = await processFn(batchData);
        results.push(...processedData);
      }
      
      return results;
    } catch (error) {
      console.error('Erro no processamento em lote:', error);
      throw error;
    }
  }
  
  /**
   * Otimiza consultas ao Firestore usando índices compostos
   * @param {string} collectionName - Nome da coleção
   * @param {Object} indexFields - Campos para indexação composta
   * @param {Object} queryParams - Parâmetros de consulta
   * @returns {Promise<Array>} - Resultados da consulta otimizada
   */
  async optimizedQuery(collectionName, indexFields, queryParams) {
    try {
      // Construir consulta otimizada usando índices compostos
      let q = collection(db, collectionName);
      
      // Aplicar filtros otimizados na ordem correta para usar índices compostos
      indexFields.forEach(field => {
        if (queryParams[field.name]) {
          q = query(q, where(field.name, field.operator || '==', queryParams[field.name]));
        }
      });
      
      // Aplicar ordenação se necessário
      if (queryParams.orderBy) {
        q = query(q, orderBy(queryParams.orderBy.field, queryParams.orderBy.direction || 'asc'));
      }
      
      // Executar consulta otimizada
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    } catch (error) {
      console.error('Erro na consulta otimizada:', error);
      throw error;
    }
  }
  
  /**
   * Executa operações em lote no Firestore para melhor performance
   * @param {Array} operations - Lista de operações (create, update, delete)
   * @returns {Promise<void>}
   */
  async executeBatchOperations(operations) {
    try {
      const batch = writeBatch(db);
      
      operations.forEach(op => {
        const docRef = doc(db, op.collection, op.docId);
        
        switch (op.type) {
          case 'create':
          case 'update':
            batch.set(docRef, op.data, { merge: op.type === 'update' });
            break;
          case 'delete':
            batch.delete(docRef);
            break;
          default:
            console.warn('Operação desconhecida:', op.type);
        }
      });
      
      await batch.commit();
      console.log(`${operations.length} operações executadas com sucesso em lote`);
    } catch (error) {
      console.error('Erro ao executar operações em lote:', error);
      throw error;
    }
  }
}

export default new BatchProcessingService();