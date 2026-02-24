# Sistema de Análise de Dados e Previsão de Demanda

## Visão Geral

Este módulo implementa funcionalidades avançadas de análise de dados e previsão de demanda para o sistema Cozinha Pro: Controle Inteligente. Utilizando algoritmos estatísticos e técnicas de machine learning simplificadas, o sistema é capaz de:

- Prever demanda futura de produtos com base em dados históricos
- Identificar tendências de vendas ao longo do tempo
- Analisar correlações entre produtos vendidos juntos
- Detectar padrões sazonais nas vendas

## Arquitetura

O sistema foi implementado seguindo uma arquitetura modular:

1. **Serviços de Análise** (`analyticsService.js`)
   - Implementação dos algoritmos de previsão e análise
   - Integração com o Firebase para obtenção de dados históricos
   - Processamento e transformação de dados

2. **Componentes de Interface** (diretório `components/Analytics`)
   - `AdvancedAnalyticsView.js`: Componente principal que integra todas as visualizações
   - `DemandForecastChart.js`: Visualização de previsões de demanda
   - `SalesTrendAnalysis.js`: Análise de tendências de vendas
   - `ProductCorrelationView.js`: Visualização de correlações entre produtos

3. **Testes Unitários** (diretório `__tests__`)
   - Validação dos algoritmos de previsão
   - Testes de integração com o Firebase

## Algoritmos Implementados

### 1. Previsão por Média Móvel

Algoritmo simples que utiliza a média das últimas N observações para prever valores futuros. Ideal para séries temporais com pouca variação.

```javascript
movingAverageForecasting(historicalData, windowSize = 7, forecastDays = 30)
```

### 2. Previsão Sazonal (baseada em ARIMA)

Implementação simplificada que combina análise de tendência linear com detecção de padrões sazonais (variações por dia da semana). Mais adequado para séries com padrões repetitivos.

```javascript
seasonalForecastingARIMA(historicalData, forecastDays = 30)
```

### 3. Análise de Correlações

Identifica produtos frequentemente vendidos juntos, calculando a frequência de co-ocorrência em transações.

```javascript
analyzeProductCorrelations(productId, days = 90)
```

### 4. Análise de Tendências

Agrega dados de vendas por intervalos (dia, semana, mês) e calcula taxas de crescimento para identificar tendências.

```javascript
analyzeSalesTrends(productId = null, days = 180, interval = 'week')
```

## Integração com o Firebase

O sistema utiliza o Firestore para armazenar e recuperar dados históricos de vendas. As principais coleções utilizadas são:

- `sales`: Registros de vendas com produtos, quantidades e valores
- `products`: Catálogo de produtos disponíveis

## Como Executar os Testes

Para validar a implementação, execute os testes unitários:

```bash
npm test src/services/analytics
```

Os testes verificam:
- Precisão dos algoritmos de previsão
- Tratamento correto de dados insuficientes
- Integração adequada com o Firebase
- Cálculos estatísticos corretos

## Próximos Passos

1. **Refinamento dos Algoritmos**
   - Implementar modelos mais avançados (Prophet, LSTM)
   - Melhorar a detecção de sazonalidade

2. **Otimização de Performance**
   - Implementar cache para consultas frequentes
   - Otimizar processamento de grandes volumes de dados

3. **Expansão de Funcionalidades**
   - Previsão de múltiplos produtos simultaneamente
   - Detecção automática de anomalias
   - Recomendações de estoque baseadas em previsões

## Documentação Adicional

Para mais detalhes sobre a implementação técnica e uso dos componentes, consulte o Manual do Usuário na seção "Documentação Adicional".