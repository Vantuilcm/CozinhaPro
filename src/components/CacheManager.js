import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, Title, Text, Button, Divider, Surface, ActivityIndicator } from 'react-native-paper';
import useCache from '../hooks/useCache';
import theme from '../theme';

/**
 * Componente para gerenciar o cache e exibir estatísticas
 */
const CacheManager = ({ onClearCache }) => {
  const { cacheStats, clearCache } = useCache();
  const [loading, setLoading] = React.useState(false);
  
  // Limpar todo o cache
  const handleClearCache = async () => {
    setLoading(true);
    await clearCache();
    
    // Executar callback (para atualizar dados)
    if (onClearCache) {
      await onClearCache();
    }
    
    setLoading(false);
  };
  
  // Calcular taxa de acerto (hit rate)
  const totalRequests = cacheStats.hits + cacheStats.misses;
  const hitRate = totalRequests > 0 ? Math.round((cacheStats.hits / totalRequests) * 100) : 0;
  
  return (
    <Card style={styles.container}>
      <Card.Content>
        <Title style={styles.title}>Gerenciador de Cache</Title>
        
        <View style={styles.statsRow}>
          <Surface style={styles.statCard}>
            <Text style={styles.statValue}>{cacheStats.size}</Text>
            <Text style={styles.statLabel}>Itens em Cache</Text>
          </Surface>
          
          <Surface style={styles.statCard}>
            <Text style={styles.statValue}>{hitRate}%</Text>
            <Text style={styles.statLabel}>Taxa de Acerto</Text>
          </Surface>
          
          <Surface style={styles.statCard}>
            <Text style={styles.statValue}>{cacheStats.hits}</Text>
            <Text style={styles.statLabel}>Cache Hits</Text>
          </Surface>
        </View>
        
        <Divider style={styles.divider} />
        
        <Text style={styles.description}>
          O cache ajuda a melhorar a performance armazenando dados frequentemente acessados.
          Limpar o cache forçará o aplicativo a buscar dados atualizados.
        </Text>
        
        <Button 
          mode="contained" 
          icon="refresh" 
          onPress={handleClearCache}
          style={styles.button}
          disabled={loading}
        >
          {loading ? 'Limpando...' : 'Limpar Cache'}
        </Button>
        
        {loading && <ActivityIndicator style={styles.loader} />}
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    margin: 16,
  },
  title: {
    fontSize: 18,
    marginBottom: 16,
    color: theme.colors.primary,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statCard: {
    padding: 16,
    borderRadius: 8,
    flex: 1,
    margin: 4,
    alignItems: 'center',
    elevation: 1,
  },
  statValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  statLabel: {
    fontSize: 12,
    color: theme.colors.placeholder,
    marginTop: 4,
  },
  divider: {
    marginVertical: 16,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
    color: theme.colors.text,
  },
  button: {
    marginTop: 8,
  },
  loader: {
    marginTop: 16,
  }
});

export default CacheManager; 