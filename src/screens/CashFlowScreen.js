import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useCashFlow } from '../hooks/useCashFlow';
import { useFeedback } from '../hooks/useFeedback';
import FinancialReportView from '../components/CashFlow/FinancialReportView';
import TransactionsListView from '../components/CashFlow/TransactionsListView';
import CashFlowForecastView from '../components/CashFlow/CashFlowForecastView';
import ExpenseCategoryManager from '../components/CashFlow/ExpenseCategoryManager';
import AlertsManagerView from '../components/CashFlow/AlertsManagerView';
import { useTheme } from '../contexts/ThemeContext';

const CashFlowScreen = () => {
  const [activeTab, setActiveTab] = useState('transactions');
  const { theme } = useTheme();
  const { 
    transactions, 
    loading, 
    addTransaction, 
    updateTransaction, 
    deleteTransaction,
    expenseCategories,
    incomeCategories,
    calculateBalance,
    calculateCategorySummary,
    generateCashFlowForecast,
    generateDetailedReport,
    alerts
  } = useCashFlow();
  const { showSuccess, showError } = useFeedback();

  const tabs = [
    { id: 'transactions', label: 'Transações' },
    { id: 'reports', label: 'Relatórios' },
    { id: 'forecast', label: 'Previsões' },
    { id: 'categories', label: 'Categorias' },
    { id: 'alerts', label: 'Alertas' }
  ];

  // Calcular resumos financeiros
  const [financialSummary, setFinancialSummary] = useState({
    balance: 0,
    income: 0,
    expense: 0
  });

  // Atualizar resumos financeiros quando as transações mudarem
  useEffect(() => {
    if (!loading) {
      updateFinancialSummary();
    }
  }, [transactions, loading]);

  const updateFinancialSummary = () => {
    const balance = calculateBalance('month');
    const categorySummary = calculateCategorySummary('month', 'expense');
    const incomeSummary = calculateCategorySummary('month', 'income');
    
    setFinancialSummary({
      balance: balance.balance,
      income: balance.income,
      expense: balance.expense
    });
  };

  const renderActiveTabContent = () => {
    if (loading) {
      return (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loaderText, { color: theme.colors.text }]}>Carregando dados financeiros...</Text>
        </View>
      );
    }

    switch (activeTab) {
      case 'transactions':
        return (
          <TransactionsListView 
            transactions={transactions} 
            onAdd={addTransaction}
            onUpdate={updateTransaction}
            onDelete={deleteTransaction}
            expenseCategories={expenseCategories}
            incomeCategories={incomeCategories}
          />
        );
      case 'reports':
        return (
          <FinancialReportView 
            generateReport={generateDetailedReport}
            categorySummary={calculateCategorySummary}
            transactions={transactions}
          />
        );
      case 'forecast':
        return (
          <CashFlowForecastView 
            forecast={generateCashFlowForecast(6)}
            transactions={transactions}
          />
        );
      case 'categories':
        return (
          <ExpenseCategoryManager />
        );
      case 'alerts':
        return (
          <AlertsManagerView 
            alerts={alerts}
          />
        );
      default:
        return null;
    }
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
    },
    header: {
      padding: 16,
    },
    headerTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      marginBottom: 8,
    },
    summaryContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    summaryItem: {
      alignItems: 'center',
    },
    summaryLabel: {
      fontSize: 12,
      marginBottom: 4,
    },
    summaryValue: {
      fontSize: 16,
      fontWeight: 'bold',
    },
    positiveValue: {
      color: '#4CAF50',
    },
    negativeValue: {
      color: '#F44336',
    },
    tabsContainer: {
      flexDirection: 'row',
      borderBottomWidth: 1,
    },
    tabItem: {
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderBottomWidth: 2,
      borderBottomColor: 'transparent',
    },
    activeTab: {
      borderBottomColor: '#2196F3',
    },
    tabText: {
      fontSize: 14,
    },
    activeTabText: {
      fontWeight: 'bold',
    },
    contentContainer: {
      flex: 1,
      padding: 16,
    },
    loaderContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    loaderText: {
      marginTop: 12,
      fontSize: 16,
    }
  });

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { backgroundColor: theme.colors.primary }]}>
        <Text style={[styles.headerTitle, { color: '#fff' }]}>Fluxo de Caixa</Text>
      </View>
      
      <View style={[styles.summaryContainer, { backgroundColor: theme.colors.card }]}>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryLabel, { color: theme.colors.text }]}>Entradas</Text>
          <Text style={[styles.summaryValue, styles.positiveValue]}>
            R$ {financialSummary.income.toFixed(2)}
          </Text>
        </View>
        
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryLabel, { color: theme.colors.text }]}>Saídas</Text>
          <Text style={[styles.summaryValue, styles.negativeValue]}>
            R$ {financialSummary.expense.toFixed(2)}
          </Text>
        </View>
        
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryLabel, { color: theme.colors.text }]}>Saldo</Text>
          <Text style={[
            styles.summaryValue, 
            financialSummary.balance >= 0 ? styles.positiveValue : styles.negativeValue
          ]}>
            R$ {financialSummary.balance.toFixed(2)}
          </Text>
        </View>
      </View>
      
      <ScrollView horizontal showsHorizontalScrollIndicator={false} 
        style={[styles.tabsContainer, { backgroundColor: theme.colors.card, borderBottomColor: theme.colors.border }]}>
        {tabs.map(tab => (
          <TouchableOpacity
            key={tab.id}
            style={[
              styles.tabItem,
              activeTab === tab.id && [styles.activeTab, { borderBottomColor: theme.colors.primary }]
            ]}
            onPress={() => setActiveTab(tab.id)}
          >
            <Text style={[
              styles.tabText, 
              { color: theme.colors.text },
              activeTab === tab.id && [styles.activeTabText, { color: theme.colors.primary }]
            ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      
      <View style={styles.contentContainer}>
        {renderActiveTabContent()}
      </View>
    </View>
  );
};

export default CashFlowScreen;