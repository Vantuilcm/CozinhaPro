import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Hook personalizado para gerenciar cache de dados
 * @returns {Object} - Métodos para gerenciar cache
 */
const useCache = () => {
  const [cacheStats, setCacheStats] = useState({
    hits: 0,
    misses: 0,
    size: 0
  });

  // Obter item do cache
  const getItem = async (key, options = {}) => {
    try {
      const cacheKey = `cache_${key}`;
      const cachedData = await AsyncStorage.getItem(cacheKey);
      
      if (cachedData) {
        const { data, timestamp, ttl } = JSON.parse(cachedData);
        const now = new Date().getTime();
        
        // Verificar se o cache ainda é válido baseado no TTL
        if (!ttl || (now - timestamp) < ttl) {
          // Cache hit
          setCacheStats(prev => ({ ...prev, hits: prev.hits + 1 }));
          return { data, fromCache: true };
        }
      }
      
      // Cache miss
      setCacheStats(prev => ({ ...prev, misses: prev.misses + 1 }));
      return { data: null, fromCache: false };
    } catch (error) {
      console.error('Erro ao obter item do cache:', error);
      return { data: null, fromCache: false, error };
    }
  };
  
  // Salvar item no cache
  const setItem = async (key, data, options = {}) => {
    try {
      const cacheKey = `cache_${key}`;
      const timestamp = new Date().getTime();
      const { ttl = 3600000 } = options; // TTL padrão: 1 hora
      
      const cacheObject = {
        data,
        timestamp,
        ttl
      };
      
      await AsyncStorage.setItem(cacheKey, JSON.stringify(cacheObject));
      
      // Atualizar estatísticas
      updateCacheSize();
      
      return true;
    } catch (error) {
      console.error('Erro ao salvar item no cache:', error);
      return false;
    }
  };
  
  // Remover item do cache
  const removeItem = async (key) => {
    try {
      const cacheKey = `cache_${key}`;
      await AsyncStorage.removeItem(cacheKey);
      
      // Atualizar estatísticas
      updateCacheSize();
      
      return true;
    } catch (error) {
      console.error('Erro ao remover item do cache:', error);
      return false;
    }
  };
  
  // Limpar todo o cache
  const clearCache = async () => {
    try {
      // Obter todas as chaves
      const keys = await AsyncStorage.getAllKeys();
      
      // Filtrar apenas as chaves de cache
      const cacheKeys = keys.filter(key => key.startsWith('cache_'));
      
      // Remover todas as chaves de cache
      if (cacheKeys.length > 0) {
        await AsyncStorage.multiRemove(cacheKeys);
      }
      
      // Resetar estatísticas
      setCacheStats({
        hits: 0,
        misses: 0,
        size: 0
      });
      
      return true;
    } catch (error) {
      console.error('Erro ao limpar cache:', error);
      return false;
    }
  };
  
  // Verificar tamanho do cache
  const updateCacheSize = async () => {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(key => key.startsWith('cache_'));
      
      // Definir tamanho do cache como número de itens
      setCacheStats(prev => ({ ...prev, size: cacheKeys.length }));
    } catch (error) {
      console.error('Erro ao verificar tamanho do cache:', error);
    }
  };
  
  // Função auxiliar para utilização em conjunto com APIs
  const withCache = async (key, fetchFunction, options = {}) => {
    try {
      // Tentar obter do cache primeiro
      const { data: cachedData, fromCache } = await getItem(key, options);
      
      if (fromCache && cachedData) {
        return { data: cachedData, fromCache: true };
      }
      
      // Se não estiver no cache ou expirado, buscar dados
      const data = await fetchFunction();
      
      // Salvar no cache
      await setItem(key, data, options);
      
      return { data, fromCache: false };
    } catch (error) {
      console.error(`Erro ao buscar dados com cache para ${key}:`, error);
      return { data: null, fromCache: false, error };
    }
  };
  
  // Inicializar: verificar tamanho do cache
  useEffect(() => {
    updateCacheSize();
  }, []);
  
  return {
    getItem,
    setItem,
    removeItem,
    clearCache,
    withCache,
    cacheStats
  };
};

export default useCache; 