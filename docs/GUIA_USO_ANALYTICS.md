# Guia de Uso - Sistema de Análise de Dados e Previsão de Demanda

## Introdução

Este guia explica como utilizar o sistema de análise de dados e previsão de demanda do Cozinha Pro. O sistema oferece funcionalidades avançadas para análise de vendas, previsão de demanda, detecção de anomalias e recomendações de estoque.

## Componentes Disponíveis

### 1. Tela Principal de Análises

A tela principal de análises (`AdvancedAnalyticsView`) permite visualizar todas as análises disponíveis para um produto selecionado.

**Como acessar:**
```javascript
import { AdvancedAnalyticsView } from '../components/Analytics';

// Na navegação
navigation.navigate('AdvancedAnalytics', { productId: 'id-do-produto' });
```

**Funcionalidades:**
- Seleção de produto para análise
- Escolha do método de previsão (Média Móvel ou Sazonal)
- Configuração do período de análise (30, 90 ou 180 dias)
- Visualização de previsões, tendências e correlações

### 2. Gráfico de Previsão de Demanda

O componente `DemandForecastChart` exibe previsões de demanda futura com base em dados históricos.

**Como usar:**
```javascript
import DemandForecastChart from '../components/Analytics/DemandForecastChart';

// No seu componente
<DemandForecastChart data={forecastData} productName="Nome do Produto" />
```

**Formato dos dados:**
```javascript
const forecastData = [
  // Dados históricos
  { date: new Date('2023-01-01'), quantity: 10, isForecasted: false },
  // Dados previstos
  { 
    date: new Date('2023-02-01'), 
    quantity: 15, 
    isForecasted: true,
    confidenceInterval: { lower: 12, upper: 18 }
  }
];
```

### 3. Análise de Tendências de Vendas

O componente `SalesTrendAnalysis` exibe tendências de vendas ao longo do tempo.

**Como usar:**
```javascript
import SalesTrendAnalysis from '../components/Analytics/SalesTrendAnalysis';

// No seu componente
<SalesTrendAnalysis data={trendData} productName="Nome do Produto" />
```

**Formato dos dados:**
```javascript
const trendData = [
  { 
    interval: '2023-W01', 
    date: new Date('2023-01-01'),
    quantity: 45,
    revenue: 4500,
    growthRate: 0.05 // 5% de crescimento
  }
];
```

### 4. Visualização de Correlações entre Produtos

O componente `ProductCorrelationView` exibe produtos frequentemente vendidos juntos.

**Como usar:**
```javascript
import ProductCorrelationView from '../components/Analytics/ProductCorrelationView';

// No seu componente
<ProductCorrelationView data={correlationData} productName="Nome do Produto" />
```

**Formato dos dados:**
```javascript
const correlationData = [
  { 
    id: 'produto-123',
    name: 'Produto Relacionado',
    count: 25, // vendido junto 25 vezes
    correlation: 0.35 // 35% das vendas
  }
];
```

## Serviços de Análise

### 1. Obtenção de Dados Históricos

```javascript
import { getProductHistoricalData } from '../services/analytics';

// Obter dados dos últimos 90 dias
const historicalData = await getProductHistoricalData('id-do-produto', 90);
```

### 2. Geração de Previsões

```javascript
import { 
  movingAverageForecasting,
  seasonalForecastingARIMA,
  prophetForecasting,
  lstmForecasting
} from '../services/analytics';

// Previsão com média móvel (básico)
const forecast1 = movingAverageForecasting(historicalData, 7, 30);

// Previsão sazonal (intermediário)
const forecast2 = seasonalForecastingARIMA(historicalData, 30);

// Previsão com Prophet (avançado)
const forecast3 = prophetForecasting(historicalData, 30);

// Previsão com LSTM (avançado)
const forecast4 = lstmForecasting(historicalData, 30);
```

### 3. Análise de Correlações

```javascript
import { analyzeProductCorrelations } from '../services/analytics';

// Analisar produtos vendidos junto com o produto especificado
const correlations = await analyzeProductCorrelations('id-do-produto', 90);
```

### 4. Análise de Tendências

```javascript
import { analyzeSalesTrends } from '../services/analytics';

// Analisar tendências semanais nos últimos 180 dias
const trends = await analyzeSalesTrends('id-do-produto', 180, 'week');

// Analisar tendências mensais para todos os produtos
const allProductsTrends = await analyzeSalesTrends(null, 180, 'month');
```

### 5. Detecção de Anomalias

```javascript
import { detectAnomalies } from '../services/analytics';

// Detectar anomalias nos dados históricos
const anomalies = detectAnomalies(historicalData);
```

### 6. Recomendações de Estoque

```javascript
import { generateStockRecommendations } from '../services/analytics';

// Gerar recomendações com base no estoque atual e previsões
const recommendations = generateStockRecommendations(
  'id-do-produto',
  currentStock, // estoque atual
  forecast,     // previsões futuras
  7             // lead time em dias
);
```

### 7. Análise de Impacto de Promoções

```javascript
import { 
  analyzePromotionImpact,
  predictPromotionImpact,
  getProductPromotionHistory 
} from '../services/analytics';

// Obter histórico de promoções
const promotionHistory = await getProductPromotionHistory('id-do-produto', 90);

// Analisar impacto de uma promoção passada
const impact = await analyzePromotionImpact('id-do-produto', promotionData, 14);

// Prever impacto de uma promoção futura
const predictedImpact = await predictPromotionImpact('id-do-produto', plannedPromotion);
```

## Gerenciamento de Cache

O sistema implementa cache para consultas frequentes ao Firestore. Para limpar o cache manualmente:

```javascript
import { clearQueryCache } from '../services/analytics';

// Limpar todo o cache de consultas
clearQueryCache();
```

## Exemplos de Uso Comuns

### Exemplo 1: Exibir previsão de demanda para um produto

```javascript
import React, { useState, useEffect } from 'react';
import { View, Text } from 'react-native';
import { getProductHistoricalData, seasonalForecastingARIMA } from '../services/analytics';
import DemandForecastChart from '../components/Analytics/DemandForecastChart';

const ProductForecastScreen = ({ route }) => {
  const { productId, productName } = route.params;
  const [forecastData, setForecastData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    const loadForecast = async () => {
      try {
        // Obter dados históricos
        const historicalData = await getProductHistoricalData(productId, 90);
        
        // Gerar previsão
        const forecast = seasonalForecastingARIMA(historicalData, 30);
        
        // Combinar dados históricos e previsão
        setForecastData({
          historicalData,
          forecast
        });
      } catch (error) {
        console.error('Erro ao carregar previsão:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadForecast();
  }, [productId]);
  
  if (isLoading) {
    return <Text>Carregando...</Text>;
  }
  
  return (
    <View>
      <DemandForecastChart data={forecastData} productName={productName} />
    </View>
  );
};
```

### Exemplo 2: Analisar correlações e gerar recomendações

```javascript
import React, { useState, useEffect } from 'react';
import { View, Text } from 'react-native';
import { analyzeProductCorrelations } from '../services/analytics';
import ProductCorrelationView from '../components/Analytics/ProductCorrelationView';

const ProductCorrelationsScreen = ({ route }) => {
  const { productId, productName } = route.params;
  const [correlationData, setCorrelationData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    const loadCorrelations = async () => {
      try {
        // Analisar correlações
        const correlations = await analyzeProductCorrelations(productId, 90);
        setCorrelationData(correlations);
      } catch (error) {
        console.error('Erro ao carregar correlações:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadCorrelations();
  }, [productId]);
  
  if (isLoading) {
    return <Text>Carregando...</Text>;
  }
  
  return (
    <View>
      <ProductCorrelationView data={correlationData} productName={productName} />
    </View>
  );
};
```

## Considerações de Performance

- O sistema utiliza cache para reduzir consultas ao Firestore
- Para grandes volumes de dados, considere implementar paginação
- Os algoritmos avançados (Prophet e LSTM) exigem mais dados históricos e recursos computacionais
- Para dispositivos com recursos limitados, prefira os algoritmos mais simples (Média Móvel)

## Solução de Problemas

### Dados insuficientes para previsão

Se você receber o erro "Dados históricos insuficientes para previsão confiável", verifique:

1. Se o produto tem pelo menos 14 registros de vendas no período analisado
2. Se o ID do produto está correto
3. Tente aumentar o período de análise (ex: de 30 para 90 dias)

### Previsões imprecisas

Se as previsões parecerem imprecisas:

1. Verifique se há anomalias nos dados históricos usando `detectAnomalies()`
2. Experimente diferentes algoritmos de previsão
3. Considere fatores externos como promoções ou sazonalidade

## Próximos Passos

O sistema de análise continuará evoluindo com novas funcionalidades:

1. Previsão de múltiplos produtos simultaneamente
2. Análise de impacto de fatores externos (clima, feriados)
3. Dashboard administrativo para configuração de parâmetros
4. Exportação de relatórios em PDF
5. Visualizações mais avançadas e interativas

Para sugestões ou dúvidas sobre o sistema de análise, entre em contato com a equipe de desenvolvimento.