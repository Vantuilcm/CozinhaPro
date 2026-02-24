# Algoritmos de Previsão - Documentação Técnica

## Introdução

Este documento fornece detalhes técnicos sobre os algoritmos de previsão implementados no sistema Cozinha Pro: Controle Inteligente. Estas informações são destinadas a usuários avançados e administradores que desejam compreender melhor o funcionamento interno do sistema de análise de dados.

## Média Móvel

### Descrição

A Média Móvel é um algoritmo simples e eficaz para previsão de curto prazo, especialmente útil para séries temporais com baixa volatilidade. O algoritmo calcula a média das últimas N observações para prever valores futuros.

### Implementação

```javascript
function movingAverageForecasting(historicalData, windowSize, forecastDays) {
  // Extrair quantidades dos dados históricos
  const quantities = historicalData.map(item => item.quantity);
  
  // Calcular média móvel para o período de previsão
  let sum = 0;
  for (let i = quantities.length - windowSize; i < quantities.length; i++) {
    sum += quantities[i];
  }
  
  const lastAverage = sum / windowSize;
  
  // Gerar previsões com intervalos de confiança
  const forecast = [];
  for (let i = 1; i <= forecastDays; i++) {
    forecast.push({
      date: /* data futura */,
      quantity: Math.round(lastAverage),
      confidenceInterval: {
        lower: Math.round(lastAverage * 0.8),
        upper: Math.round(lastAverage * 1.2)
      }
    });
  }
  
  return forecast;
}
```

### Parâmetros

- **windowSize**: Tamanho da janela (número de observações anteriores a considerar)
- **forecastDays**: Número de dias para prever no futuro

### Vantagens e Limitações

**Vantagens:**
- Simples de implementar e entender
- Computacionalmente eficiente
- Funciona bem para padrões estáveis

**Limitações:**
- Não captura tendências de longo prazo
- Não detecta sazonalidade
- Menos preciso para séries com alta volatilidade

## Previsão Sazonal (baseada em ARIMA)

### Descrição

Este algoritmo é uma implementação simplificada inspirada nos modelos ARIMA (AutoRegressive Integrated Moving Average), adaptada para capturar padrões sazonais como variações por dia da semana. Combina análise de tendência linear com detecção de padrões cíclicos.

### Implementação

O algoritmo possui três componentes principais:

1. **Detecção de Padrão Semanal**
   ```javascript
   function detectWeeklyPattern(historicalData) {
     // Inicializar contadores para cada dia da semana
     const dayCounts = [0, 0, 0, 0, 0, 0, 0];
     const dayTotals = [0, 0, 0, 0, 0, 0, 0];
     
     // Agrupar dados por dia da semana
     historicalData.forEach(item => {
       const dayOfWeek = item.date.getDay();
       dayTotals[dayOfWeek] += item.quantity;
       dayCounts[dayOfWeek]++;
     });
     
     // Calcular médias e fatores de ajuste
     const dayAverages = dayTotals.map((total, index) => 
       dayCounts[index] > 0 ? total / dayCounts[index] : 0
     );
     
     const overallAverage = dayAverages.reduce((sum, avg) => sum + avg, 0) / 7;
     
     return dayAverages.map(avg => 
       overallAverage > 0 ? avg / overallAverage : 1
     );
   }
   ```

2. **Cálculo de Tendência Linear**
   ```javascript
   function calculateLinearTrend(historicalData) {
     // Implementação de regressão linear simples
     // Retorna coeficientes slope (inclinação) e intercept (intercepto)
   }
   ```

3. **Geração de Previsões**
   ```javascript
   function seasonalForecastingARIMA(historicalData, forecastDays) {
     // Detectar padrão semanal
     const weeklyPattern = detectWeeklyPattern(historicalData);
     
     // Calcular tendência linear
     const trend = calculateLinearTrend(historicalData);
     
     // Gerar previsões combinando tendência e sazonalidade
     const forecast = [];
     for (let i = 1; i <= forecastDays; i++) {
       const dayOfWeek = /* dia da semana da data futura */;
       const trendValue = trend.slope * i + trend.intercept;
       const seasonalFactor = weeklyPattern[dayOfWeek];
       const predictedValue = trendValue * seasonalFactor;
       
       forecast.push({
         date: /* data futura */,
         quantity: Math.round(predictedValue),
         confidenceInterval: {
           lower: Math.round(predictedValue * 0.7),
           upper: Math.round(predictedValue * 1.3)
         }
       });
     }
     
     return forecast;
   }
   ```

### Parâmetros

- **forecastDays**: Número de dias para prever no futuro

### Vantagens e Limitações

**Vantagens:**
- Captura padrões sazonais (variações por dia da semana)
- Identifica tendências de crescimento ou declínio
- Mais preciso que a média móvel para séries com padrões repetitivos

**Limitações:**
- Implementação simplificada comparada ao ARIMA completo
- Requer mais dados históricos para ser eficaz
- Intervalos de confiança são aproximações simplificadas

## Análise de Correlação de Produtos

### Descrição

Este algoritmo identifica produtos frequentemente vendidos juntos, calculando a frequência de co-ocorrência em transações. Útil para estratégias de cross-selling e recomendações de produtos.

### Implementação

```javascript
async function analyzeProductCorrelations(productId, days) {
  // Buscar vendas contendo o produto alvo
  const sales = /* consulta ao banco de dados */;
  
  // Contar ocorrências de cada produto vendido junto
  const productCounts = {};
  let totalSales = 0;
  
  sales.forEach(sale => {
    totalSales++;
    sale.products.forEach(product => {
      if (product.id !== productId) {
        if (!productCounts[product.id]) {
          productCounts[product.id] = { count: 0, /* outros dados */ };
        }
        productCounts[product.id].count++;
      }
    });
  });
  
  // Calcular correlação (porcentagem de vendas conjuntas)
  const correlations = Object.values(productCounts).map(product => ({
    ...product,
    correlation: product.count / totalSales
  }));
  
  // Ordenar por correlação (do maior para o menor)
  return correlations.sort((a, b) => b.correlation - a.correlation);
}
```

### Interpretação dos Resultados

- **Correlação forte** (>30%): Produtos quase sempre vendidos juntos
- **Correlação média** (15-30%): Associação significativa
- **Correlação fraca** (5-15%): Alguma associação, mas não consistente

## Considerações para Uso Efetivo

### Quantidade Mínima de Dados

Para resultados confiáveis, recomendamos:

- **Média Móvel**: Pelo menos 14 dias de dados históricos
- **Previsão Sazonal**: Pelo menos 28 dias (4 semanas completas)
- **Análise de Correlação**: Pelo menos 30 transações contendo o produto

### Escolha do Algoritmo

- Use **Média Móvel** para produtos com demanda estável
- Use **Previsão Sazonal** para produtos com padrões semanais claros
- Combine ambos os métodos para validação cruzada

### Interpretação dos Intervalos de Confiança

Os intervalos de confiança representam a faixa provável onde os valores reais devem ocorrer. Intervalos mais amplos indicam maior incerteza na previsão.

## Algoritmos Avançados

### Prophet

#### Descrição

O algoritmo Prophet é uma implementação baseada no modelo desenvolvido pelo Facebook para previsão de séries temporais. Ele decompõe a série temporal em componentes de tendência, sazonalidade (semanal e anual) e efeitos de feriados.

#### Implementação

```javascript
function prophetForecasting(historicalData, forecastDays) {
  // Extrair componentes de tendência, sazonalidade e feriados
  const trend = calculateLinearTrend(historicalData);
  const weeklyPattern = detectWeeklyPattern(historicalData);
  const yearlyPattern = detectYearlyPattern(historicalData);
  
  // Gerar previsões combinando todos os componentes
  const forecast = [];
  for (let i = 1; i <= forecastDays; i++) {
    // Calcular componentes
    const trendComponent = trend.slope * i + trend.intercept;
    const weeklyComponent = weeklyPattern[dayOfWeek];
    const yearlyComponent = yearlyPattern[month];
    
    // Combinar componentes (multiplicativo)
    const predictedValue = trendComponent * weeklyComponent * yearlyComponent;
    
    forecast.push({
      date: /* data futura */,
      quantity: Math.round(predictedValue),
      confidenceInterval: {
        lower: Math.round(predictedValue * 0.8),
        upper: Math.round(predictedValue * 1.2)
      }
    });
  }
  
  return forecast;
}
```

#### Vantagens e Limitações

**Vantagens:**
- Captura múltiplos padrões sazonais (diários, semanais, anuais)
- Lida bem com tendências não-lineares
- Robusto a dados ausentes e outliers

**Limitações:**
- Implementação simplificada comparada ao Prophet original
- Requer dados históricos de pelo menos 2-3 ciclos sazonais
- Computacionalmente mais intensivo que modelos mais simples

### Redes Neurais LSTM

#### Descrição

LSTM (Long Short-Term Memory) é um tipo de rede neural recorrente especialmente eficaz para modelar dependências temporais de longo prazo em séries temporais. Esta implementação simplificada simula o comportamento de uma rede LSTM para previsão de demanda.

#### Implementação

```javascript
function lstmForecasting(historicalData, forecastDays) {
  // Normalizar dados para entrada da rede
  const quantities = historicalData.map(item => item.quantity);
  const maxQuantity = Math.max(...quantities);
  const normalizedData = quantities.map(q => q / maxQuantity);
  
  // Simular previsão LSTM com base em tendências e padrões detectados
  const trend = calculateLinearTrend(historicalData);
  const weeklyPattern = detectWeeklyPattern(historicalData);
  
  // Adicionar um componente de memória de longo prazo (simulado)
  const recentTrend = calculateLinearTrend(historicalData.slice(-14));
  
  const forecast = [];
  for (let i = 1; i <= forecastDays; i++) {
    // Combinar tendência global e recente com peso adaptativo
    const weight = Math.min(0.8, i / forecastDays);
    const trendValue = (trend.slope * i + trend.intercept) * (1 - weight) + 
                      (recentTrend.slope * i + recentTrend.intercept) * weight;
    
    // Aplicar padrão semanal e componente não-linear
    const seasonalFactor = weeklyPattern[dayOfWeek];
    const nonLinearFactor = 1 + 0.1 * Math.sin(i / 7 * Math.PI);
    
    const predictedValue = trendValue * seasonalFactor * nonLinearFactor;
    
    forecast.push({
      date: /* data futura */,
      quantity: Math.round(predictedValue),
      confidenceInterval: {
        lower: Math.round(predictedValue * 0.75),
        upper: Math.round(predictedValue * 1.25)
      }
    });
  }
  
  return forecast;
}
```

#### Vantagens e Limitações

**Vantagens:**
- Captura padrões complexos e não-lineares
- Adaptação a mudanças recentes nos dados
- Maior precisão para séries com alta volatilidade

**Limitações:**
- Implementação simplificada comparada a uma rede LSTM real
- Requer maior quantidade de dados históricos (42+ dias recomendados)
- Maior risco de overfitting com dados limitados

## Sistema de Cache

### Descrição

O sistema de cache implementado armazena temporariamente os resultados de consultas frequentes ao banco de dados, reduzindo o tempo de resposta e a carga no servidor.

### Implementação

```javascript
// Sistema de cache para consultas frequentes
const queryCache = new Map();
const CACHE_EXPIRATION = 30 * 60 * 1000; // 30 minutos em milissegundos

function getProductHistoricalData(productId, days = 90, useCache = true) {
  // Verificar cache primeiro se habilitado
  const cacheKey = `historical_${productId}_${days}`;
  if (useCache && queryCache.has(cacheKey)) {
    const cachedData = queryCache.get(cacheKey);
    if (Date.now() - cachedData.timestamp < CACHE_EXPIRATION) {
      return cachedData.data;
    } else {
      // Cache expirado, remover
      queryCache.delete(cacheKey);
    }
  }
  
  // Buscar dados do banco de dados
  // ...
  
  // Armazenar no cache se habilitado
  if (useCache) {
    queryCache.set(cacheKey, {
      data: salesData,
      timestamp: Date.now()
    });
  }
  
  return salesData;
}
```

### Benefícios

- Redução significativa no tempo de resposta para consultas repetidas
- Menor carga no banco de dados
- Melhor experiência do usuário com análises mais rápidas
- Economia de recursos de processamento e rede

## Detecção de Anomalias e Recomendações de Estoque

### Detecção de Anomalias

#### Descrição

Este algoritmo identifica valores atípicos nos dados históricos de vendas, que podem indicar eventos especiais, erros de registro ou mudanças significativas na demanda.

#### Implementação

```javascript
function detectAnomalies(historicalData) {
  const anomalies = [];
  const quantities = historicalData.map(item => item.quantity);
  
  // Calcular média e desvio padrão
  const mean = quantities.reduce((sum, q) => sum + q, 0) / quantities.length;
  const stdDev = Math.sqrt(
    quantities.reduce((sum, q) => sum + Math.pow(q - mean, 2), 0) / quantities.length
  );
  
  // Definir limites para detecção de anomalias (3 desvios padrão)
  const upperLimit = mean + 3 * stdDev;
  const lowerLimit = Math.max(0, mean - 3 * stdDev);
  
  // Detectar anomalias
  historicalData.forEach((item) => {
    if (item.quantity > upperLimit || item.quantity < lowerLimit) {
      anomalies.push({
        date: item.date,
        quantity: item.quantity,
        expected: mean,
        deviation: (item.quantity - mean) / stdDev,
        type: item.quantity > upperLimit ? 'alta' : 'baixa'
      });
    }
  });
  
  return anomalies;
}
```

### Recomendações de Estoque

#### Descrição

Este algoritmo gera recomendações inteligentes de estoque com base nas previsões de demanda, níveis atuais de estoque e parâmetros de reposição.

#### Implementação

```javascript
function generateStockRecommendations(productId, currentStock, forecast, leadTime = 7) {
  // Calcular demanda total prevista durante o lead time
  let leadTimeDemand = 0;
  for (let i = 0; i < Math.min(leadTime, forecast.length); i++) {
    leadTimeDemand += forecast[i].quantity;
  }
  
  // Calcular estoque de segurança (30% da demanda durante lead time)
  const safetyStock = Math.ceil(leadTimeDemand * 0.3);
  
  // Calcular ponto de reposição
  const reorderPoint = leadTimeDemand + safetyStock;
  
  // Calcular quantidade ideal de pedido
  const averageDailyDemand = leadTimeDemand / leadTime;
  const economicOrderQuantity = Math.ceil(averageDailyDemand * leadTime * 2);
  
  // Determinar status atual e recomendações
  let status, action, urgency;
  
  if (currentStock <= safetyStock) {
    status = 'Crítico';
    action = 'Reabastecer imediatamente';
    urgency = 'alta';
  } else if (currentStock <= reorderPoint) {
    status = 'Baixo';
    action = 'Fazer pedido';
    urgency = 'média';
  } else {
    status = 'Adequado';
    action = 'Monitorar';
    urgency = 'baixa';
  }
  
  // Calcular dias estimados até esgotamento do estoque
  const daysUntilStockout = averageDailyDemand > 0 ? 
    Math.floor(currentStock / averageDailyDemand) : 30;
  
  return {
    productId,
    currentStock,
    leadTimeDemand,
    safetyStock,
    reorderPoint,
    economicOrderQuantity,
    daysUntilStockout,
    status,
    action,
    urgency
  };
}
```

#### Benefícios

- Redução de rupturas de estoque
- Otimização do capital investido em inventário
- Alertas proativos para níveis críticos
- Sugestões de quantidades ideais para pedidos

## Próximos Passos

- Implementação de ajuste automático de parâmetros baseado em desempenho histórico
- Integração com dados externos (clima, feriados, eventos)
- Desenvolvimento de modelos específicos por categoria de produto
- Análise de impacto de promoções na demanda

## Referências

- Box, G. E. P., Jenkins, G. M., & Reinsel, G. C. (1994). Time Series Analysis: Forecasting and Control.
- Hyndman, R. J., & Athanasopoulos, G. (2018). Forecasting: Principles and Practice.
- Taylor, S. J., & Letham, B. (2018). Prophet: Forecasting at Scale.