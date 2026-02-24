import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  RefreshControl,
  Modal,
  ScrollView,
  Dimensions
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { financeiroService, formatarMoeda, formatarData } from '../services';

const { width } = Dimensions.get('window');

const FinanceiroScreen = ({ navigation }) => {
  const [transacoes, setTransacoes] = useState([]);
  const [transacoesFiltradas, setTransacoesFiltradas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalRelatorios, setModalRelatorios] = useState(false);
  const [filtroTipo, setFiltroTipo] = useState('todas');
  const [periodo, setPeriodo] = useState('mes');
  
  // Estados para nova transação
  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState('');
  const [tipo, setTipo] = useState('receita');
  const [categoria, setCategoria] = useState('vendas');
  const [observacoes, setObservacoes] = useState('');
  
  // Estados para relatórios
  const [saldoAtual, setSaldoAtual] = useState(0);
  const [receitasMes, setReceitasMes] = useState(0);
  const [despesasMes, setDespesasMes] = useState(0);
  const [lucroMes, setLucroMes] = useState(0);
  const [relatorioFluxo, setRelatorioFluxo] = useState(null);
  const [relatorioDRE, setRelatorioDRE] = useState(null);

  const tiposTransacao = [
    { id: 'receita', nome: 'Receita', cor: '#27ae60' },
    { id: 'despesa', nome: 'Despesa', cor: '#e74c3c' }
  ];

  const categoriasReceita = [
    { id: 'vendas', nome: 'Vendas' },
    { id: 'servicos', nome: 'Serviços' },
    { id: 'outras-receitas', nome: 'Outras Receitas' }
  ];

  const categoriasDespesa = [
    { id: 'ingredientes', nome: 'Ingredientes' },
    { id: 'salarios', nome: 'Salários' },
    { id: 'aluguel', nome: 'Aluguel' },
    { id: 'energia', nome: 'Energia' },
    { id: 'gas', nome: 'Gás' },
    { id: 'agua', nome: 'Água' },
    { id: 'equipamentos', nome: 'Equipamentos' },
    { id: 'marketing', nome: 'Marketing' },
    { id: 'outras-despesas', nome: 'Outras Despesas' }
  ];

  const periodos = [
    { id: 'semana', nome: 'Esta Semana' },
    { id: 'mes', nome: 'Este Mês' },
    { id: 'trimestre', nome: 'Este Trimestre' },
    { id: 'ano', nome: 'Este Ano' }
  ];

  // Carregar dados financeiros
  const carregarDadosFinanceiros = useCallback(async () => {
    try {
      setLoading(true);
      
      // Carregar transações do período
      const dataInicio = getDataInicioPeriodo(periodo);
      const dataFim = new Date();
      
      const transacoesData = await financeiroService.getTransacoesPorPeriodo(dataInicio, dataFim);
      setTransacoes(transacoesData);
      aplicarFiltros(transacoesData, filtroTipo);
      
      // Carregar saldo atual
      const saldo = await financeiroService.getSaldoAtual();
      setSaldoAtual(saldo);
      
      // Calcular métricas do mês
      calcularMetricasMes(transacoesData);
      
    } catch (error) {
      console.error('Erro ao carregar dados financeiros:', error);
      Alert.alert('Erro', 'Não foi possível carregar os dados financeiros');
    } finally {
      setLoading(false);
    }
  }, [periodo, filtroTipo]);

  // Obter data de início do período
  const getDataInicioPeriodo = (periodo) => {
    const hoje = new Date();
    const dataInicio = new Date(hoje);
    
    switch (periodo) {
      case 'semana':
        dataInicio.setDate(hoje.getDate() - 7);
        break;
      case 'mes':
        dataInicio.setMonth(hoje.getMonth() - 1);
        break;
      case 'trimestre':
        dataInicio.setMonth(hoje.getMonth() - 3);
        break;
      case 'ano':
        dataInicio.setFullYear(hoje.getFullYear() - 1);
        break;
    }
    
    return dataInicio;
  };

  // Calcular métricas do mês
  const calcularMetricasMes = (transacoes) => {
    const hoje = new Date();
    const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    
    const transacoesMes = transacoes.filter(t => {
      const dataTransacao = new Date(t.data);
      return dataTransacao >= inicioMes;
    });
    
    const receitas = transacoesMes
      .filter(t => t.tipo === 'receita')
      .reduce((sum, t) => sum + t.valor, 0);
    
    const despesas = transacoesMes
      .filter(t => t.tipo === 'despesa')
      .reduce((sum, t) => sum + t.valor, 0);
    
    setReceitasMes(receitas);
    setDespesasMes(despesas);
    setLucroMes(receitas - despesas);
  };

  // Aplicar filtros
  const aplicarFiltros = (transacoes, tipoFiltro) => {
    let filtradas = transacoes;
    
    if (tipoFiltro !== 'todas') {
      filtradas = transacoes.filter(t => t.tipo === tipoFiltro);
    }
    
    setTransacoesFiltradas(filtradas);
  };

  // Registrar nova transação
  const registrarTransacao = async () => {
    if (!descricao.trim()) {
      Alert.alert('Erro', 'Descrição é obrigatória');
      return;
    }
    
    if (!valor || isNaN(parseFloat(valor))) {
      Alert.alert('Erro', 'Valor deve ser um número válido');
      return;
    }

    try {
      const dadosTransacao = {
        descricao: descricao.trim(),
        valor: parseFloat(valor),
        tipo,
        categoria,
        observacoes: observacoes.trim(),
        data: new Date()
      };

      await financeiroService.registrarTransacao(dadosTransacao);
      Alert.alert('Sucesso', 'Transação registrada com sucesso!');
      
      limparFormulario();
      setModalVisible(false);
      carregarDadosFinanceiros();
    } catch (error) {
      console.error('Erro ao registrar transação:', error);
      Alert.alert('Erro', 'Não foi possível registrar a transação');
    }
  };

  // Gerar relatórios
  const gerarRelatorios = async () => {
    try {
      const dataInicio = getDataInicioPeriodo('mes');
      const dataFim = new Date();
      
      const [fluxoCaixa, dre] = await Promise.all([
        financeiroService.gerarRelatorioFluxoCaixa(dataInicio, dataFim),
        financeiroService.gerarRelatorioDRE(dataInicio, dataFim)
      ]);
      
      setRelatorioFluxo(fluxoCaixa);
      setRelatorioDRE(dre);
      setModalRelatorios(true);
    } catch (error) {
      console.error('Erro ao gerar relatórios:', error);
      Alert.alert('Erro', 'Não foi possível gerar os relatórios');
    }
  };

  // Limpar formulário
  const limparFormulario = () => {
    setDescricao('');
    setValor('');
    setTipo('receita');
    setCategoria('vendas');
    setObservacoes('');
  };

  // Obter categorias baseadas no tipo
  const getCategorias = () => {
    return tipo === 'receita' ? categoriasReceita : categoriasDespesa;
  };

  // Renderizar transação
  const renderTransacao = ({ item }) => {
    const tipoInfo = tiposTransacao.find(t => t.id === item.tipo);
    const categoriaInfo = getCategorias().find(c => c.id === item.categoria);
    
    return (
      <View style={styles.transacaoCard}>
        <View style={styles.transacaoHeader}>
          <View style={styles.transacaoInfo}>
            <Text style={styles.transacaoDescricao}>{item.descricao}</Text>
            <Text style={styles.transacaoCategoria}>
              {categoriaInfo?.nome || item.categoria}
            </Text>
          </View>
          <View style={styles.transacaoValor}>
            <Text style={[styles.valor, { color: tipoInfo?.cor }]}>
              {item.tipo === 'receita' ? '+' : '-'}{formatarMoeda(item.valor)}
            </Text>
            <Text style={styles.transacaoData}>
              {formatarData(new Date(item.data))}
            </Text>
          </View>
        </View>
        {item.observacoes && (
          <Text style={styles.transacaoObservacoes}>{item.observacoes}</Text>
        )}
      </View>
    );
  };

  // Renderizar filtro de tipo
  const renderFiltroTipo = ({ item }) => (
    <TouchableOpacity
      style={[
        styles.filtroTipo,
        filtroTipo === item.id && styles.filtroTipoAtivo
      ]}
      onPress={() => {
        setFiltroTipo(item.id);
        aplicarFiltros(transacoes, item.id);
      }}
    >
      <Text style={[
        styles.filtroTexto,
        filtroTipo === item.id && styles.filtroTextoAtivo
      ]}>
        {item.nome}
      </Text>
    </TouchableOpacity>
  );

  useEffect(() => {
    carregarDadosFinanceiros();
  }, [carregarDadosFinanceiros]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    carregarDadosFinanceiros().finally(() => setRefreshing(false));
  }, [carregarDadosFinanceiros]);

  const filtrosTipo = [
    { id: 'todas', nome: 'Todas' },
    ...tiposTransacao
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.titulo}>Gestão Financeira</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.botaoRelatorios}
            onPress={gerarRelatorios}
          >
            <Icon name="assessment" size={24} color="#3498db" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.botaoAdicionar}
            onPress={() => {
              limparFormulario();
              setModalVisible(true);
            }}
          >
            <Icon name="add" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Resumo Financeiro */}
      <View style={styles.resumoContainer}>
        <View style={styles.resumoCard}>
          <Text style={styles.resumoLabel}>Saldo Atual</Text>
          <Text style={[styles.resumoValor, { color: saldoAtual >= 0 ? '#27ae60' : '#e74c3c' }]}>
            {formatarMoeda(saldoAtual)}
          </Text>
        </View>
        
        <View style={styles.resumoRow}>
          <View style={styles.resumoCardPequeno}>
            <Text style={styles.resumoLabelPequeno}>Receitas</Text>
            <Text style={[styles.resumoValorPequeno, { color: '#27ae60' }]}>
              {formatarMoeda(receitasMes)}
            </Text>
          </View>
          <View style={styles.resumoCardPequeno}>
            <Text style={styles.resumoLabelPequeno}>Despesas</Text>
            <Text style={[styles.resumoValorPequeno, { color: '#e74c3c' }]}>
              {formatarMoeda(despesasMes)}
            </Text>
          </View>
          <View style={styles.resumoCardPequeno}>
            <Text style={styles.resumoLabelPequeno}>Lucro</Text>
            <Text style={[styles.resumoValorPequeno, { color: lucroMes >= 0 ? '#27ae60' : '#e74c3c' }]}>
              {formatarMoeda(lucroMes)}
            </Text>
          </View>
        </View>
      </View>

      {/* Filtros */}
      <View style={styles.filtrosContainer}>
        <FlatList
          data={filtrosTipo}
          renderItem={renderFiltroTipo}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtrosList}
        />
      </View>

      {/* Lista de Transações */}
      <FlatList
        data={transacoesFiltradas}
        renderItem={renderTransacao}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={styles.lista}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="account-balance-wallet" size={64} color="#bdc3c7" />
            <Text style={styles.emptyText}>Nenhuma transação encontrada</Text>
          </View>
        }
      />

      {/* Modal Nova Transação */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitulo}>Nova Transação</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Icon name="close" size={24} color="#7f8c8d" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.tipoTransacao}>
                {tiposTransacao.map((tipoItem) => (
                  <TouchableOpacity
                    key={tipoItem.id}
                    style={[
                      styles.botaoTipo,
                      tipo === tipoItem.id && { backgroundColor: tipoItem.cor }
                    ]}
                    onPress={() => {
                      setTipo(tipoItem.id);
                      setCategoria(tipoItem.id === 'receita' ? 'vendas' : 'ingredientes');
                    }}
                  >
                    <Text style={[
                      styles.textoTipo,
                      tipo === tipoItem.id && { color: '#fff' }
                    ]}>
                      {tipoItem.nome}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Descrição</Text>
                <TextInput
                  style={styles.input}
                  value={descricao}
                  onChangeText={setDescricao}
                  placeholder="Ex: Venda de almoço"
                />
              </View>

              <View style={styles.inputRow}>
                <View style={styles.inputHalf}>
                  <Text style={styles.label}>Valor</Text>
                  <TextInput
                    style={styles.input}
                    value={valor}
                    onChangeText={setValor}
                    placeholder="0,00"
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.inputHalf}>
                  <Text style={styles.label}>Categoria</Text>
                  <View style={styles.picker}>
                    <TextInput
                      style={styles.input}
                      value={categoria}
                      onChangeText={setCategoria}
                      placeholder="Selecione..."
                    />
                  </View>
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Observações (opcional)</Text>
                <TextInput
                  style={[styles.input, styles.inputObservacoes]}
                  value={observacoes}
                  onChangeText={setObservacoes}
                  placeholder="Informações adicionais..."
                  multiline
                  numberOfLines={3}
                />
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.botaoCancelar}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.textoBotaoCancelar}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.botaoSalvar}
                onPress={registrarTransacao}
              >
                <Text style={styles.textoBotaoSalvar}>Registrar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Relatórios */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalRelatorios}
        onRequestClose={() => setModalRelatorios(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitulo}>Relatórios Financeiros</Text>
              <TouchableOpacity onPress={() => setModalRelatorios(false)}>
                <Icon name="close" size={24} color="#7f8c8d" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {relatorioDRE && (
                <View style={styles.relatorioSection}>
                  <Text style={styles.relatorioTitulo}>DRE - Demonstração do Resultado</Text>
                  <View style={styles.relatorioItem}>
                    <Text style={styles.relatorioLabel}>Receita Bruta:</Text>
                    <Text style={[styles.relatorioValor, { color: '#27ae60' }]}>
                      {formatarMoeda(relatorioDRE.receitaBruta)}
                    </Text>
                  </View>
                  <View style={styles.relatorioItem}>
                    <Text style={styles.relatorioLabel}>Custos:</Text>
                    <Text style={[styles.relatorioValor, { color: '#e74c3c' }]}>
                      {formatarMoeda(relatorioDRE.custos)}
                    </Text>
                  </View>
                  <View style={styles.relatorioItem}>
                    <Text style={styles.relatorioLabel}>Despesas:</Text>
                    <Text style={[styles.relatorioValor, { color: '#e74c3c' }]}>
                      {formatarMoeda(relatorioDRE.despesas)}
                    </Text>
                  </View>
                  <View style={[styles.relatorioItem, styles.relatorioTotal]}>
                    <Text style={styles.relatorioLabelTotal}>Lucro Líquido:</Text>
                    <Text style={[
                      styles.relatorioValorTotal,
                      { color: relatorioDRE.lucroLiquido >= 0 ? '#27ae60' : '#e74c3c' }
                    ]}>
                      {formatarMoeda(relatorioDRE.lucroLiquido)}
                    </Text>
                  </View>
                </View>
              )}

              {relatorioFluxo && (
                <View style={styles.relatorioSection}>
                  <Text style={styles.relatorioTitulo}>Fluxo de Caixa</Text>
                  <View style={styles.relatorioItem}>
                    <Text style={styles.relatorioLabel}>Saldo Inicial:</Text>
                    <Text style={styles.relatorioValor}>
                      {formatarMoeda(relatorioFluxo.saldoInicial)}
                    </Text>
                  </View>
                  <View style={styles.relatorioItem}>
                    <Text style={styles.relatorioLabel}>Entradas:</Text>
                    <Text style={[styles.relatorioValor, { color: '#27ae60' }]}>
                      {formatarMoeda(relatorioFluxo.entradas)}
                    </Text>
                  </View>
                  <View style={styles.relatorioItem}>
                    <Text style={styles.relatorioLabel}>Saídas:</Text>
                    <Text style={[styles.relatorioValor, { color: '#e74c3c' }]}>
                      {formatarMoeda(relatorioFluxo.saidas)}
                    </Text>
                  </View>
                  <View style={[styles.relatorioItem, styles.relatorioTotal]}>
                    <Text style={styles.relatorioLabelTotal}>Saldo Final:</Text>
                    <Text style={[
                      styles.relatorioValorTotal,
                      { color: relatorioFluxo.saldoFinal >= 0 ? '#27ae60' : '#e74c3c' }
                    ]}>
                      {formatarMoeda(relatorioFluxo.saldoFinal)}
                    </Text>
                  </View>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa'
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef'
  },
  titulo: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50'
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  botaoRelatorios: {
    padding: 10,
    marginRight: 10
  },
  botaoAdicionar: {
    backgroundColor: '#27ae60',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center'
  },
  resumoContainer: {
    padding: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef'
  },
  resumoCard: {
    alignItems: 'center',
    marginBottom: 15
  },
  resumoLabel: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 5
  },
  resumoValor: {
    fontSize: 28,
    fontWeight: 'bold'
  },
  resumoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  resumoCardPequeno: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 5
  },
  resumoLabelPequeno: {
    fontSize: 12,
    color: '#7f8c8d',
    marginBottom: 3
  },
  resumoValorPequeno: {
    fontSize: 16,
    fontWeight: 'bold'
  },
  filtrosContainer: {
    backgroundColor: '#fff',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef'
  },
  filtrosList: {
    paddingHorizontal: 15
  },
  filtroTipo: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    marginRight: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  filtroTipoAtivo: {
    backgroundColor: '#3498db',
    borderColor: '#3498db'
  },
  filtroTexto: {
    fontSize: 14,
    color: '#7f8c8d'
  },
  filtroTextoAtivo: {
    color: '#fff',
    fontWeight: 'bold'
  },
  lista: {
    padding: 15
  },
  transacaoCard: {
    backgroundColor: '#fff',
    padding: 15,
    marginBottom: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  transacaoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  transacaoInfo: {
    flex: 1
  },
  transacaoDescricao: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 2
  },
  transacaoCategoria: {
    fontSize: 12,
    color: '#7f8c8d',
    backgroundColor: '#ecf0f1',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    alignSelf: 'flex-start'
  },
  transacaoValor: {
    alignItems: 'flex-end'
  },
  valor: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 2
  },
  transacaoData: {
    fontSize: 12,
    color: '#7f8c8d'
  },
  transacaoObservacoes: {
    fontSize: 14,
    color: '#7f8c8d',
    marginTop: 8,
    fontStyle: 'italic'
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50
  },
  emptyText: {
    fontSize: 16,
    color: '#7f8c8d',
    marginTop: 10
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)'
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    width: width * 0.9,
    maxHeight: '80%'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef'
  },
  modalTitulo: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50'
  },
  modalBody: {
    padding: 20
  },
  tipoTransacao: {
    flexDirection: 'row',
    marginBottom: 20
  },
  botaoTipo: {
    flex: 1,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
    alignItems: 'center',
    marginHorizontal: 5,
    borderRadius: 8
  },
  textoTipo: {
    fontSize: 16,
    color: '#7f8c8d'
  },
  inputGroup: {
    marginBottom: 15
  },
  inputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15
  },
  inputHalf: {
    width: '48%'
  },
  label: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 5
  },
  input: {
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 8,
    padding: 12,
    fontSize: 16
  },
  inputObservacoes: {
    height: 80,
    textAlignVertical: 'top'
  },
  picker: {
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 8
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#e9ecef'
  },
  botaoCancelar: {
    flex: 1,
    padding: 15,
    marginRight: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
    alignItems: 'center'
  },
  textoBotaoCancelar: {
    fontSize: 16,
    color: '#7f8c8d'
  },
  botaoSalvar: {
    flex: 1,
    padding: 15,
    marginLeft: 10,
    borderRadius: 8,
    backgroundColor: '#27ae60',
    alignItems: 'center'
  },
  textoBotaoSalvar: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold'
  },
  relatorioSection: {
    marginBottom: 25
  },
  relatorioTitulo: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 15,
    textAlign: 'center'
  },
  relatorioItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1'
  },
  relatorioTotal: {
    borderTopWidth: 2,
    borderTopColor: '#2c3e50',
    borderBottomWidth: 0,
    paddingTop: 12,
    marginTop: 8
  },
  relatorioLabel: {
    fontSize: 14,
    color: '#7f8c8d'
  },
  relatorioLabelTotal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50'
  },
  relatorioValor: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2c3e50'
  },
  relatorioValorTotal: {
    fontSize: 18,
    fontWeight: 'bold'
  }
});

export default FinanceiroScreen;