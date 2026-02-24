import React, { useState, useEffect, useCallback } from 'react';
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
import { receitasService, formatarMoeda } from '../services';

const { width } = Dimensions.get('window');

const ReceitasScreen = ({ navigation }) => {
  const [receitas, setReceitas] = useState([]);
  const [receitasFiltradas, setReceitasFiltradas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [receitaSelecionada, setReceitaSelecionada] = useState(null);
  const [ingredientes, setIngredientes] = useState([]);

  // Categorias de receitas
  const categorias = [
    { id: '', nome: 'Todas' },
    { id: 'pratos-principais', nome: 'Pratos Principais' },
    { id: 'sobremesas', nome: 'Sobremesas' },
    { id: 'bebidas', nome: 'Bebidas' },
    { id: 'aperitivos', nome: 'Aperitivos' },
    { id: 'saladas', nome: 'Saladas' },
    { id: 'massas', nome: 'Massas' },
    { id: 'carnes', nome: 'Carnes' },
    { id: 'vegetarianos', nome: 'Vegetarianos' }
  ];

  // Carregar receitas
  const carregarReceitas = useCallback(async () => {
    try {
      setLoading(true);
      const receitasData = await receitasService.getReceitas();
      setReceitas(receitasData);
      setReceitasFiltradas(receitasData);
    } catch (error) {
      console.error('Erro ao carregar receitas:', error);
      Alert.alert('Erro', 'Não foi possível carregar as receitas');
    } finally {
      setLoading(false);
    }
  }, []);

  // Refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await carregarReceitas();
    setRefreshing(false);
  }, [carregarReceitas]);

  // Filtrar receitas
  useEffect(() => {
    let receitasFiltradas = receitas;

    // Filtro por categoria
    if (categoriaFiltro) {
      receitasFiltradas = receitasFiltradas.filter(
        receita => receita.categoria === categoriaFiltro
      );
    }

    // Filtro por texto
    if (searchText) {
      receitasFiltradas = receitasFiltradas.filter(
        receita => receita.nome.toLowerCase().includes(searchText.toLowerCase())
      );
    }

    setReceitasFiltradas(receitasFiltradas);
  }, [receitas, searchText, categoriaFiltro]);

  // Carregar dados iniciais
  useEffect(() => {
    carregarReceitas();
  }, [carregarReceitas]);

  // Abrir modal de detalhes da receita
  const abrirModalReceita = async (receita) => {
    try {
      setReceitaSelecionada(receita);
      const ingredientesData = await precificacaoService.obterIngredientesReceita(receita.id);
      setIngredientes(ingredientesData);
      setModalVisible(true);
    } catch (error) {
      console.error('Erro ao carregar ingredientes:', error);
      Alert.alert('Erro', 'Não foi possível carregar os ingredientes da receita');
    }
  };

  // Formatar preço (usando utilitário do serviço)
  const formatarPreco = (preco) => {
    return formatarMoeda(preco || 0);
  };

  // Formatar tempo
  const formatarTempo = (minutos) => {
    if (minutos < 60) {
      return `${minutos}min`;
    }
    const horas = Math.floor(minutos / 60);
    const mins = minutos % 60;
    return mins > 0 ? `${horas}h ${mins}min` : `${horas}h`;
  };

  // Calcular margem de lucro cor
  const getCorMargem = (margem) => {
    if (margem < 20) return '#e74c3c'; // Vermelho - margem baixa
    if (margem < 40) return '#f39c12'; // Laranja - margem média
    return '#27ae60'; // Verde - margem boa
  };

  // Renderizar item da lista
  const renderReceita = ({ item }) => {
    const corMargem = getCorMargem(item.margemLucro);

    return (
      <TouchableOpacity
        style={styles.receitaCard}
        onPress={() => abrirModalReceita(item)}
        activeOpacity={0.7}
      >
        <View style={styles.receitaHeader}>
          <View style={styles.receitaInfo}>
            <Text style={styles.receitaNome}>{item.nome}</Text>
            <Text style={styles.receitaCategoria}>{item.categoria.replace('-', ' ')}</Text>
            <View style={styles.receitaDetalhes}>
              <View style={styles.detalheItem}>
                <Icon name="schedule" size={14} color="#7f8c8d" />
                <Text style={styles.detalheTexto}>{formatarTempo(item.tempoPreparo)}</Text>
              </View>
              <View style={styles.detalheItem}>
                <Icon name="restaurant" size={14} color="#7f8c8d" />
                <Text style={styles.detalheTexto}>{item.rendimento} porções</Text>
              </View>
            </View>
          </View>
          <View style={styles.precoContainer}>
            <Text style={styles.custoTotal}>Custo: {formatarPreco(item.custoTotal)}</Text>
            <Text style={styles.precoVenda}>Venda: {formatarPreco(item.precoVenda)}</Text>
            <View style={[styles.margemContainer, { backgroundColor: corMargem }]}>
              <Text style={styles.margemTexto}>{item.margemLucro.toFixed(1)}%</Text>
            </View>
          </View>
        </View>
        
        <View style={styles.receitaFooter}>
          <View style={styles.lucroInfo}>
            <Text style={styles.lucroLabel}>Lucro por porção:</Text>
            <Text style={[styles.lucroValor, { color: corMargem }]}>
              {formatarPreco((item.precoVenda - item.custoTotal) / item.rendimento)}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.viewButton}
            onPress={() => abrirModalReceita(item)}
          >
            <Icon name="visibility" size={16} color="#3498db" />
            <Text style={styles.viewButtonText}>Ver Detalhes</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  // Renderizar filtro de categoria
  const renderCategoriaFiltro = () => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.categoriaContainer}
      contentContainerStyle={styles.categoriaContent}
    >
      {categorias.map((categoria) => (
        <TouchableOpacity
          key={categoria.id}
          style={[
            styles.categoriaButton,
            categoriaFiltro === categoria.id && styles.categoriaButtonActive
          ]}
          onPress={() => setCategoriaFiltro(categoria.id)}
        >
          <Text
            style={[
              styles.categoriaButtonText,
              categoriaFiltro === categoria.id && styles.categoriaButtonTextActive
            ]}
          >
            {categoria.nome}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  // Renderizar ingrediente
  const renderIngrediente = ({ item }) => (
    <View style={styles.ingredienteItem}>
      <View style={styles.ingredienteInfo}>
        <Text style={styles.ingredienteNome}>{item.produtoNome}</Text>
        <Text style={styles.ingredienteQuantidade}>
          {item.quantidade} {item.unidade}
        </Text>
      </View>
      <View style={styles.ingredienteCusto}>
        <Text style={styles.custoUnitario}>
          {formatarPreco(item.precoAtual)}/{item.produtoUnidade}
        </Text>
        <Text style={styles.custoTotal}>{formatarPreco(item.custo)}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Fichas Técnicas</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate('CadastrarReceita')}
        >
          <Icon name="add" size={24} color="white" />
        </TouchableOpacity>
      </View>

      {/* Barra de pesquisa */}
      <View style={styles.searchContainer}>
        <Icon name="search" size={20} color="#7f8c8d" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar receitas..."
          value={searchText}
          onChangeText={setSearchText}
          placeholderTextColor="#bdc3c7"
        />
      </View>

      {/* Filtros de categoria */}
      {renderCategoriaFiltro()}

      {/* Lista de receitas */}
      <FlatList
        data={receitasFiltradas}
        renderItem={renderReceita}
        keyExtractor={(item) => item.id}
        style={styles.lista}
        contentContainerStyle={styles.listaContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="restaurant-menu" size={64} color="#bdc3c7" />
            <Text style={styles.emptyText}>Nenhuma receita encontrada</Text>
            <Text style={styles.emptySubtext}>
              {searchText || categoriaFiltro
                ? 'Tente ajustar os filtros'
                : 'Crie suas primeiras fichas técnicas'}
            </Text>
          </View>
        }
      />

      {/* Modal de detalhes da receita */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Ficha Técnica</Text>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={styles.closeButton}
              >
                <Icon name="close" size={24} color="#7f8c8d" />
              </TouchableOpacity>
            </View>

            {receitaSelecionada && (
              <ScrollView style={styles.modalBody}>
                {/* Informações básicas */}
                <View style={styles.receitaModalHeader}>
                  <Text style={styles.receitaModalNome}>{receitaSelecionada.nome}</Text>
                  <Text style={styles.receitaModalCategoria}>
                    {receitaSelecionada.categoria.replace('-', ' ')}
                  </Text>
                </View>

                {/* Métricas */}
                <View style={styles.metricas}>
                  <View style={styles.metricaItem}>
                    <Icon name="schedule" size={20} color="#3498db" />
                    <Text style={styles.metricaLabel}>Tempo</Text>
                    <Text style={styles.metricaValor}>
                      {formatarTempo(receitaSelecionada.tempoPreparo)}
                    </Text>
                  </View>
                  <View style={styles.metricaItem}>
                    <Icon name="restaurant" size={20} color="#e67e22" />
                    <Text style={styles.metricaLabel}>Rendimento</Text>
                    <Text style={styles.metricaValor}>{receitaSelecionada.rendimento}</Text>
                  </View>
                  <View style={styles.metricaItem}>
                    <Icon name="trending-up" size={20} color={getCorMargem(receitaSelecionada.margemLucro)} />
                    <Text style={styles.metricaLabel}>Margem</Text>
                    <Text style={[styles.metricaValor, { color: getCorMargem(receitaSelecionada.margemLucro) }]}>
                      {receitaSelecionada.margemLucro.toFixed(1)}%
                    </Text>
                  </View>
                </View>

                {/* Custos */}
                <View style={styles.custosContainer}>
                  <View style={styles.custoItem}>
                    <Text style={styles.custoLabel}>Custo Total</Text>
                    <Text style={styles.custoValor}>{formatarPreco(receitaSelecionada.custoTotal)}</Text>
                  </View>
                  <View style={styles.custoItem}>
                    <Text style={styles.custoLabel}>Preço de Venda</Text>
                    <Text style={styles.precoVendaValor}>{formatarPreco(receitaSelecionada.precoVenda)}</Text>
                  </View>
                  <View style={styles.custoItem}>
                    <Text style={styles.custoLabel}>Lucro Total</Text>
                    <Text style={[styles.lucroTotalValor, { color: getCorMargem(receitaSelecionada.margemLucro) }]}>
                      {formatarPreco(receitaSelecionada.precoVenda - receitaSelecionada.custoTotal)}
                    </Text>
                  </View>
                </View>

                {/* Ingredientes */}
                <View style={styles.ingredientesSection}>
                  <Text style={styles.sectionTitle}>Ingredientes</Text>
                  <FlatList
                    data={ingredientes}
                    renderItem={renderIngrediente}
                    keyExtractor={(item) => item.id.toString()}
                    scrollEnabled={false}
                  />
                </View>

                {/* Modo de preparo */}
                {receitaSelecionada.modoPreparo && (
                  <View style={styles.modoPreparoSection}>
                    <Text style={styles.sectionTitle}>Modo de Preparo</Text>
                    <Text style={styles.modoPreparo}>{receitaSelecionada.modoPreparo}</Text>
                  </View>
                )}

                {/* Observações */}
                {receitaSelecionada.observacoes && (
                  <View style={styles.observacoesSection}>
                    <Text style={styles.sectionTitle}>Observações</Text>
                    <Text style={styles.observacoes}>{receitaSelecionada.observacoes}</Text>
                  </View>
                )}

                {/* Ações */}
                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.editReceitaButton}
                    onPress={() => {
                      setModalVisible(false);
                      navigation.navigate('EditarReceita', { receita: receitaSelecionada });
                    }}
                  >
                    <Icon name="edit" size={20} color="white" />
                    <Text style={styles.editReceitaButtonText}>Editar Receita</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            )}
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef'
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50'
  },
  addButton: {
    backgroundColor: '#e67e22',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center'
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    marginHorizontal: 20,
    marginVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2
  },
  searchIcon: {
    marginRight: 12
  },
  searchInput: {
    flex: 1,
    height: 48,
    fontSize: 16,
    color: '#2c3e50'
  },
  categoriaContainer: {
    marginBottom: 16
  },
  categoriaContent: {
    paddingHorizontal: 20
  },
  categoriaButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 12,
    backgroundColor: 'white',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  categoriaButtonActive: {
    backgroundColor: '#e67e22',
    borderColor: '#e67e22'
  },
  categoriaButtonText: {
    fontSize: 14,
    color: '#7f8c8d',
    fontWeight: '500'
  },
  categoriaButtonTextActive: {
    color: 'white'
  },
  lista: {
    flex: 1
  },
  listaContent: {
    paddingHorizontal: 20,
    paddingBottom: 20
  },
  receitaCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2
  },
  receitaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12
  },
  receitaInfo: {
    flex: 1
  },
  receitaNome: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 4
  },
  receitaCategoria: {
    fontSize: 14,
    color: '#7f8c8d',
    textTransform: 'capitalize',
    marginBottom: 8
  },
  receitaDetalhes: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  detalheItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16
  },
  detalheTexto: {
    fontSize: 12,
    color: '#7f8c8d',
    marginLeft: 4
  },
  precoContainer: {
    alignItems: 'flex-end'
  },
  custoTotal: {
    fontSize: 12,
    color: '#e74c3c',
    marginBottom: 2
  },
  precoVenda: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#27ae60',
    marginBottom: 4
  },
  margemContainer: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12
  },
  margemTexto: {
    fontSize: 12,
    color: 'white',
    fontWeight: 'bold'
  },
  receitaFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f2f6'
  },
  lucroInfo: {
    flex: 1
  },
  lucroLabel: {
    fontSize: 12,
    color: '#7f8c8d',
    marginBottom: 2
  },
  lucroValor: {
    fontSize: 14,
    fontWeight: 'bold'
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#ecf0f1',
    borderRadius: 16
  },
  viewButtonText: {
    fontSize: 12,
    color: '#3498db',
    fontWeight: '500',
    marginLeft: 4
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#7f8c8d',
    marginTop: 16,
    marginBottom: 8
  },
  emptySubtext: {
    fontSize: 14,
    color: '#95a5a6',
    textAlign: 'center'
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center'
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 16,
    width: width * 0.95,
    maxHeight: '90%'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f2f6'
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50'
  },
  closeButton: {
    padding: 4
  },
  modalBody: {
    flex: 1
  },
  receitaModalHeader: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f2f6'
  },
  receitaModalNome: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 4
  },
  receitaModalCategoria: {
    fontSize: 16,
    color: '#7f8c8d',
    textTransform: 'capitalize'
  },
  metricas: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f2f6'
  },
  metricaItem: {
    alignItems: 'center'
  },
  metricaLabel: {
    fontSize: 12,
    color: '#7f8c8d',
    marginTop: 4,
    marginBottom: 2
  },
  metricaValor: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50'
  },
  custosContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 20,
    backgroundColor: '#f8f9fa',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f2f6'
  },
  custoItem: {
    alignItems: 'center'
  },
  custoLabel: {
    fontSize: 12,
    color: '#7f8c8d',
    marginBottom: 4
  },
  custoValor: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#e74c3c'
  },
  precoVendaValor: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#27ae60'
  },
  lucroTotalValor: {
    fontSize: 16,
    fontWeight: 'bold'
  },
  ingredientesSection: {
    padding: 20
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 16
  },
  ingredienteItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f2f6'
  },
  ingredienteInfo: {
    flex: 1
  },
  ingredienteNome: {
    fontSize: 16,
    fontWeight: '500',
    color: '#2c3e50',
    marginBottom: 2
  },
  ingredienteQuantidade: {
    fontSize: 14,
    color: '#7f8c8d'
  },
  ingredienteCusto: {
    alignItems: 'flex-end'
  },
  custoUnitario: {
    fontSize: 12,
    color: '#95a5a6',
    marginBottom: 2
  },
  modoPreparoSection: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#f1f2f6'
  },
  modoPreparo: {
    fontSize: 14,
    color: '#2c3e50',
    lineHeight: 20
  },
  observacoesSection: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#f1f2f6'
  },
  observacoes: {
    fontSize: 14,
    color: '#7f8c8d',
    lineHeight: 20,
    fontStyle: 'italic'
  },
  modalActions: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#f1f2f6'
  },
  editReceitaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e67e22',
    paddingVertical: 12,
    borderRadius: 8
  },
  editReceitaButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: 'white',
    marginLeft: 8
  }
});

export default ReceitasScreen;