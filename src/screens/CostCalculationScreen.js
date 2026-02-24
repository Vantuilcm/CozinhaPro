import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Card, Title, Paragraph, Button, TextInput, Text, DataTable, FAB, Dialog, Portal, IconButton, Divider, Chip, SegmentedButtons, ActivityIndicator } from 'react-native-paper';
import { LineChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';
import theme from '../theme';

const CostCalculationScreen = () => {
  // State for ingredients
  const [ingredients, setIngredients] = useState([]);
  const [currentIngredient, setCurrentIngredient] = useState({
    name: '',
    quantity: '',
    unit: '',
    price: '',
    packageSize: ''
  });
  
  // State for recipe
  const [recipeName, setRecipeName] = useState('');
  const [recipeYield, setRecipeYield] = useState('');
  const [profitMargin, setProfitMargin] = useState('30');
  
  // State for advanced metrics
  const [showAdvancedMetrics, setShowAdvancedMetrics] = useState(false);
  const [laborCost, setLaborCost] = useState('');
  const [overheadCost, setOverheadCost] = useState('');
  const [competitorPrices, setCompetitorPrices] = useState([]);
  const [currentCompetitor, setCurrentCompetitor] = useState({ name: '', price: '' });
  const [competitorDialogVisible, setCompetitorDialogVisible] = useState(false);
  const [taxRate, setTaxRate] = useState('');
  
  // State for profit margin analysis
  const [marginAnalysis, setMarginAnalysis] = useState('gross');
  const [selectedForecastPeriod, setSelectedForecastPeriod] = useState('month');
  
  // State for forecast
  const [monthlySalesEstimate, setMonthlySalesEstimate] = useState('');
  const [growthRate, setGrowthRate] = useState('');
  const [forecastLoading, setForecastLoading] = useState(false);
  const [forecastData, setForecastData] = useState(null);
  
  // Dialog visibility
  const [dialogVisible, setDialogVisible] = useState(false);
  
  // Generate forecast data based on inputs
  useEffect(() => {
    if (monthlySalesEstimate && growthRate) {
      generateForecast();
    }
  }, [monthlySalesEstimate, growthRate, selectedForecastPeriod]);
  
  const generateForecast = () => {
    setForecastLoading(true);
    
    // Simulate processing delay
    setTimeout(() => {
      const months = selectedForecastPeriod === 'month' ? 6 : 
                    selectedForecastPeriod === 'quarter' ? 12 : 24;
      
      const initialSales = parseFloat(monthlySalesEstimate);
      const growth = parseFloat(growthRate) / 100;
      
      const labels = [];
      const revenue = [];
      const costs = [];
      const profit = [];
      
      const unitCost = calculateCompleteCostPerUnit();
      const sellingPrice = calculateSellingPrice();
      
      for (let i = 0; i < months; i++) {
        if (selectedForecastPeriod === 'month') {
          labels.push(`M${i+1}`);
        } else if (selectedForecastPeriod === 'quarter') {
          if (i % 3 === 0) {
            labels.push(`Q${Math.floor(i/3)+1}`);
          } else {
            labels.push('');
          }
        } else {
          if (i % 6 === 0) {
            labels.push(`Y${Math.floor(i/12)+1}`);
          } else {
            labels.push('');
          }
        }
        
        const salesVolume = initialSales * Math.pow(1 + (growth / (selectedForecastPeriod === 'month' ? 1 : 
                                                       selectedForecastPeriod === 'quarter' ? 3 : 12)), i);
        const monthlyRevenue = salesVolume * sellingPrice;
        const monthlyCost = salesVolume * unitCost;
        const monthlyProfit = monthlyRevenue - monthlyCost;
        
        revenue.push(monthlyRevenue);
        costs.push(monthlyCost);
        profit.push(monthlyProfit);
      }
      
      setForecastData({
        labels,
        revenue,
        costs,
        profit
      });
      
      setForecastLoading(false);
    }, 500);
  };
  
  // Calculate unit price for each ingredient
  const calculateUnitPrice = (ingredient) => {
    if (!ingredient.price || !ingredient.packageSize) return 0;
    return parseFloat(ingredient.price) / parseFloat(ingredient.packageSize);
  };
  
  // Calculate ingredient cost in the recipe
  const calculateIngredientCost = (ingredient) => {
    const unitPrice = calculateUnitPrice(ingredient);
    return unitPrice * parseFloat(ingredient.quantity || 0);
  };
  
  // Calculate total recipe cost
  const calculateTotalCost = () => {
    return ingredients.reduce((total, ingredient) => {
      return total + calculateIngredientCost(ingredient);
    }, 0);
  };
  
  // Calculate cost per unit
  const calculateUnitCost = () => {
    const totalCost = calculateTotalCost();
    const yield_ = parseFloat(recipeYield || 1);
    return totalCost / yield_;
  };
  
  // Calculate complete cost including labor and overhead
  const calculateCompleteCostPerUnit = () => {
    const ingredientCost = calculateUnitCost();
    const labor = parseFloat(laborCost || 0) / parseFloat(recipeYield || 1);
    const overhead = parseFloat(overheadCost || 0) / parseFloat(recipeYield || 1);
    return ingredientCost + labor + overhead;
  };
  
  // Calculate suggested selling price
  const calculateSellingPrice = () => {
    const unitCost = showAdvancedMetrics ? calculateCompleteCostPerUnit() : calculateUnitCost();
    const margin = parseFloat(profitMargin || 0) / 100;
    return unitCost / (1 - margin);
  };
  
  // Calculate net selling price after tax
  const calculateNetPrice = () => {
    const sellingPrice = calculateSellingPrice();
    const tax = parseFloat(taxRate || 0) / 100;
    return sellingPrice * (1 - tax);
  };
  
  // Calculate gross profit
  const calculateGrossProfit = () => {
    const sellingPrice = calculateSellingPrice();
    const unitCost = calculateUnitCost();
    return sellingPrice - unitCost;
  };
  
  // Calculate net profit
  const calculateNetProfit = () => {
    const netPrice = calculateNetPrice();
    const completeCost = calculateCompleteCostPerUnit();
    return netPrice - completeCost;
  };
  
  // Calculate ROI
  const calculateROI = () => {
    const netProfit = calculateNetProfit();
    const completeCost = calculateCompleteCostPerUnit();
    return (netProfit / completeCost) * 100;
  };
  
  // Calculate break-even point
  const calculateBreakEven = () => {
    const overhead = parseFloat(overheadCost || 0);
    const grossProfit = calculateGrossProfit();
    if (grossProfit <= 0) return 0;
    return overhead / grossProfit;
  };
  
  // Add ingredient to the list
  const addIngredient = () => {
    if (currentIngredient.name && currentIngredient.quantity && currentIngredient.unit && 
        currentIngredient.price && currentIngredient.packageSize) {
      setIngredients([...ingredients, { ...currentIngredient, id: Date.now().toString() }]);
      setCurrentIngredient({
        name: '',
        quantity: '',
        unit: '',
        price: '',
        packageSize: ''
      });
      setDialogVisible(false);
    }
  };
  
  // Remove ingredient from the list
  const removeIngredient = (id) => {
    setIngredients(ingredients.filter(ingredient => ingredient.id !== id));
  };
  
  // Add competitor
  const addCompetitor = () => {
    if (currentCompetitor.name && currentCompetitor.price) {
      setCompetitorPrices([...competitorPrices, { ...currentCompetitor, id: Date.now().toString() }]);
      setCurrentCompetitor({ name: '', price: '' });
      setCompetitorDialogVisible(false);
    }
  };
  
  // Remove competitor
  const removeCompetitor = (id) => {
    setCompetitorPrices(competitorPrices.filter(comp => comp.id !== id));
  };
  
  // Format currency
  const formatCurrency = (value) => {
    return `R$ ${value.toFixed(2)}`;
  };
  
  // Format percentage
  const formatPercentage = (value) => {
    return `${value.toFixed(2)}%`;
  };
  
  return (
    <View style={styles.container}>
      <ScrollView>
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.title}>Informações da Receita</Title>
            <TextInput
              label="Nome da Receita"
              value={recipeName}
              onChangeText={setRecipeName}
              style={styles.input}
              mode="outlined"
            />
            <View style={styles.row}>
              <TextInput
                label="Rendimento"
                value={recipeYield}
                onChangeText={setRecipeYield}
                style={[styles.input, styles.halfInput]}
                keyboardType="numeric"
                mode="outlined"
              />
              <TextInput
                label="Margem de Lucro (%)"
                value={profitMargin}
                onChangeText={setProfitMargin}
                style={[styles.input, styles.halfInput]}
                keyboardType="numeric"
                mode="outlined"
              />
            </View>
            
            <View style={styles.advancedToggle}>
              <Button 
                mode={showAdvancedMetrics ? "contained" : "outlined"} 
                onPress={() => setShowAdvancedMetrics(!showAdvancedMetrics)}
                icon={showAdvancedMetrics ? "chevron-up" : "chevron-down"}
              >
                {showAdvancedMetrics ? "Ocultar Métricas Avançadas" : "Mostrar Métricas Avançadas"}
              </Button>
            </View>
            
            {showAdvancedMetrics && (
              <View style={styles.advancedSection}>
                <View style={styles.row}>
                  <TextInput
                    label="Custo de Mão de Obra (R$)"
                    value={laborCost}
                    onChangeText={setLaborCost}
                    style={[styles.input, styles.halfInput]}
                    keyboardType="numeric"
                    mode="outlined"
                  />
                  <TextInput
                    label="Custos Indiretos (R$)"
                    value={overheadCost}
                    onChangeText={setOverheadCost}
                    style={[styles.input, styles.halfInput]}
                    keyboardType="numeric"
                    mode="outlined"
                  />
                </View>
                <TextInput
                  label="Taxa de Impostos (%)"
                  value={taxRate}
                  onChangeText={setTaxRate}
                  style={styles.input}
                  keyboardType="numeric"
                  mode="outlined"
                />
                
                <View style={styles.headerRow}>
                  <Title style={styles.subtitle}>Preços da Concorrência</Title>
                  <Button 
                    mode="contained" 
                    onPress={() => setCompetitorDialogVisible(true)}
                    style={styles.addButton}
                    icon="plus"
                  >
                    Adicionar
                  </Button>
                </View>
                
                {competitorPrices.length === 0 ? (
                  <Paragraph style={styles.emptyText}>Nenhum concorrente adicionado</Paragraph>
                ) : (
                  <DataTable>
                    <DataTable.Header>
                      <DataTable.Title>Nome</DataTable.Title>
                      <DataTable.Title numeric>Preço</DataTable.Title>
                      <DataTable.Title></DataTable.Title>
                    </DataTable.Header>
                    
                    {competitorPrices.map((competitor) => (
                      <DataTable.Row key={competitor.id}>
                        <DataTable.Cell>{competitor.name}</DataTable.Cell>
                        <DataTable.Cell numeric>{formatCurrency(parseFloat(competitor.price))}</DataTable.Cell>
                        <DataTable.Cell>
                          <IconButton
                            icon="delete"
                            size={20}
                            onPress={() => removeCompetitor(competitor.id)}
                          />
                        </DataTable.Cell>
                      </DataTable.Row>
                    ))}
                  </DataTable>
                )}
              </View>
            )}
          </Card.Content>
        </Card>
        
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.headerRow}>
              <Title style={styles.title}>Ingredientes</Title>
              <Button 
                mode="contained" 
                onPress={() => setDialogVisible(true)}
                style={styles.addButton}
                icon="plus"
              >
                Adicionar
              </Button>
            </View>
            
            {ingredients.length === 0 ? (
              <Paragraph style={styles.emptyText}>Nenhum ingrediente adicionado</Paragraph>
            ) : (
              <DataTable>
                <DataTable.Header>
                  <DataTable.Title>Ingrediente</DataTable.Title>
                  <DataTable.Title numeric>Qtd</DataTable.Title>
                  <DataTable.Title numeric>Custo</DataTable.Title>
                  <DataTable.Title></DataTable.Title>
                </DataTable.Header>
                
                {ingredients.map((ingredient) => (
                  <DataTable.Row key={ingredient.id}>
                    <DataTable.Cell>{ingredient.name}</DataTable.Cell>
                    <DataTable.Cell numeric>{`${ingredient.quantity} ${ingredient.unit}`}</DataTable.Cell>
                    <DataTable.Cell numeric>{formatCurrency(calculateIngredientCost(ingredient))}</DataTable.Cell>
                    <DataTable.Cell>
                      <IconButton
                        icon="delete"
                        size={20}
                        onPress={() => removeIngredient(ingredient.id)}
                      />
                    </DataTable.Cell>
                  </DataTable.Row>
                ))}
              </DataTable>
            )}
          </Card.Content>
        </Card>
        
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.title}>Resumo de Custos</Title>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Custo Total dos Ingredientes:</Text>
              <Text style={styles.summaryValue}>{formatCurrency(calculateTotalCost())}</Text>
            </View>
            <Divider style={styles.divider} />
            
            {showAdvancedMetrics && (
              <>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>Custo de Mão de Obra:</Text>
                  <Text style={styles.summaryValue}>{formatCurrency(parseFloat(laborCost || 0))}</Text>
                </View>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>Custos Indiretos:</Text>
                  <Text style={styles.summaryValue}>{formatCurrency(parseFloat(overheadCost || 0))}</Text>
                </View>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>Custo Total:</Text>
                  <Text style={styles.summaryValue}>{formatCurrency(calculateTotalCost() + parseFloat(laborCost || 0) + parseFloat(overheadCost || 0))}</Text>
                </View>
                <Divider style={styles.divider} />
              </>
            )}
            
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Custo por Unidade:</Text>
              <Text style={styles.summaryValue}>
                {formatCurrency(showAdvancedMetrics ? calculateCompleteCostPerUnit() : calculateUnitCost())}
              </Text>
            </View>
            <Divider style={styles.divider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Preço de Venda Sugerido:</Text>
              <Text style={styles.summaryValue}>{formatCurrency(calculateSellingPrice())}</Text>
            </View>
            
            {showAdvancedMetrics && (
              <>
                <Divider style={styles.divider} />
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>Preço Líquido (após impostos):</Text>
                  <Text style={styles.summaryValue}>{formatCurrency(calculateNetPrice())}</Text>
                </View>
              </>
            )}
          </Card.Content>
        </Card>
        
        {showAdvancedMetrics && (
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.title}>Análise de Margem de Lucro</Title>
              
              <SegmentedButtons
                value={marginAnalysis}
                onValueChange={setMarginAnalysis}
                buttons={[
                  { value: 'gross', label: 'Bruto' },
                  { value: 'net', label: 'Líquido' },
                  { value: 'comparison', label: 'Comparativo' }
                ]}
                style={styles.segmentedButtons}
              />
              
              {marginAnalysis === 'gross' && (
                <>
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryLabel}>Lucro Bruto por Unidade:</Text>
                    <Text style={styles.summaryValue}>{formatCurrency(calculateGrossProfit())}</Text>
                  </View>
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryLabel}>Margem de Lucro Bruto:</Text>
                    <Text style={styles.summaryValue}>{formatPercentage(parseFloat(profitMargin))}</Text>
                  </View>
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryLabel}>Ponto de Equilíbrio (unidades):</Text>
                    <Text style={styles.summaryValue}>{Math.ceil(calculateBreakEven())}</Text>
                  </View>
                </>
              )}
              
              {marginAnalysis === 'net' && (
                <>
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryLabel}>Lucro Líquido por Unidade:</Text>
                    <Text style={styles.summaryValue}>{formatCurrency(calculateNetProfit())}</Text>
                  </View>
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryLabel}>Margem de Lucro Líquido:</Text>
                    <Text style={styles.summaryValue}>
                      {formatPercentage((calculateNetProfit() / calculateSellingPrice()) * 100)}
                    </Text>
                  </View>
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryLabel}>Retorno sobre Investimento (ROI):</Text>
                    <Text style={styles.summaryValue}>{formatPercentage(calculateROI())}</Text>
                  </View>
                </>
              )}
              
              {marginAnalysis === 'comparison' && competitorPrices.length > 0 && (
                <>
                  <View style={styles.comparativeTable}>
                    <DataTable>
                      <DataTable.Header>
                        <DataTable.Title>Nome</DataTable.Title>
                        <DataTable.Title numeric>Preço</DataTable.Title>
                        <DataTable.Title numeric>Diferença</DataTable.Title>
                      </DataTable.Header>
                      
                      <DataTable.Row>
                        <DataTable.Cell>Seu Produto</DataTable.Cell>
                        <DataTable.Cell numeric>{formatCurrency(calculateSellingPrice())}</DataTable.Cell>
                        <DataTable.Cell numeric>-</DataTable.Cell>
                      </DataTable.Row>
                      
                      {competitorPrices.map((competitor) => {
                        const diff = parseFloat(competitor.price) - calculateSellingPrice();
                        const diffPercentage = (diff / calculateSellingPrice()) * 100;
                        
                        return (
                          <DataTable.Row key={competitor.id}>
                            <DataTable.Cell>{competitor.name}</DataTable.Cell>
                            <DataTable.Cell numeric>{formatCurrency(parseFloat(competitor.price))}</DataTable.Cell>
                            <DataTable.Cell numeric style={diff < 0 ? styles.negativeValue : diff > 0 ? styles.positiveValue : {}}>
                              {diff > 0 ? `+${formatCurrency(diff)}` : formatCurrency(diff)}
                              {` (${diffPercentage > 0 ? '+' : ''}${diffPercentage.toFixed(1)}%)`}
                            </DataTable.Cell>
                          </DataTable.Row>
                        );
                      })}
                    </DataTable>
                  </View>
                </>
              )}
              
              {marginAnalysis === 'comparison' && competitorPrices.length === 0 && (
                <Paragraph style={styles.emptyText}>
                  Adicione concorrentes para visualizar a análise comparativa
                </Paragraph>
              )}
            </Card.Content>
          </Card>
        )}
        
        {showAdvancedMetrics && (
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.title}>Previsão Financeira</Title>
              
              <View style={styles.row}>
                <TextInput
                  label="Vendas Mensais Estimadas (unid.)"
                  value={monthlySalesEstimate}
                  onChangeText={setMonthlySalesEstimate}
                  style={[styles.input, styles.halfInput]}
                  keyboardType="numeric"
                  mode="outlined"
                />
                <TextInput
                  label="Taxa de Crescimento (%)"
                  value={growthRate}
                  onChangeText={setGrowthRate}
                  style={[styles.input, styles.halfInput]}
                  keyboardType="numeric"
                  mode="outlined"
                />
              </View>
              
              <View style={styles.periodSelector}>
                <Text style={styles.periodLabel}>Período:</Text>
                <SegmentedButtons
                  value={selectedForecastPeriod}
                  onValueChange={setSelectedForecastPeriod}
                  buttons={[
                    { value: 'month', label: '6 Meses' },
                    { value: 'quarter', label: '1 Ano' },
                    { value: 'year', label: '2 Anos' }
                  ]}
                />
              </View>
              
              {forecastLoading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color={theme.colors.primary} />
                  <Text style={styles.loadingText}>Gerando previsão...</Text>
                </View>
              ) : forecastData ? (
                <View style={styles.chartContainer}>
                  <Text style={styles.chartTitle}>Previsão de Receita e Lucro</Text>
                  <LineChart
                    data={{
                      labels: forecastData.labels,
                      datasets: [
                        {
                          data: forecastData.revenue,
                          color: () => 'rgba(0, 100, 200, 0.7)',
                          strokeWidth: 2
                        },
                        {
                          data: forecastData.costs,
                          color: () => 'rgba(200, 0, 0, 0.5)',
                          strokeWidth: 2
                        },
                        {
                          data: forecastData.profit,
                          color: () => 'rgba(0, 200, 0, 0.7)',
                          strokeWidth: 3
                        }
                      ],
                      legend: ['Receita', 'Custos', 'Lucro']
                    }}
                    width={Dimensions.get('window').width - 64}
                    height={220}
                    chartConfig={{
                      backgroundColor: '#f5f5f5',
                      backgroundGradientFrom: '#f5f5f5',
                      backgroundGradientTo: '#f5f5f5',
                      decimalPlaces: 0,
                      color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                      labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                      style: {
                        borderRadius: 16
                      },
                      propsForDots: {
                        r: '4',
                        strokeWidth: '1',
                        stroke: '#fff'
                      }
                    }}
                    bezier
                    style={{
                      marginVertical: 8,
                      borderRadius: 16
                    }}
                  />
                  
                  <View style={styles.forecastSummary}>
                    <View style={styles.summaryItem}>
                      <Text style={styles.summaryLabel}>Receita Total Prevista:</Text>
                      <Text style={styles.summaryValue}>
                        {formatCurrency(forecastData.revenue.reduce((sum, val) => sum + val, 0))}
                      </Text>
                    </View>
                    <View style={styles.summaryItem}>
                      <Text style={styles.summaryLabel}>Lucro Total Previsto:</Text>
                      <Text style={styles.summaryValue}>
                        {formatCurrency(forecastData.profit.reduce((sum, val) => sum + val, 0))}
                      </Text>
                    </View>
                    <View style={styles.summaryItem}>
                      <Text style={styles.summaryLabel}>Margem de Lucro Média:</Text>
                      <Text style={styles.summaryValue}>
                        {formatPercentage((forecastData.profit.reduce((sum, val) => sum + val, 0) / 
                          forecastData.revenue.reduce((sum, val) => sum + val, 0)) * 100)}
                      </Text>
                    </View>
                  </View>
                </View>
              ) : (
                <Paragraph style={styles.emptyText}>
                  Preencha os campos acima para gerar a previsão financeira
                </Paragraph>
              )}
            </Card.Content>
          </Card>
        )}
      </ScrollView>
      
      <Portal>
        <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)}>
          <Dialog.Title>Adicionar Ingrediente</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Nome do Ingrediente"
              value={currentIngredient.name}
              onChangeText={(text) => setCurrentIngredient({...currentIngredient, name: text})}
              style={styles.dialogInput}
              mode="outlined"
            />
            <View style={styles.row}>
              <TextInput
                label="Quantidade"
                value={currentIngredient.quantity}
                onChangeText={(text) => setCurrentIngredient({...currentIngredient, quantity: text})}
                style={[styles.dialogInput, styles.halfInput]}
                keyboardType="numeric"
                mode="outlined"
              />
              <TextInput
                label="Unidade"
                value={currentIngredient.unit}
                onChangeText={(text) => setCurrentIngredient({...currentIngredient, unit: text})}
                style={[styles.dialogInput, styles.halfInput]}
                mode="outlined"
              />
            </View>
            <View style={styles.row}>
              <TextInput
                label="Preço do Pacote (R$)"
                value={currentIngredient.price}
                onChangeText={(text) => setCurrentIngredient({...currentIngredient, price: text})}
                style={[styles.dialogInput, styles.halfInput]}
                keyboardType="numeric"
                mode="outlined"
              />
              <TextInput
                label="Tamanho do Pacote"
                value={currentIngredient.packageSize}
                onChangeText={(text) => setCurrentIngredient({...currentIngredient, packageSize: text})}
                style={[styles.dialogInput, styles.halfInput]}
                keyboardType="numeric"
                mode="outlined"
              />
            </View>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)}>Cancelar</Button>
            <Button onPress={addIngredient}>Adicionar</Button>
          </Dialog.Actions>
        </Dialog>
        
        <Dialog visible={competitorDialogVisible} onDismiss={() => setCompetitorDialogVisible(false)}>
          <Dialog.Title>Adicionar Concorrente</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Nome do Concorrente"
              value={currentCompetitor.name}
              onChangeText={(text) => setCurrentCompetitor({...currentCompetitor, name: text})}
              style={styles.dialogInput}
              mode="outlined"
            />
            <TextInput
              label="Preço (R$)"
              value={currentCompetitor.price}
              onChangeText={(text) => setCurrentCompetitor({...currentCompetitor, price: text})}
              style={styles.dialogInput}
              keyboardType="numeric"
              mode="outlined"
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setCompetitorDialogVisible(false)}>Cancelar</Button>
            <Button onPress={addCompetitor}>Adicionar</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    padding: 16,
  },
  card: {
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 8,
  },
  input: {
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfInput: {
    width: '48%',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  addButton: {
    backgroundColor: theme.colors.primary,
  },
  emptyText: {
    textAlign: 'center',
    marginVertical: 20,
    opacity: 0.6,
  },
  summaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  summaryLabel: {
    fontSize: 16,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  divider: {
    height: 1,
    backgroundColor: '#e0e0e0',
  },
  dialogInput: {
    marginBottom: 12,
  },
  advancedToggle: {
    alignItems: 'center',
    marginVertical: 12,
  },
  advancedSection: {
    marginTop: 12,
  },
  segmentedButtons: {
    marginVertical: 16,
  },
  comparativeTable: {
    marginTop: 12,
  },
  positiveValue: {
    color: 'green',
  },
  negativeValue: {
    color: 'red',
  },
  chartContainer: {
    marginTop: 16,
    alignItems: 'center',
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  periodSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
  },
  periodLabel: {
    marginRight: 12,
    fontSize: 16,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
  },
  forecastSummary: {
    marginTop: 16,
    width: '100%',
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 12,
  },
});

export default CostCalculationScreen;