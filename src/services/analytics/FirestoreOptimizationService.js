/**
 * Serviço de Otimização de Consultas ao Firestore
 * 
 * Este serviço implementa técnicas avançadas para otimizar consultas ao Firestore,
 * reduzindo custos de leitura e melhorando o desempenho do sistema de análise de dados.
 */

import { collection, query, where, orderBy, limit, getDocs, startAfter, startAt, endAt } from 'firebase/firestore';
import { db } from '../../config/firebase';

class FirestoreOptimizationService {
  /**
   * Executa consulta paginada com cache local
   * @param {string} collectionName - Nome da coleção
   * @param {Object} queryParams - Parâmetros de consulta
   * @param {number} pageSize - Tamanho da página
   * @param {Object} lastDoc - Último documento da página anterior
   * @returns {Promise<Object>} - Resultados paginados e cursor para próxima página
   */
  async paginatedQuery(collectionName, queryParams = {}, pageSize = 20, lastDoc = null) {
    try {
      // Construir consulta base
      let q = collection(db, collectionName);
      
      // Aplicar filtros
      if (queryParams.filters && Array.isArray(queryParams.filters)) {
        queryParams.filters.forEach(filter => {
          if (filter.field && filter.operator && filter.value !== undefined) {
            q = query(q, where(filter.field, filter.operator, filter.value));
          }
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
      
      // Limitar tamanho da página
      q = query(q, limit(pageSize));
      
      // Executar consulta com cache local
      const snapshot = await getDocs(q);
      
      // Processar resultados
      const results = [];
      snapshot.forEach(doc => {
        results.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      // Retornar resultados e cursor para próxima página
      return {
        data: results,
        lastDoc: snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null,
        hasMore: snapshot.docs.length === pageSize
      };
    } catch (error) {
      console.error('Erro na consulta paginada:', error);
      throw error;
    }
  }
  
  /**
   * Executa consulta com índices compostos para melhor performance
   * @param {string} collectionName - Nome da coleção
   * @param {Array} compositeFilters - Filtros compostos na ordem correta
   * @param {Object} rangeParams - Parâmetros para consulta por intervalo
   * @returns {Promise<Array>} - Resultados da consulta
   */
  async compositeIndexQuery(collectionName, compositeFilters = [], rangeParams = null) {
    try {
      // Construir consulta base
      let q = collection(db, collectionName);
      
      // Aplicar filtros compostos na ordem correta para usar índices compostos
      compositeFilters.forEach(filter => {
        if (filter.field && filter.operator && filter.value !== undefined) {
          q = query(q, where(filter.field, filter.operator, filter.value));
        }
      });
      
      // Aplicar ordenação (deve corresponder ao índice composto)
      if (rangeParams && rangeParams.orderByField) {
        q = query(q, orderBy(rangeParams.orderByField, rangeParams.orderDirection || 'asc'));
        
        // Aplicar intervalo se fornecido
        if (rangeParams.startValue !== undefined) {
          q = query(q, startAt(rangeParams.startValue));
        }
        
        if (rangeParams.endValue !== undefined) {
          q = query(q, endAt(rangeParams.endValue));
        }
      }
      
      // Executar consulta
      const snapshot = await getDocs(q);
      
      // Processar resultados
      const results = [];
      snapshot.forEach(doc => {
        results.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      return results;
    } catch (error) {
      console.error('Erro na consulta com índice composto:', error);
      throw error;
    }
  }
  
  /**
   * Executa consulta agregada para análise de dados
   * @param {string} collectionName - Nome da coleção
   * @param {Object} queryParams - Parâmetros de consulta
   * @param {Object} aggregation - Configuração de agregação
   * @returns {Promise<Object>} - Resultados agregados
   */
  async aggregateQuery(collectionName, queryParams = {}, aggregation = {}) {
    try {
      // Obter dados brutos primeiro
      const rawData = await this.paginatedQuery(
        collectionName, 
        queryParams, 
        1000 // Tamanho maior para agregação
      );
      
      // Processar agregação no cliente (já que Firestore tem suporte limitado para agregações)
      const results = {};
      
      // Agrupar por campo
      if (aggregation.groupBy) {
        const groupedData = this.groupByField(rawData.data, aggregation.groupBy);
        
        // Aplicar funções de agregação para cada grupo
        if (aggregation.functions && Array.isArray(aggregation.functions)) {
          for (const [groupKey, groupItems] of Object.entries(groupedData)) {
            if (!results[groupKey]) {
              results[groupKey] = { key: groupKey, count: groupItems.length };
            }
            
            // Aplicar cada função de agregação
            aggregation.functions.forEach(func => {
              if (func.type && func.field) {
                const value = this.calculateAggregation(groupItems, func.type, func.field);
                results[groupKey][`${func.type}_${func.field}`] = value;
              }
            });
          }
        }
      } else {
        // Agregação global sem agrupamento
        results.total = { count: rawData.data.length };
        
        if (aggregation.functions && Array.isArray(aggregation.functions)) {
          aggregation.functions.forEach(func => {
            if (func.type && func.field) {
              const value = this.calculateAggregation(rawData.data, func.type, func.field);
              results.total[`${func.type}_${func.field}`] = value;
            }
          });
        }
      }
      
      return Object.values(results);
    } catch (error) {
      console.error('Erro na consulta agregada:', error);
      throw error;
    }
  }
  
  /**
   * Agrupa dados por um campo específico
   * @param {Array} data - Dados a serem agrupados
   * @param {string} field - Campo para agrupamento
   * @returns {Object} - Dados agrupados
   */
  groupByField(data, field) {
    return data.reduce((groups, item) => {
      const key = this.getNestedProperty(item, field) || 'undefined';
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(item);
      return groups;
    }, {});
  }
  
  /**
   * Calcula agregação para um conjunto de dados
   * @param {Array} items - Itens para agregação
   * @param {string} type - Tipo de agregação (sum, avg, min, max, count)
   * @param {string} field - Campo para agregação
   * @returns {number} - Resultado da agregação
   */
  calculateAggregation(items, type, field) {
    if (!items || items.length === 0) return null;
    
    switch (type.toLowerCase()) {
      case 'sum':
        return items.reduce((sum, item) => {
          const value = this.getNestedProperty(item, field);
          return sum + (typeof value === 'number' ? value : 0);
        }, 0);
        
      case 'avg':
        const sum = items.reduce((acc, item) => {
          const value = this.getNestedProperty(item, field);
          return acc + (typeof value === 'number' ? value : 0);
        }, 0);
        return sum / items.length;
        
      case 'min':
        return Math.min(...items.map(item => {
          const value = this.getNestedProperty(item, field);
          return typeof value === 'number' ? value : Infinity;
        }));
        
      case 'max':
        return Math.max(...items.map(item => {
          const value = this.getNestedProperty(item, field);
          return typeof value === 'number' ? value : -Infinity;
        }));
        
      case 'count':
        return items.length;
        
      default:
        return null;
    }
  }
  
  /**
   * Obtém valor de propriedade aninhada
   * @param {Object} obj - Objeto
   * @param {string} path - Caminho da propriedade (ex: 'user.profile.name')
   * @returns {*} - Valor da propriedade
   */
  getNestedProperty(obj, path) {
    return path.split('.').reduce((prev, curr) => 
      prev && prev[curr] !== undefined ? prev[curr] : undefined, obj);
  }
}

export default new FirestoreOptimizationService();