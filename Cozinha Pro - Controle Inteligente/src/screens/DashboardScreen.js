import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  Alert
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { 
  receitasService, 
  estoqueService, 
  financeiroService, 
  precificacaoService,
  formatarMoeda,
  formatarPorcentagem
} from '../services';

const { width } = Dimensions.get('window');

const DashboardScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [metricas, setMetricas] = useState({
    receitas: {
      total: 0,
      precificadas: 0,
      custoMedio: 0
    },
    estoque: {
      totalIngredientes: 0,
      alertasEstoque: 0,
      valorTotalEstoque: 0
    },
    financeiro: {
      receitasMes: 0,
      despesasMes: 0,
      lucroMes: 0,
      margemMedia: 0
    }
  });
  const [alertas, setAlertas] = useState([]);
  const [receitasRecentes, setReceitasRecentes] = useState([]);
  const [transacoesRecentes, setTransacoesRecentes] = useState([]);

  // Carregar dados do dashboard
  const carregarDados = useCallback(async () => {
    try {
      setLoading(true);
      
      // Carregar métricas de receitas
      const receitas = await receitasService.getReceitas();
      const receitasPrecificadas = receitas.filter(r => r.precoVenda && r.custoTotal);
      const custoMedio = receitas.length > 0 
        ? receitas.reduce((acc, r) => acc + (r.custoTotal || 0), 0) / receitas.length 
        : 0;
      
      // Carregar métricas de estoque
      const ingredientes = await estoqueService.getIngredientes();
      const alertasEstoque = ingredientes.filter(i => i.quantidade <= i.estoqueMinimo);
      const valorTotalEstoque = ingredientes.reduce((acc, i) => acc + (i.quantidade * i.precoUnitario), 0);
      
      // Carregar métricas financeiras
      const dataInicio = new Date();
      dataInicio.setDate(1); // Primeiro dia do mês
      const dataFim = new Date();
      
      const transacoes = await financeiroService.getTransacoes(dataInicio, dataFim);
      const receitas_mes = transacoes
        .filter(t => t.tipo === 'receita')
        .reduce((acc, t) => acc + t.valor, 0);
      const despesas_mes = transacoes
        .filter(t => t.tipo === 'despesa')
        .reduce((acc, t) => acc + t.valor, 0);
      const lucro_mes = receitas_mes - despesas_mes;
      const margem_media = receitas_mes > 0 ? (lucro_mes / receitas_mes) * 100 : 0;
      
      // Atualizar métricas
      setMetricas({
        receitas: {
          total: receitas.length,
          precificadas: receitasPrecificadas.length,
          custoMedio
        },
        estoque: {
          totalIngredientes: ingredientes.length,
          alertasEstoque: alertasEstoque.length,
          valorTotalEstoque
        },
        financeiro: {
          receitasMes: receitas_mes,
          despesasMes: despesas_mes,
          lucroMes: lucro_mes,
          margemMedia: margem_media
        }
      });
      
      // Configurar alertas
      const novosAlertas = [];
      
      if (alertasEstoque.length > 0) {
        novosAlertas.push({
          id: 'estoque_baixo',
          tipo: 'warning',
          titulo: 'Estoque Baixo',
          descricao: `${alertasEstoque.length} ingrediente(s) com estoque baixo`,
          acao: () => navigation.navigate('Estoque')
        });
      }
      
      if (receitas.length - receitasPrecificadas.length > 0) {
        novosAlertas.push({
          id: 'receitas_sem_preco',
          tipo: 'info',
          titulo: 'Receitas sem Precificação',
          descricao: `${receitas.length - receitasPrecificadas.length} receita(s) precisam ser precificadas`,
          acao: () => navigation.navigate('Precificacao')
        });
      }
      
      if (lucro_mes < 0) {
        novosAlertas.push({
          id: 'prejuizo_mes',
          tipo: 'error',
          titulo: 'Prejuízo no Mês',
          descricao: `Prejuízo de ${formatarMoeda(Math.abs(lucro_mes))} no mês atual`,
          acao: () => navigation.navigate('Financeiro')
        });
      }
      
      setAlertas(novosAlertas);
      
      // Receitas recentes (últimas 5)
      const receitasOrdenadas = receitas
        .sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm))
        .slice(0, 5);
      setReceitasRecentes(receitasOrdenadas);
      
      // Transações recentes (últimas 5)
      const transacoesOrdenadas = transacoes
        .sort((a, b) => new Date(b.data) - new Date(a.data))
        .slice(0, 5);
      setTransacoesRecentes(transacoesOrdenadas);
      
    } catch (error) {
      console.error('Erro ao carregar dados do dashboard:', error);
      Alert.alert('Erro', 'Não foi possível carregar os dados do dashboard');
    } finally {
      setLoading(false);
    }
  }, [navigation]);

  // Obter cor do alerta
  const getCorAlerta = (tipo) => {
    switch (tipo) {
      case 'error': return '#e74c3c';
      case 'warning': return '#f39c12';
      case 'info': return '#3498db';
      default: return '#95a5a6';
    }
  };

  // Obter ícone do alerta
  const getIconeAlerta = (tipo) => {
    switch (tipo) {
      case 'error': return 'error';
      case 'warning': return 'warning';
      case 'info': return 'info';
      default: return 'notifications';
    }
  };

  // Renderizar card de métrica
  const renderCardMetrica = (titulo, valor, icone, cor, onPress) => (
    <TouchableOpacity 
      style={[styles.cardMetrica, { borderLeftColor: cor }]}
      onPress={onPress}
    >
      <View style={styles.cardHeader}>
        <Icon name={icone} size={24} color={cor} />
        <Text style={styles.cardTitulo}>{titulo}</Text>
      </View>
      <Text style={[styles.cardValor, { color: cor }]}>{valor}</Text>
    </TouchableOpacity>
  );

  // Renderizar alerta
  const renderAlerta = (alerta) => (
    <TouchableOpacity
      key={alerta.id}
      style={[styles.alertaCard, { borderLeftColor: getCorAlerta(alerta.tipo) }]}
      onPress={alerta.acao}
    >
      <View style={styles.alertaHeader}>
        <Icon 
          name={getIconeAlerta(alerta.tipo)} 
          size={20} 
          color={getCorAlerta(alerta.tipo)} 
        />
        <Text style={styles.alertaTitulo}>{alerta.titulo}</Text>
      </View>
      <Text style={styles.alertaDescricao}>{alerta.descricao}</Text>
    </TouchableOpacity>
  );

  // Renderizar receita recente
  const renderReceitaRecente = (receita) => (
    <TouchableOpacity
      key={receita.id}
      style={styles.itemRecente}
      onPress={() => navigation.navigate('Receitas')}
    >
      <View style={styles.itemInfo}>
        <Text style={styles.itemNome}>{receita.nome}</Text>
        <Text style={styles.itemCategoria}>{receita.categoria}</Text>
      </View>
      <View style={styles.itemValor}>
        {receita.custoTotal && (
          <Text style={styles.itemPreco}>{formatarMoeda(receita.custoTotal)}</Text>
        )}
        <Icon name="chevron-right" size={20} color="#bdc3c7" />
      </View>
    </TouchableOpacity>
  );

  // Renderizar transação recente
  const renderTransacaoRecente = (transacao) => (
    <TouchableOpacity
      key={transacao.id}
      style={styles.itemRecente}
      onPress={() => navigation.navigate('Financeiro')}
    >
      <View style={styles.itemInfo}>
        <Text style={styles.itemNome}>{transacao.descricao}</Text>
        <Text style={styles.itemCategoria}>
          {new Date(transacao.data).toLocaleDateString('pt-BR')}
        </Text>
      </View>
      <View style={styles.itemValor}>
        <Text style={[
          styles.itemPreco,
          { color: transacao.tipo === 'receita' ? '#27ae60' : '#e74c3c' }
        ]}>
          {transacao.tipo === 'receita' ? '+' : '-'}{formatarMoeda(transacao.valor)}
        </Text>
        <Icon name="chevron-right" size={20} color="#bdc3c7" />
      </View>
    </TouchableOpacity>
  );

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    carregarDados().finally(() => setRefreshing(false));
  }, [carregarDados]);

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.titulo}>Dashboard</Text>
        <Text style={styles.subtitulo}>Visão geral do seu negócio</Text>
      </View>

      {/* Métricas Principais */}
      <View style={styles.secao}>
        <Text style={styles.secaoTitulo}>Métricas Principais</Text>
        <View style={styles.metricas}>
          {renderCardMetrica(
            'Receitas',
            metricas.receitas.total.toString(),
            'restaurant-menu',
            '#3498db',
            () => navigation.navigate('Receitas')
          )}
          {renderCardMetrica(
            'Precificadas',
            `${metricas.receitas.precificadas}/${metricas.receitas.total}`,
            'attach-money',
            '#27ae60',
            () => navigation.navigate('Precificacao')
          )}
          {renderCardMetrica(
            'Ingredientes',
            metricas.estoque.totalIngredientes.toString(),
            'inventory',
            '#f39c12',
            () => navigation.navigate('Estoque')
          )}
          {renderCardMetrica(
            'Alertas',
            metricas.estoque.alertasEstoque.toString(),
            'warning',
            '#e74c3c',
            () => navigation.navigate('Estoque')
          )}
        </View>
      </View>

      {/* Resumo Financeiro */}
      <View style={styles.secao}>
        <Text style={styles.secaoTitulo}>Resumo Financeiro - {new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</Text>
        <View style={styles.resumoFinanceiro}>
          <View style={styles.resumoItem}>
            <Text style={styles.resumoLabel}>Receitas</Text>
            <Text style={[styles.resumoValor, { color: '#27ae60' }]}>
              {formatarMoeda(metricas.financeiro.receitasMes)}
            </Text>
          </View>
          <View style={styles.resumoItem}>
            <Text style={styles.resumoLabel}>Despesas</Text>
            <Text style={[styles.resumoValor, { color: '#e74c3c' }]}>
              {formatarMoeda(metricas.financeiro.despesasMes)}
            </Text>
          </View>
          <View style={styles.resumoItem}>
            <Text style={styles.resumoLabel}>Lucro</Text>
            <Text style={[
              styles.resumoValor,
              { color: metricas.financeiro.lucroMes >= 0 ? '#27ae60' : '#e74c3c' }
            ]}>
              {formatarMoeda(metricas.financeiro.lucroMes)}
            </Text>
          </View>
          <View style={styles.resumoItem}>
            <Text style={styles.resumoLabel}>Margem</Text>
            <Text style={[
              styles.resumoValor,
              { color: metricas.financeiro.margemMedia >= 0 ? '#27ae60' : '#e74c3c' }
            ]}>
              {formatarPorcentagem(metricas.financeiro.margemMedia)}
            </Text>
          </View>
        </View>
      </View>

      {/* Alertas */}
      {alertas.length > 0 && (
        <View style={styles.secao}>
          <Text style={styles.secaoTitulo}>Alertas</Text>
          <View style={styles.alertas}>
            {alertas.map(renderAlerta)}
          </View>
        </View>
      )}

      {/* Receitas Recentes */}
      {receitasRecentes.length > 0 && (
        <View style={styles.secao}>
          <View style={styles.secaoHeader}>
            <Text style={styles.secaoTitulo}>Receitas Recentes</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Receitas')}>
              <Text style={styles.verTodos}>Ver todas</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.listaRecentes}>
            {receitasRecentes.map(renderReceitaRecente)}
          </View>
        </View>
      )}

      {/* Transações Recentes */}
      {transacoesRecentes.length > 0 && (
        <View style={styles.secao}>
          <View style={styles.secaoHeader}>
            <Text style={styles.secaoTitulo}>Transações Recentes</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Financeiro')}>
              <Text style={styles.verTodos}>Ver todas</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.listaRecentes}>
            {transacoesRecentes.map(renderTransacaoRecente)}
          </View>
        </View>
      )}

      {/* Ações Rápidas */}
      <View style={styles.secao}>
        <Text style={styles.secaoTitulo}>Ações Rápidas</Text>
        <View style={styles.acoesRapidas}>
          <TouchableOpacity 
            style={styles.acaoCard}
            onPress={() => navigation.navigate('AdicionarReceita')}
          >
            <Icon name="add" size={32} color="#3498db" />
            <Text style={styles.acaoTexto}>Nova Receita</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.acaoCard}
            onPress={() => navigation.navigate('Estoque')}
          >
            <Icon name="inventory" size={32} color="#f39c12" />
            <Text style={styles.acaoTexto}>Gerenciar Estoque</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.acaoCard}
            onPress={() => navigation.navigate('Financeiro')}
          >
            <Icon name="account-balance-wallet" size={32} color="#27ae60" />
            <Text style={styles.acaoTexto}>Registrar Transação</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.acaoCard}
            onPress={() => navigation.navigate('Precificacao')}
          >
            <Icon name="calculate" size={32} color="#9b59b6" />
            <Text style={styles.acaoTexto}>Precificar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa'
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef'
  },
  titulo: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2c3e50'
  },
  subtitulo: {
    fontSize: 16,
    color: '#7f8c8d',
    marginTop: 5
  },
  secao: {
    margin: 15,
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  secaoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15
  },
  secaoTitulo: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 15
  },
  verTodos: {
    fontSize: 14,
    color: '#3498db',
    fontWeight: 'bold'
  },
  metricas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between'
  },
  cardMetrica: {
    width: '48%',
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    borderLeftWidth: 4
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8
  },
  cardTitulo: {
    fontSize: 14,
    color: '#7f8c8d',
    marginLeft: 8,
    fontWeight: 'bold'
  },
  cardValor: {
    fontSize: 24,
    fontWeight: 'bold'
  },
  resumoFinanceiro: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between'
  },
  resumoItem: {
    width: '48%',
    alignItems: 'center',
    marginBottom: 15
  },
  resumoLabel: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 5
  },
  resumoValor: {
    fontSize: 20,
    fontWeight: 'bold'
  },
  alertas: {
    gap: 10
  },
  alertaCard: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4
  },
  alertaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5
  },
  alertaTitulo: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginLeft: 8
  },
  alertaDescricao: {
    fontSize: 12,
    color: '#7f8c8d'
  },
  listaRecentes: {
    gap: 8
  },
  itemRecente: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 15,
    backgroundColor: '#f8f9fa',
    borderRadius: 8
  },
  itemInfo: {
    flex: 1
  },
  itemNome: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 2
  },
  itemCategoria: {
    fontSize: 12,
    color: '#7f8c8d'
  },
  itemValor: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  itemPreco: {
    fontSize: 14,
    fontWeight: 'bold',
    marginRight: 8
  },
  acoesRapidas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between'
  },
  acaoCard: {
    width: '48%',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginBottom: 10
  },
  acaoTexto: {
    fontSize: 12,
    color: '#2c3e50',
    marginTop: 8,
    textAlign: 'center',
    fontWeight: 'bold'
  }
});

export default DashboardScreen;