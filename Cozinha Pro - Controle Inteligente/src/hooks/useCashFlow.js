import { useState, useEffect, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { firebase } from '../services/firebaseConfig';
import useFeedback from './useFeedback';
import useOfflineSync from './useOfflineSync';

const STORAGE_KEY = 'cash_flow_data';
const CATEGORIES_KEY = 'expense_categories';

// Categorias padrão de despesas
const DEFAULT_EXPENSE_CATEGORIES = [
  { id: 'cat_1', name: 'Ingredientes', color: '#FF5252', budget: 0 },
  { id: 'cat_2', name: 'Embalagens', color: '#448AFF', budget: 0 },
  { id: 'cat_3', name: 'Equipamentos', color: '#66BB6A', budget: 0 },
  { id: 'cat_4', name: 'Funcionários', color: '#FFC107', budget: 0 },
  { id: 'cat_5', name: 'Aluguel', color: '#9C27B0', budget: 0 },
  { id: 'cat_6', name: 'Energia', color: '#FF9800', budget: 0 },
  { id: 'cat_7', name: 'Água', color: '#03A9F4', budget: 0 },
  { id: 'cat_8', name: 'Marketing', color: '#E91E63', budget: 0 },
  { id: 'cat_9', name: 'Transporte', color: '#795548', budget: 0 },
  { id: 'cat_10', name: 'Outros', color: '#607D8B', budget: 0 },
];

// Categorias padrão de receitas
const DEFAULT_INCOME_CATEGORIES = [
  { id: 'inc_1', name: 'Vendas Diretas', color: '#4CAF50' },
  { id: 'inc_2', name: 'Delivery', color: '#2196F3' },
  { id: 'inc_3', name: 'Eventos', color: '#9C27B0' },
  { id: 'inc_4', name: 'Encomendas', color: '#FF9800' },
  { id: 'inc_5', name: 'Outros', color: '#607D8B' },
];

export const useCashFlow = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expenseCategories, setExpenseCategories] = useState(DEFAULT_EXPENSE_CATEGORIES);
  const [incomeCategories, setIncomeCategories] = useState(DEFAULT_INCOME_CATEGORIES);
  const [alerts, setAlerts] = useState([]);
  const { showSuccess, showError } = useFeedback();
  const { isOnline, addPendingOperation } = useOfflineSync();

  // Carregar transações ao inicializar
  useEffect(() => {
    loadTransactions();
    loadCategories();
  }, []);

  // Carregar transações do Firebase ou AsyncStorage
  const loadTransactions = async () => {
    setLoading(true);
    try {
      if (isOnline) {
        // Buscar do Firestore
        const transactionsRef = firebase.firestore().collection('cashFlow');
        const snapshot = await transactionsRef.get();
        
        const transactionsList = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        
        setTransactions(transactionsList);
        
        // Salvar no AsyncStorage para acesso offline
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(transactionsList));
      } else {
        // Buscar do AsyncStorage (modo offline)
        const storedTransactions = await AsyncStorage.getItem(STORAGE_KEY);
        if (storedTransactions) {
          setTransactions(JSON.parse(storedTransactions));
        }
      }
    } catch (error) {
      console.error('Erro ao carregar transações:', error);
      showError('Não foi possível carregar as transações');
      
      // Tentar carregar do AsyncStorage em caso de erro
      try {
        const storedTransactions = await AsyncStorage.getItem(STORAGE_KEY);
        if (storedTransactions) {
          setTransactions(JSON.parse(storedTransactions));
        }
      } catch (storageError) {
        console.error('Erro ao carregar transações do armazenamento local:', storageError);
      }
    } finally {
      setLoading(false);
    }
  };

  // Carregar categorias do AsyncStorage
  const loadCategories = async () => {
    try {
      const storedCategories = await AsyncStorage.getItem(CATEGORIES_KEY);
      if (storedCategories) {
        const { expense, income } = JSON.parse(storedCategories);
        
        if (expense && expense.length) {
          setExpenseCategories(expense);
        }
        
        if (income && income.length) {
          setIncomeCategories(income);
        }
      }
    } catch (error) {
      console.error('Erro ao carregar categorias:', error);
    }
  };

  // Salvar categorias no AsyncStorage
  const saveCategories = async () => {
    try {
      await AsyncStorage.setItem(CATEGORIES_KEY, JSON.stringify({
        expense: expenseCategories,
        income: incomeCategories
      }));
    } catch (error) {
      console.error('Erro ao salvar categorias:', error);
    }
  };

  // Adicionar transação
  const addTransaction = async (transaction) => {
    try {
      const newTransaction = {
        ...transaction,
        date: transaction.date || new Date().toISOString().split('T')[0],
        timestamp: new Date().toISOString(),
        createdAt: new Date().toISOString()
      };
      
      if (isOnline) {
        // Adicionar ao Firestore
        const docRef = await firebase.firestore().collection('cashFlow').add(newTransaction);
        newTransaction.id = docRef.id;
        
        setTransactions(prev => [...prev, newTransaction]);
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([...transactions, newTransaction]));
        showSuccess('Transação adicionada com sucesso');
      } else {
        // Em modo offline, gera um ID temporário e adiciona à lista pendente
        newTransaction.id = `temp_${Date.now()}`;
        newTransaction.pendingSync = true;
        
        setTransactions(prev => [...prev, newTransaction]);
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([...transactions, newTransaction]));
        
        // Adicionar à lista de operações pendentes
        addPendingOperation({
          type: 'add',
          collection: 'cashFlow',
          data: newTransaction
        });
        
        showSuccess('Transação adicionada localmente (será sincronizada quando online)');
      }
      
      // Verificar alertas financeiros após adicionar transação
      checkFinancialAlerts();
      
      return newTransaction;
    } catch (error) {
      console.error('Erro ao adicionar transação:', error);
      showError('Não foi possível adicionar a transação');
      return null;
    }
  };

  // Atualizar transação
  const updateTransaction = async (id, updatedData) => {
    try {
      const updatedTransaction = {
        ...updatedData,
        updatedAt: new Date().toISOString()
      };
      
      if (isOnline) {
        // Atualizar no Firestore
        await firebase.firestore().collection('cashFlow').doc(id).update(updatedTransaction);
        
        setTransactions(prev => 
          prev.map(transaction => transaction.id === id ? { ...transaction, ...updatedTransaction } : transaction)
        );
        
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(
          transactions.map(transaction => transaction.id === id ? { ...transaction, ...updatedTransaction } : transaction)
        ));
        
        showSuccess('Transação atualizada com sucesso');
      } else {
        // Em modo offline, marca como pendente de sincronização
        updatedTransaction.pendingSync = true;
        
        setTransactions(prev => 
          prev.map(transaction => transaction.id === id ? { ...transaction, ...updatedTransaction } : transaction)
        );
        
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(
          transactions.map(transaction => transaction.id === id ? { ...transaction, ...updatedTransaction } : transaction)
        ));
        
        // Adicionar à lista de operações pendentes
        addPendingOperation({
          type: 'update',
          collection: 'cashFlow',
          docId: id,
          data: updatedTransaction
        });
        
        showSuccess('Transação atualizada localmente (será sincronizada quando online)');
      }
      
      // Verificar alertas financeiros após atualizar transação
      checkFinancialAlerts();
      
      return true;
    } catch (error) {
      console.error('Erro ao atualizar transação:', error);
      showError('Não foi possível atualizar a transação');
      return false;
    }
  };

  // Excluir transação
  const deleteTransaction = async (id) => {
    try {
      if (isOnline) {
        // Excluir do Firestore
        await firebase.firestore().collection('cashFlow').doc(id).delete();
        
        setTransactions(prev => prev.filter(transaction => transaction.id !== id));
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(
          transactions.filter(transaction => transaction.id !== id)
        ));
        
        showSuccess('Transação excluída com sucesso');
      } else {
        // Em modo offline, marca para exclusão na sincronização
        setTransactions(prev => prev.filter(transaction => transaction.id !== id));
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(
          transactions.filter(transaction => transaction.id !== id)
        ));
        
        // Adicionar à lista de operações pendentes
        addPendingOperation({
          type: 'delete',
          collection: 'cashFlow',
          docId: id
        });
        
        showSuccess('Transação excluída localmente (será sincronizada quando online)');
      }
      
      // Verificar alertas financeiros após excluir transação
      checkFinancialAlerts();
      
      return true;
    } catch (error) {
      console.error('Erro ao excluir transação:', error);
      showError('Não foi possível excluir a transação');
      return false;
    }
  };

  // Adicionar categoria de despesa
  const addExpenseCategory = (category) => {
    const newCategory = {
      id: `cat_${Date.now()}`,
      ...category
    };
    
    setExpenseCategories(prev => [...prev, newCategory]);
    saveCategories();
    
    return newCategory;
  };

  // Atualizar categoria de despesa
  const updateExpenseCategory = (id, updatedData) => {
    setExpenseCategories(prev => 
      prev.map(category => category.id === id ? { ...category, ...updatedData } : category)
    );
    saveCategories();
  };

  // Excluir categoria de despesa
  const deleteExpenseCategory = (id) => {
    setExpenseCategories(prev => prev.filter(category => category.id !== id));
    saveCategories();
  };

  // Adicionar categoria de receita
  const addIncomeCategory = (category) => {
    const newCategory = {
      id: `inc_${Date.now()}`,
      ...category
    };
    
    setIncomeCategories(prev => [...prev, newCategory]);
    saveCategories();
    
    return newCategory;
  };

  // Atualizar categoria de receita
  const updateIncomeCategory = (id, updatedData) => {
    setIncomeCategories(prev => 
      prev.map(category => category.id === id ? { ...category, ...updatedData } : category)
    );
    saveCategories();
  };

  // Excluir categoria de receita
  const deleteIncomeCategory = (id) => {
    setIncomeCategories(prev => prev.filter(category => category.id !== id));
    saveCategories();
  };

  // Calcular balanço atual
  const calculateBalance = (period = 'all') => {
    const filteredTransactions = filterByPeriod(transactions, period);
    
    const income = filteredTransactions
      .filter(transaction => transaction.type === 'income')
      .reduce((sum, transaction) => sum + (parseFloat(transaction.amount) || 0), 0);
    
    const expense = filteredTransactions
      .filter(transaction => transaction.type === 'expense')
      .reduce((sum, transaction) => sum + (parseFloat(transaction.amount) || 0), 0);
    
    return {
      income,
      expense,
      balance: income - expense
    };
  };

  // Filtrar transações por período
  const filterByPeriod = (transactions, period) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    switch (period) {
      case 'day':
        return transactions.filter(transaction => {
          const transactionDate = new Date(transaction.date);
          return transactionDate.toDateString() === today.toDateString();
        });
      
      case 'week':
        const weekStart = new Date(today);
        weekStart.setDate(today.getDate() - today.getDay());
        
        return transactions.filter(transaction => {
          const transactionDate = new Date(transaction.date);
          return transactionDate >= weekStart && transactionDate <= today;
        });
      
      case 'month':
        const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
        
        return transactions.filter(transaction => {
          const transactionDate = new Date(transaction.date);
          return transactionDate >= monthStart && transactionDate <= today;
        });
      
      case 'year':
        const yearStart = new Date(today.getFullYear(), 0, 1);
        
        return transactions.filter(transaction => {
          const transactionDate = new Date(transaction.date);
          return transactionDate >= yearStart && transactionDate <= today;
        });
      
      default:
        return transactions;
    }
  };

  // Calcular resumo por categoria
  const calculateCategorySummary = (period = 'all', type = 'expense') => {
    const filteredTransactions = filterByPeriod(transactions, period)
      .filter(transaction => transaction.type === type);
    
    const summary = {};
    
    filteredTransactions.forEach(transaction => {
      const categoryId = transaction.categoryId;
      if (!categoryId) return;
      
      if (!summary[categoryId]) {
        summary[categoryId] = {
          amount: 0,
          count: 0
        };
      }
      
      summary[categoryId].amount += parseFloat(transaction.amount) || 0;
      summary[categoryId].count += 1;
    });
    
    return summary;
  };

  // Gerar previsão de fluxo de caixa para os próximos meses
  const generateCashFlowForecast = (months = 3) => {
    // Calcular a média de receitas e despesas dos últimos 3 meses
    const now = new Date();
    const forecasts = [];
    
    // Para cada mês, calcular a previsão
    for (let i = 1; i <= months; i++) {
      const forecastMonth = new Date(now.getFullYear(), now.getMonth() + i, 1);
      const forecastMonthName = forecastMonth.toLocaleString('pt-BR', { month: 'long' });
      
      // Média dos últimos 3 meses para este mês
      let averageIncome = 0;
      let averageExpense = 0;
      
      for (let j = 1; j <= 3; j++) {
        const monthToCheck = new Date(now.getFullYear(), now.getMonth() - j + 1, 1);
        const monthStart = new Date(monthToCheck.getFullYear(), monthToCheck.getMonth(), 1);
        const monthEnd = new Date(monthToCheck.getFullYear(), monthToCheck.getMonth() + 1, 0);
        
        const monthTransactions = transactions.filter(transaction => {
          const transactionDate = new Date(transaction.date);
          return transactionDate >= monthStart && transactionDate <= monthEnd;
        });
        
        const monthIncome = monthTransactions
          .filter(transaction => transaction.type === 'income')
          .reduce((sum, transaction) => sum + (parseFloat(transaction.amount) || 0), 0);
        
        const monthExpense = monthTransactions
          .filter(transaction => transaction.type === 'expense')
          .reduce((sum, transaction) => sum + (parseFloat(transaction.amount) || 0), 0);
        
        averageIncome += monthIncome;
        averageExpense += monthExpense;
      }
      
      averageIncome /= 3;
      averageExpense /= 3;
      
      // Adicionar transações recorrentes programadas para este mês
      const recurringTransactions = transactions.filter(transaction => 
        transaction.recurring && 
        transaction.recurringFrequency === 'monthly' && 
        new Date(transaction.date) <= forecastMonth
      );
      
      let recurringIncome = 0;
      let recurringExpense = 0;
      
      recurringTransactions.forEach(transaction => {
        if (transaction.type === 'income') {
          recurringIncome += parseFloat(transaction.amount) || 0;
        } else {
          recurringExpense += parseFloat(transaction.amount) || 0;
        }
      });
      
      // Criar a previsão para este mês
      forecasts.push({
        month: forecastMonthName,
        year: forecastMonth.getFullYear(),
        income: averageIncome + recurringIncome,
        expense: averageExpense + recurringExpense,
        balance: (averageIncome + recurringIncome) - (averageExpense + recurringExpense)
      });
    }
    
    return forecasts;
  };

  // Verificar alertas financeiros
  const checkFinancialAlerts = () => {
    const newAlerts = [];
    
    // 1. Alerta de saldo negativo
    const currentBalance = calculateBalance('month');
    if (currentBalance.balance < 0) {
      newAlerts.push({
        id: `alert_balance_${Date.now()}`,
        type: 'warning',
        title: 'Saldo Negativo',
        description: `Seu saldo do mês está negativo em ${formatCurrency(currentBalance.balance)}`,
        created: new Date().toISOString()
      });
    }
    
    // 2. Alerta de orçamento excedido por categoria
    const expenseSummary = calculateCategorySummary('month', 'expense');
    expenseCategories.forEach(category => {
      if (category.budget && category.budget > 0) {
        const currentExpense = expenseSummary[category.id]?.amount || 0;
        
        if (currentExpense > category.budget) {
          newAlerts.push({
            id: `alert_budget_${category.id}_${Date.now()}`,
            type: 'danger',
            title: 'Orçamento Excedido',
            description: `A categoria ${category.name} excedeu o orçamento em ${formatCurrency(currentExpense - category.budget)}`,
            created: new Date().toISOString()
          });
        } else if (currentExpense > category.budget * 0.8) {
          newAlerts.push({
            id: `alert_budget_${category.id}_${Date.now()}`,
            type: 'info',
            title: 'Orçamento Quase Atingido',
            description: `A categoria ${category.name} está a ${formatCurrency(category.budget - currentExpense)} do limite`,
            created: new Date().toISOString()
          });
        }
      }
    });
    
    // 3. Alerta de redução significativa de receita
    const lastMonthBalance = calculateBalanceForMonth(1);
    const twoMonthsAgoBalance = calculateBalanceForMonth(2);
    
    if (lastMonthBalance.income < twoMonthsAgoBalance.income * 0.8) {
      newAlerts.push({
        id: `alert_income_${Date.now()}`,
        type: 'warning',
        title: 'Redução de Receita',
        description: 'A receita do último mês foi 20% menor que o mês anterior',
        created: new Date().toISOString()
      });
    }
    
    // 4. Alerta de aumento significativo de despesas
    if (lastMonthBalance.expense > twoMonthsAgoBalance.expense * 1.2) {
      newAlerts.push({
        id: `alert_expense_${Date.now()}`,
        type: 'warning',
        title: 'Aumento de Despesas',
        description: 'As despesas do último mês foram 20% maiores que o mês anterior',
        created: new Date().toISOString()
      });
    }
    
    // Atualizar alertas
    setAlerts(newAlerts);
    
    return newAlerts;
  };

  // Calcular balanço para um mês específico (1 = mês passado, 2 = dois meses atrás, etc.)
  const calculateBalanceForMonth = (monthsAgo) => {
    const now = new Date();
    const targetMonth = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
    const monthStart = new Date(targetMonth.getFullYear(), targetMonth.getMonth(), 1);
    const monthEnd = new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0);
    
    const monthTransactions = transactions.filter(transaction => {
      const transactionDate = new Date(transaction.date);
      return transactionDate >= monthStart && transactionDate <= monthEnd;
    });
    
    const income = monthTransactions
      .filter(transaction => transaction.type === 'income')
      .reduce((sum, transaction) => sum + (parseFloat(transaction.amount) || 0), 0);
    
    const expense = monthTransactions
      .filter(transaction => transaction.type === 'expense')
      .reduce((sum, transaction) => sum + (parseFloat(transaction.amount) || 0), 0);
    
    return {
      month: targetMonth.toLocaleString('pt-BR', { month: 'long' }),
      year: targetMonth.getFullYear(),
      income,
      expense,
      balance: income - expense
    };
  };

  // Gerar relatório detalhado
  const generateDetailedReport = (period = 'month', options = {}) => {
    const filteredTransactions = filterByPeriod(transactions, period);
    const balance = calculateBalance(period);
    
    // Calcular resumo por categoria
    const expenseSummary = calculateCategorySummary(period, 'expense');
    const incomeSummary = calculateCategorySummary(period, 'income');
    
    // Formatar resumo de despesas
    const expensesByCategory = expenseCategories.map(category => {
      const summary = expenseSummary[category.id] || { amount: 0, count: 0 };
      return {
        id: category.id,
        name: category.name,
        color: category.color,
        amount: summary.amount,
        count: summary.count,
        percentage: balance.expense > 0 ? (summary.amount / balance.expense) * 100 : 0
      };
    }).sort((a, b) => b.amount - a.amount);
    
    // Formatar resumo de receitas
    const incomesByCategory = incomeCategories.map(category => {
      const summary = incomeSummary[category.id] || { amount: 0, count: 0 };
      return {
        id: category.id,
        name: category.name,
        color: category.color,
        amount: summary.amount,
        count: summary.count,
        percentage: balance.income > 0 ? (summary.amount / balance.income) * 100 : 0
      };
    }).sort((a, b) => b.amount - a.amount);
    
    // Calcular dados de fluxo de caixa diário
    const dailyCashFlow = [];
    const startDate = options.startDate ? new Date(options.startDate) : getPeriodStartDate(period);
    const endDate = options.endDate ? new Date(options.endDate) : new Date();
    
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const day = new Date(d);
      const dayTransactions = filteredTransactions.filter(transaction => {
        const transactionDate = new Date(transaction.date);
        return transactionDate.toDateString() === day.toDateString();
      });
      
      const dayIncome = dayTransactions
        .filter(transaction => transaction.type === 'income')
        .reduce((sum, transaction) => sum + (parseFloat(transaction.amount) || 0), 0);
      
      const dayExpense = dayTransactions
        .filter(transaction => transaction.type === 'expense')
        .reduce((sum, transaction) => sum + (parseFloat(transaction.amount) || 0), 0);
      
      dailyCashFlow.push({
        date: day.toISOString().split('T')[0],
        income: dayIncome,
        expense: dayExpense,
        balance: dayIncome - dayExpense
      });
    }
    
    // Gerar relatório completo
    return {
      period,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
      summary: {
        income: balance.income,
        expense: balance.expense,
        balance: balance.balance,
        totalTransactions: filteredTransactions.length
      },
      expensesByCategory,
      incomesByCategory,
      dailyCashFlow,
      transactions: filteredTransactions.sort((a, b) => new Date(b.date) - new Date(a.date))
    };
  };

  // Obter data de início de um período
  const getPeriodStartDate = (period) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    switch (period) {
      case 'day':
        return today;
      
      case 'week':
        const weekStart = new Date(today);
        weekStart.setDate(today.getDate() - today.getDay());
        return weekStart;
      
      case 'month':
        return new Date(today.getFullYear(), today.getMonth(), 1);
      
      case 'year':
        return new Date(today.getFullYear(), 0, 1);
      
      default:
        return new Date(2000, 0, 1); // Data antiga para incluir tudo
    }
  };

  // Formatar valor como moeda
  const formatCurrency = (value) => {
    return `R$ ${Math.abs(value).toFixed(2).replace('.', ',')}`;
  };

  return {
    transactions,
    loading,
    expenseCategories,
    incomeCategories,
    alerts,
    loadTransactions,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addExpenseCategory,
    updateExpenseCategory,
    deleteExpenseCategory,
    addIncomeCategory,
    updateIncomeCategory,
    deleteIncomeCategory,
    calculateBalance,
    calculateCategorySummary,
    generateCashFlowForecast,
    checkFinancialAlerts,
    generateDetailedReport,
    formatCurrency,
    // Métodos auxiliares para filtragem
    filterByPeriod
  };
}; 