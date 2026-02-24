import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import CustomDrawerContent from '../components/CustomDrawerContent';

// Telas
import AuthScreen from '../screens/AuthScreen';
import HomeScreen from '../screens/HomeScreen';
import InventoryScreen from '../screens/InventoryScreen';
import InventoryHistoryDetailScreen from '../screens/InventoryHistoryDetailScreen';
import OrdersScreen from '../screens/OrdersScreen';
import SalesScreen from '../screens/SalesScreen';
import CustomersScreen from '../screens/CustomersScreen';
import CustomerFeedbackScreen from '../screens/CustomerFeedbackScreen';
import CustomerSegmentsScreen from '../screens/CustomerSegmentsScreen';
import ProductionPlanningScreen from '../screens/ProductionPlanningScreen';
import CashFlowScreen from '../screens/CashFlowScreen';
import CostCalculationScreen from '../screens/CostCalculationScreen';
import PromotionsScreen from '../screens/PromotionsScreen';
import PerformanceScreen from '../screens/PerformanceScreen';
import PerformanceDiagnosticsScreen from '../screens/PerformanceDiagnosticsScreen';
import BackupScreen from '../screens/BackupScreen';
import ThemeToggle from '../components/ThemeToggle';

// Novas telas de Precificação e Receitas
import PrecificacaoScreen from '../screens/PrecificacaoScreen';
import ReceitasScreen from '../screens/ReceitasScreen';
import DashboardScreen from '../screens/DashboardScreen';
import EstoqueScreen from '../screens/EstoqueScreen';
import FinanceiroScreen from '../screens/FinanceiroScreen';
import AdicionarReceitaScreen from '../screens/AdicionarReceitaScreen';
import CadastrarProdutoScreen from '../screens/CadastrarProdutoScreen';
import CadastrarReceitaScreen from '../screens/CadastrarReceitaScreen';
import EditarReceitaScreen from '../screens/EditarReceitaScreen';
import HistoricoPrecoScreen from '../screens/HistoricoPrecoScreen';
import FornecedoresScreen from '../screens/FornecedoresScreen';
import RelatoriosScreen from '../screens/RelatoriosScreen';
import ConfiguracoesScreen from '../screens/ConfiguracoesScreen';
import ChatbotScreen from '../screens/ChatbotScreen';

// Stack Navigator para autenticação
const AuthStack = createNativeStackNavigator();
const AuthStackNavigator = () => (
  <AuthStack.Navigator
    screenOptions={{
      headerShown: false,
    }}
  >
    <AuthStack.Screen name="Auth" component={AuthScreen} />
  </AuthStack.Navigator>
);

// Stack Navigator para clientes e recursos relacionados
const CustomerStack = createNativeStackNavigator();
const CustomerStackNavigator = () => (
  <CustomerStack.Navigator
    initialRouteName="CustomersList"
    screenOptions={{
      headerShown: false,
    }}
  >
    <CustomerStack.Screen name="CustomersList" component={CustomersScreen} />
    <CustomerStack.Screen name="CustomerFeedback" component={CustomerFeedbackScreen} />
    <CustomerStack.Screen name="CustomerSegments" component={CustomerSegmentsScreen} />
  </CustomerStack.Navigator>
);

// Drawer Navigator para o app principal
const AppDrawer = createDrawerNavigator();
const AppDrawerNavigator = () => {
  const { theme } = useTheme();
  
  return (
    <AppDrawer.Navigator
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.colors.primary,
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
        drawerActiveTintColor: theme.colors.primary,
        drawerInactiveTintColor: theme.colors.text,
        drawerLabelStyle: {
          marginLeft: -20,
          fontSize: 16,
        },
      }}
    >
      <AppDrawer.Screen 
        name="Dashboard" 
        component={DashboardScreen} 
        options={{ 
          title: 'Dashboard',
          drawerIcon: ({ color }) => (
            <View style={{ width: 24, height: 24, backgroundColor: color, borderRadius: 12 }} />
          )
        }} 
      />
      <AppDrawer.Screen 
        name="Estoque" 
        component={EstoqueScreen} 
        options={{ 
          title: 'Estoque',
          drawerIcon: ({ color }) => (
            <View style={{ width: 24, height: 24, backgroundColor: color, borderRadius: 12 }} />
          )
        }} 
      />
      <AppDrawer.Screen 
        name="Orders" 
        component={OrdersScreen} 
        options={{ 
          title: 'Pedidos',
          drawerIcon: ({ color }) => (
            <View style={{ width: 24, height: 24, backgroundColor: color, borderRadius: 12 }} />
          )
        }} 
      />
      <AppDrawer.Screen 
        name="Sales" 
        component={SalesScreen} 
        options={{ 
          title: 'Vendas',
          drawerIcon: ({ color }) => (
            <View style={{ width: 24, height: 24, backgroundColor: color, borderRadius: 12 }} />
          )
        }} 
      />
      <AppDrawer.Screen 
        name="Customers" 
        component={CustomerStackNavigator} 
        options={{ 
          title: 'Clientes',
          drawerIcon: ({ color }) => (
            <View style={{ width: 24, height: 24, backgroundColor: color, borderRadius: 12 }} />
          )
        }} 
      />
      <AppDrawer.Screen 
        name="ProductionPlanning" 
        component={ProductionPlanningScreen} 
        options={{ 
          title: 'Planejamento de Produção',
          drawerIcon: ({ color }) => (
            <View style={{ width: 24, height: 24, backgroundColor: color, borderRadius: 12 }} />
          )
        }} 
      />
      <AppDrawer.Screen 
        name="CashFlow" 
        component={CashFlowScreen} 
        options={{ 
          title: 'Fluxo de Caixa',
          drawerIcon: ({ color }) => (
            <View style={{ width: 24, height: 24, backgroundColor: color, borderRadius: 12 }} />
          )
        }} 
      />
      <AppDrawer.Screen 
        name="CostCalculation" 
        component={CostCalculationScreen} 
        options={{ 
          title: 'Cálculo de Custos',
          drawerIcon: ({ color }) => (
            <View style={{ width: 24, height: 24, backgroundColor: color, borderRadius: 12 }} />
          )
        }} 
      />
      <AppDrawer.Screen 
        name="Precificacao" 
        component={PrecificacaoScreen} 
        options={{ 
          title: 'Precificação',
          drawerIcon: ({ color }) => (
            <View style={{ width: 24, height: 24, backgroundColor: color, borderRadius: 12 }} />
          )
        }} 
      />
      <AppDrawer.Screen 
        name="Receitas" 
        component={ReceitasScreen} 
        options={{ 
          title: 'Fichas Técnicas',
          drawerIcon: ({ color }) => (
            <View style={{ width: 24, height: 24, backgroundColor: color, borderRadius: 12 }} />
          )
        }} 
      />
      <AppDrawer.Screen 
        name="Financeiro" 
        component={FinanceiroScreen} 
        options={{ 
          title: 'Financeiro',
          drawerIcon: ({ color }) => (
            <View style={{ width: 24, height: 24, backgroundColor: color, borderRadius: 12 }} />
          )
        }} 
      />
      <AppDrawer.Screen 
        name="AdicionarReceita" 
        component={AdicionarReceitaScreen} 
        options={{ 
          title: 'Nova Receita',
          drawerIcon: ({ color }) => (
            <View style={{ width: 24, height: 24, backgroundColor: color, borderRadius: 12 }} />
          )
        }} 
      />
      <AppDrawer.Screen 
        name="Promotions" 
        component={PromotionsScreen} 
        options={{ 
          title: 'Promoções',
          drawerIcon: ({ color }) => (
            <View style={{ width: 24, height: 24, backgroundColor: color, borderRadius: 12 }} />
          )
        }} 
      />
      <AppDrawer.Screen 
        name="Performance" 
        component={PerformanceScreen} 
        options={{ 
          title: 'Performance e Cache',
          drawerIcon: ({ color }) => (
            <View style={{ width: 24, height: 24, backgroundColor: color, borderRadius: 12 }} />
          )
        }} 
      />
      <AppDrawer.Screen 
        name="ChatbotDrawer" 
        component={ChatbotScreen} 
        options={{ 
          title: 'Assistente IA',
          drawerIcon: ({ color }) => (
            <View style={{ width: 24, height: 24, backgroundColor: color, borderRadius: 12 }} />
          )
        }} 
      />
      <AppDrawer.Screen 
        name="Backup" 
        component={BackupScreen} 
        options={{ 
          title: 'Backup e Restauração',
          drawerIcon: ({ color }) => (
            <View style={{ width: 24, height: 24, backgroundColor: color, borderRadius: 12 }} />
          )
        }} 
      />
      
    </AppDrawer.Navigator>
  );
};

// Root Navigator
const RootStack = createNativeStackNavigator();
const RootNavigator = () => {
  const { isAuthenticated, loading } = useAuth();
  const { theme } = useTheme();
  
  // Configurações de telas adicionais que não estão no drawer
  const screenOptions = {
    headerStyle: {
      backgroundColor: theme.colors.primary,
    },
    headerTintColor: '#fff',
    headerTitleStyle: {
      fontWeight: 'bold',
    },
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.colors.background }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <RootStack.Navigator screenOptions={{ headerShown: false }}>
      {!isAuthenticated ? (
        <RootStack.Screen name="AuthStack" component={AuthStackNavigator} />
      ) : (
        <>
          <RootStack.Screen name="AppDrawer" component={AppDrawerNavigator} />
          <RootStack.Screen 
            name="PerformanceDiagnostics" 
            component={PerformanceDiagnosticsScreen} 
            options={{ headerShown: true, title: 'Diagnóstico de Performance' }}
          />
          <RootStack.Screen 
            name="InventoryHistoryDetail" 
            component={InventoryHistoryDetailScreen} 
            options={{ headerShown: true, title: 'Histórico de Inventário' }}
          />
          <RootStack.Screen 
            name="ChatbotScreen" 
            component={ChatbotScreen} 
            options={{ headerShown: false }}
          />
        </>
      )}
    </RootStack.Navigator>
  );
};

const AppNavigator = () => {
  const { theme } = useTheme();
  
  return (
    <NavigationContainer theme={theme}>
      <RootNavigator />
    </NavigationContainer>
  );
};

export default AppNavigator;