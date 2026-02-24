import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  TextInput,
  Modal,
  Dimensions,
  Switch,
} from 'react-native';
import {
  VictoryChart,
  VictoryLine,
  VictoryArea,
  VictoryAxis,
  VictoryTheme,
  VictoryScatter,
} from 'victory-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Picker } from '@react-native-picker/picker';
import PrecificacaoService from '../services/PrecificacaoService';

const { width } = Dimensions.get('window');
const chartWidth = width - 40;

const HistoricoPrecoScreen = ({ navigation, route }) => {
  const { produtoId, produtoNome } = route.params || {};
  
  const [historico, setHistorico] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [produtoSelecionado, setProdutoSelecionado] = useState(produtoId || '');
  const [loading, setLoading] = useState(false);
  const [modalFiltros, setModalFiltros] = useState(false);
  const [filtros, setFiltros] = useState({
    periodo: '30', // dias
    ordenacao: 'data_desc',
    mostrarGrafico: true,
  });
  const [dadosGrafico, setDadosGrafico] = useState([]);
  const [estatisticas, setEstatisticas] = useState({
    precoAtual: 0,
    precoMinimo: 0,
    precoMaximo: 0,
    variacaoTotal: 0,
    totalAlteracoes: 0,
  });

  useEffect(() => {
    carregarProdutos();
  }, []);

  useEffect(() => {
    if (produtoSelecionado) {
      carregarHistorico();
    }
  }, [produtoSelecionado, filtros]);

  const carregarProdutos = async () => {
    try {
      const produtosList = await PrecificacaoService.listarProdutos();
      setProdutos(produtosList);
      
      if (!produtoSelecionado && produtosList.length > 0) {
        setProdutoSelecionado(produtosList[0].id);
      }
    } catch (error) {
      console.error('Erro ao carregar produtos:', error);
    }
  };

  const carregarHistorico = async () => {
    if (!produtoSelecionado) return;
    
    setLoading(true);
    try {
      // Buscar histórico do produto
      const historicoData = await PrecificacaoService.obterHistoricoPrecos(
        produtoSelecionado,
        parseInt(filtros.periodo)
      );
      
      // Ordenar conforme filtro
      let historicoOrdenado = [...historicoData];
      if (filtros.ordenacao === 'data_desc') {
        historicoOrdenado.sort((a, b) => new Date(b.data) - new Date(a.data));
      } else if (filtros.ordenacao === 'data_asc') {
        historicoOrdenado.sort((a, b) => new Date(a.data) - new Date(b.data));
      } else if (filtros.ordenacao === 'preco_desc') {
        historicoOrdenado.sort((a, b) => b.precoNovo - a.precoNovo);
      } else if (filtros.ordenacao === 'preco_asc') {
        historicoOrdenado.sort((a, b) => a.precoNovo - b.precoNovo);
      }
      
      setHistorico(historicoOrdenado);
      
      // Preparar dados para o gráfico
      const dadosChart = historicoOrdenado.map((item, index) => ({
        x: index + 1,
        y: item.precoNovo,
        label: new Date(item.data).toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
        }),
        data: item.data,
        preco: item.precoNovo,
      }));
      
      setDadosGrafico(dadosChart);
      
      // Calcular estatísticas
      if (historicoOrdenado.length > 0) {
        const precos = historicoOrdenado.map(h => h.precoNovo);
        const precoAtual = precos[0]; // Mais recente
        const precoMinimo = Math.min(...precos);
        const precoMaximo = Math.max(...precos);
        const precoInicial = precos[precos.length - 1]; // Mais antigo
        const variacaoTotal = ((precoAtual - precoInicial) / precoInicial) * 100;
        
        setEstatisticas({
          precoAtual,
          precoMinimo,
          precoMaximo,
          variacaoTotal,
          totalAlteracoes: historicoOrdenado.length,
        });
      }
    } catch (error) {
      console.error('Erro ao carregar histórico:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatarData = (dataString) => {
    const data = new Date(dataString);
    return data.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatarMoeda = (valor) => {
    return valor.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  };

  const calcularVariacao = (precoAnterior, precoNovo) => {
    if (precoAnterior === 0) return 0;
    return ((precoNovo - precoAnterior) / precoAnterior) * 100;
  };

  const renderHistoricoItem = ({ item, index }) => {
    const variacao = calcularVariacao(item.precoAnterior, item.precoNovo);
    const corVariacao = variacao > 0 ? '#e74c3c' : variacao < 0 ? '#27ae60' : '#95a5a6';
    const iconeVariacao = variacao > 0 ? 'trending-up' : variacao < 0 ? 'trending-down' : 'trending-flat';
    
    return (
      <View style={styles.historicoItem}>
        <View style={styles.historicoHeader}>
          <View style={styles.historicoData}>
            <Icon name="schedule" size={16} color="#7f8c8d" />
            <Text style={styles.historicoDataText}>
              {formatarData(item.data)}
            </Text>
          </View>
          <View style={[styles.variacaoContainer, { backgroundColor: corVariacao + '20' }]}>
            <Icon name={iconeVariacao} size={16} color={corVariacao} />
            <Text style={[styles.variacaoText, { color: corVariacao }]}>
              {variacao > 0 ? '+' : ''}{variacao.toFixed(1)}%
            </Text>
          </View>
        </View>
        
        <View style={styles.historicoPrecos}>
          <View style={styles.precoContainer}>
            <Text style={styles.precoLabel}>Preço Anterior</Text>
            <Text style={styles.precoAnterior}>
              {formatarMoeda(item.precoAnterior)}
            </Text>
          </View>
          
          <Icon name="arrow-forward" size={20} color="#bdc3c7" style={styles.setaPreco} />
          
          <View style={styles.precoContainer}>
            <Text style={styles.precoLabel}>Preço Novo</Text>
            <Text style={[styles.precoNovo, { color: corVariacao }]}>
              {formatarMoeda(item.precoNovo)}
            </Text>
          </View>
        </View>
        
        {item.fornecedorNome && (
          <View style={styles.fornecedorContainer}>
            <Icon name="store" size={14} color="#7f8c8d" />
            <Text style={styles.fornecedorText}>{item.fornecedorNome}</Text>
          </View>
        )}
        
        {item.observacao && (
          <View style={styles.observacaoContainer}>
            <Icon name="note" size={14} color="#7f8c8d" />
            <Text style={styles.observacaoText}>{item.observacao}</Text>
          </View>
        )}
      </View>
    );
  };

  const renderEstatisticaCard = (titulo, valor, icone, cor, isPercentual = false, isMoeda = false) => (
    <View style={[styles.estatisticaCard, { borderLeftColor: cor }]}>
      <View style={styles.estatisticaHeader}>
        <Icon name={icone} size={20} color={cor} />
        <Text style={styles.estatisticaTitulo}>{titulo}</Text>
      </View>
      <Text style={[styles.estatisticaValor, { color: cor }]}>
        {isMoeda ? formatarMoeda(valor) : 
         isPercentual ? `${valor > 0 ? '+' : ''}${valor.toFixed(1)}%` : 
         valor}
      </Text>
    </View>
  );

  const produtoAtual = produtos.find(p => p.id === produtoSelecionado);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Histórico de Preços</Text>
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => setModalFiltros(true)}
        >
          <Icon name="filter-list" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={carregarHistorico} />
        }
      >
        {/* Seletor de Produto */}
        <View style={styles.seletorContainer}>
          <Text style={styles.seletorLabel}>Produto:</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={produtoSelecionado}
              onValueChange={(value) => setProdutoSelecionado(value)}
              style={styles.picker}
            >
              <Picker.Item label="Selecione um produto" value="" />
              {produtos.map((produto) => (
                <Picker.Item
                  key={produto.id}
                  label={`${produto.nome} - ${formatarMoeda(produto.precoAtual)}`}
                  value={produto.id}
                />
              ))}
            </Picker>
          </View>
        </View>

        {produtoSelecionado && (
          <>
            {/* Estatísticas */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Estatísticas do Período</Text>
              <View style={styles.estatisticasGrid}>
                {renderEstatisticaCard(
                  'Preço Atual',
                  estatisticas.precoAtual,
                  'attach-money',
                  '#3498db',
                  false,
                  true
                )}
                {renderEstatisticaCard(
                  'Menor Preço',
                  estatisticas.precoMinimo,
                  'trending-down',
                  '#27ae60',
                  false,
                  true
                )}
                {renderEstatisticaCard(
                  'Maior Preço',
                  estatisticas.precoMaximo,
                  'trending-up',
                  '#e74c3c',
                  false,
                  true
                )}
                {renderEstatisticaCard(
                  'Variação Total',
                  estatisticas.variacaoTotal,
                  'show-chart',
                  estatisticas.variacaoTotal >= 0 ? '#e74c3c' : '#27ae60',
                  true
                )}
              </View>
            </View>

            {/* Gráfico */}
            {filtros.mostrarGrafico && dadosGrafico.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Evolução dos Preços</Text>
                <View style={styles.chartContainer}>
                  <VictoryChart
                    theme={VictoryTheme.material}
                    width={chartWidth}
                    height={200}
                    padding={{ left: 80, top: 20, right: 40, bottom: 40 }}
                  >
                    <VictoryAxis dependentAxis tickFormat={(t) => `R$ ${t.toFixed(2)}`} />
                    <VictoryAxis tickFormat={() => ''} />
                    <VictoryArea
                      data={dadosGrafico}
                      style={{
                        data: { fill: '#3498db', fillOpacity: 0.3, stroke: '#3498db', strokeWidth: 2 },
                      }}
                      animate={{
                        duration: 1000,
                        onLoad: { duration: 500 },
                      }}
                    />
                    <VictoryLine
                      data={dadosGrafico}
                      style={{
                        data: { stroke: '#3498db', strokeWidth: 3 },
                      }}
                      animate={{
                        duration: 1000,
                        onLoad: { duration: 500 },
                      }}
                    />
                    <VictoryScatter
                      data={dadosGrafico}
                      size={4}
                      style={{
                        data: { fill: '#2980b9' },
                      }}
                    />
                  </VictoryChart>
                </View>
              </View>
            )}

            {/* Lista do Histórico */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Histórico de Alterações</Text>
                <Text style={styles.totalItens}>
                  {historico.length} {historico.length === 1 ? 'alteração' : 'alterações'}
                </Text>
              </View>
              
              {historico.length > 0 ? (
                <FlatList
                  data={historico}
                  renderItem={renderHistoricoItem}
                  keyExtractor={(item, index) => index.toString()}
                  scrollEnabled={false}
                  showsVerticalScrollIndicator={false}
                />
              ) : (
                <View style={styles.emptyContainer}>
                  <Icon name="history" size={48} color="#bdc3c7" />
                  <Text style={styles.emptyText}>Nenhum histórico encontrado</Text>
                  <Text style={styles.emptySubtext}>
                    As alterações de preço aparecerão aqui
                  </Text>
                </View>
              )}
            </View>
          </>
        )}

        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Modal de Filtros */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalFiltros}
        onRequestClose={() => setModalFiltros(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filtros</Text>
              <TouchableOpacity onPress={() => setModalFiltros(false)}>
                <Icon name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalForm}>
              <Text style={styles.filterLabel}>Período:</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={filtros.periodo}
                  onValueChange={(value) => setFiltros({ ...filtros, periodo: value })}
                  style={styles.picker}
                >
                  <Picker.Item label="Últimos 7 dias" value="7" />
                  <Picker.Item label="Últimos 30 dias" value="30" />
                  <Picker.Item label="Últimos 90 dias" value="90" />
                  <Picker.Item label="Últimos 180 dias" value="180" />
                  <Picker.Item label="Último ano" value="365" />
                </Picker>
              </View>

              <Text style={styles.filterLabel}>Ordenação:</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={filtros.ordenacao}
                  onValueChange={(value) => setFiltros({ ...filtros, ordenacao: value })}
                  style={styles.picker}
                >
                  <Picker.Item label="Data (mais recente)" value="data_desc" />
                  <Picker.Item label="Data (mais antigo)" value="data_asc" />
                  <Picker.Item label="Preço (maior)" value="preco_desc" />
                  <Picker.Item label="Preço (menor)" value="preco_asc" />
                </Picker>
              </View>

              <View style={styles.switchContainer}>
                <Text style={styles.filterLabel}>Mostrar Gráfico:</Text>
                <Switch
                  value={filtros.mostrarGrafico}
                  onValueChange={(value) => setFiltros({ ...filtros, mostrarGrafico: value })}
                  trackColor={{ false: '#ddd', true: '#3498db' }}
                  thumbColor={filtros.mostrarGrafico ? '#fff' : '#f4f3f4'}
                />
              </View>
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setModalFiltros(false)}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.modalConfirmButton}
                onPress={() => {
                  setModalFiltros(false);
                  carregarHistorico();
                }}
              >
                <Text style={styles.modalConfirmText}>Aplicar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#9b59b6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 40,
    paddingBottom: 15,
    paddingHorizontal: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  filterButton: {
    padding: 5,
  },
  content: {
    flex: 1,
  },
  seletorContainer: {
    backgroundColor: '#fff',
    margin: 10,
    borderRadius: 12,
    padding: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  seletorLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 10,
  },
  pickerContainer: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    overflow: 'hidden',
  },
  picker: {
    height: 50,
  },
  section: {
    backgroundColor: '#fff',
    margin: 10,
    borderRadius: 12,
    padding: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  totalItens: {
    fontSize: 12,
    color: '#7f8c8d',
  },
  estatisticasGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  estatisticaCard: {
    width: '48%',
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    borderLeftWidth: 4,
  },
  estatisticaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  estatisticaTitulo: {
    fontSize: 12,
    color: '#7f8c8d',
    marginLeft: 8,
    flex: 1,
  },
  estatisticaValor: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  chartContainer: {
    alignItems: 'center',
    backgroundColor: '#fafafa',
    borderRadius: 8,
    padding: 10,
  },
  historicoItem: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#3498db',
  },
  historicoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  historicoData: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  historicoDataText: {
    fontSize: 12,
    color: '#7f8c8d',
    marginLeft: 5,
  },
  variacaoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  variacaoText: {
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  historicoPrecos: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  precoContainer: {
    flex: 1,
    alignItems: 'center',
  },
  precoLabel: {
    fontSize: 10,
    color: '#7f8c8d',
    marginBottom: 4,
  },
  precoAnterior: {
    fontSize: 14,
    color: '#95a5a6',
    textDecorationLine: 'line-through',
  },
  precoNovo: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  setaPreco: {
    marginHorizontal: 10,
  },
  fornecedorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  fornecedorText: {
    fontSize: 12,
    color: '#7f8c8d',
    marginLeft: 5,
  },
  observacaoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  observacaoText: {
    fontSize: 12,
    color: '#7f8c8d',
    marginLeft: 5,
    flex: 1,
    fontStyle: 'italic',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#7f8c8d',
    marginTop: 10,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#bdc3c7',
    marginTop: 5,
    textAlign: 'center',
  },
  bottomSpacing: {
    height: 20,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    width: '90%',
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  modalForm: {
    marginBottom: 20,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
    marginTop: 15,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 15,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalCancelButton: {
    flex: 1,
    backgroundColor: '#95a5a6',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginRight: 10,
  },
  modalCancelText: {
    color: '#fff',
    fontWeight: '600',
  },
  modalConfirmButton: {
    flex: 1,
    backgroundColor: '#3498db',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalConfirmText: {
    color: '#fff',
    fontWeight: '600',
  },
});

export default HistoricoPrecoScreen;