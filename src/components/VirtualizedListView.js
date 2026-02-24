import React, { useState, useEffect, useCallback } from 'react';
import { FlatList, View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useCache } from '../hooks/useCache';

/**
 * Componente VirtualizedListView
 * 
 * Um componente otimizado para renderizar grandes volumes de dados com:
 * - Virtualização (apenas renderiza itens visíveis na tela)
 * - Paginação (carrega dados em lotes)
 * - Cache (armazena dados já carregados para acesso rápido)
 * - Pull-to-refresh (atualiza dados)
 * - Indicadores de carregamento
 * 
 * @param {Object} props - Propriedades do componente
 * @param {Array} props.data - Dados a serem renderizados (se já estiverem disponíveis)
 * @param {Function} props.fetchData - Função para buscar dados (deve retornar Promise com { items, hasMore })
 * @param {Function} props.renderItem - Função para renderizar cada item
 * @param {String} props.cacheKey - Chave para armazenar em cache (opcional)
 * @param {Number} props.pageSize - Tamanho da página para paginação (padrão: 20)
 * @param {Number} props.cacheTTL - Tempo de vida do cache em segundos (padrão: 300 - 5 minutos)
 * @param {Object} props.listProps - Props adicionais para o FlatList
 */
const VirtualizedListView = ({
  data: initialData,
  fetchData,
  renderItem,
  cacheKey,
  pageSize = 20,
  cacheTTL = 300,
  emptyMessage = "Nenhum item encontrado",
  listProps = {},
}) => {
  const { colors } = useTheme();
  const { getCache, setCache } = useCache();
  
  const [data, setData] = useState(initialData || []);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState(null);

  // Função para carregar dados com suporte a cache
  const loadData = useCallback(async (pageNumber = 1, shouldRefresh = false) => {
    try {
      setError(null);
      
      // Se estiver atualizando, não use cache
      if (!shouldRefresh && cacheKey && pageNumber === 1) {
        const cachedData = await getCache(`${cacheKey}_page_${pageNumber}`);
        if (cachedData) {
          setData(cachedData.items);
          setHasMore(cachedData.hasMore);
          return;
        }
      }

      // Buscar dados da fonte
      const result = await fetchData(pageNumber, pageSize);
      
      // Atualizar estado com os dados recebidos
      if (shouldRefresh || pageNumber === 1) {
        setData(result.items);
      } else {
        setData(prevData => [...prevData, ...result.items]);
      }
      
      setHasMore(result.hasMore);
      
      // Armazenar em cache se necessário
      if (cacheKey) {
        await setCache(`${cacheKey}_page_${pageNumber}`, result, cacheTTL);
      }
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
      setError('Não foi possível carregar os dados. Tente novamente.');
    }
  }, [cacheKey, fetchData, getCache, pageSize, setCache]);

  // Carregar dados iniciais
  useEffect(() => {
    if (!initialData) {
      setLoading(true);
      loadData().finally(() => setLoading(false));
    }
  }, [initialData, loadData]);

  // Função para carregar mais itens (paginação)
  const handleLoadMore = useCallback(() => {
    if (loading || !hasMore) return;
    
    setLoading(true);
    const nextPage = page + 1;
    setPage(nextPage);
    
    loadData(nextPage).finally(() => setLoading(false));
  }, [hasMore, loadData, loading, page]);

  // Função para atualizar dados (pull-to-refresh)
  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setPage(1);
    
    loadData(1, true).finally(() => setRefreshing(false));
  }, [loadData]);

  // Renderizar indicador de carregamento no rodapé
  const renderFooter = () => {
    if (!loading || refreshing) return null;
    
    return (
      <View style={styles.footerContainer}>
        <ActivityIndicator size="small" color={colors.primary} />
        <Text style={[styles.footerText, { color: colors.text }]}>Carregando mais itens...</Text>
      </View>
    );
  };

  // Renderizar mensagem de erro
  const renderError = () => {
    if (!error) return null;
    
    return (
      <View style={styles.errorContainer}>
        <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
      </View>
    );
  };

  // Renderizar mensagem quando não há itens
  const renderEmpty = () => {
    if (loading && !refreshing) return null;
    
    return (
      <View style={styles.emptyContainer}>
        <Text style={[styles.emptyText, { color: colors.text }]}>{emptyMessage}</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {renderError()}
      
      <FlatList
        data={data}
        renderItem={renderItem}
        keyExtractor={(item, index) => item.id || `item-${index}`}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={renderEmpty}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={10}
        removeClippedSubviews={true}
        {...listProps}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  footerContainer: {
    padding: 10,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  footerText: {
    marginLeft: 10,
    fontSize: 14,
  },
  errorContainer: {
    padding: 10,
    backgroundColor: 'rgba(255, 0, 0, 0.1)',
    borderRadius: 5,
    margin: 10,
  },
  errorText: {
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
  },
});

export default VirtualizedListView;