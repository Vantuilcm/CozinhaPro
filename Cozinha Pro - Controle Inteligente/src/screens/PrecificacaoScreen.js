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
import { precificacaoService, formatarMoeda, formatarPorcentagem } from '../services';

const { width } = Dimensions.get('window');

const PrecificacaoScreen = ({ navigation }) => {
  const [produtos, setProdutos] = useState([]);
  const [produtosFiltrados, setProdutosFiltrados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [produtoSelecionado, setProdutoSelecionado] = useState(null);
  const [novoPreco, setNovoPreco] = useState('');
  const [observacao, setObservacao] = useState('');

  // Categorias disponíveis
  const categorias = [
    { id: '', nome: 'Todas' },
    { id: 'carnes', nome: 'Carnes' },
    { id: 'vegetais', nome: 'Vegetais' },
    { id: 'temperos', nome: 'Temperos' },
    { id: 'óleos', nome: 'Óleos' },
    { id: 'grãos', nome: 'Grãos' },
    { id: 'laticínios', nome: 'Laticínios' },
    { id: 'outros', nome: 'Outros' }
  ];

  // Carregar produtos
  const carregarProdutos = useCallback(async () => {
    try {
      setLoading(true);
      const produtosData = await precificacaoService.listarProdutos();
      setProdutos(produtosData);
      setProdutosFiltrados(produtosData);
    } catch (error) {
      console.error('Erro ao carregar produtos:', error);
      Alert.alert('Erro', 'Não foi possível carregar os produtos');
    } finally {
      setLoading(false);
    }
  }, []);

  // Refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await carregarProdutos();
    setRefreshing(false);
  }, [carregarProdutos]);

  // Filtrar produtos
  useEffect(() => {
    let produtosFiltrados = produtos;

    // Filtro por categoria
    if (categoriaFiltro) {
      produtosFiltrados = produtosFiltrados.filter(
        produto => produto.categoria === categoriaFiltro
      );
    }

    // Filtro por texto
    if (searchText) {
      produtosFiltrados = produtosFiltrados.filter(
        produto => produto.nome.toLowerCase().includes(searchText.toLowerCase())
      );
    }

    setProdutosFiltrados(produtosFiltrados);
  }, [produtos, searchText, categoriaFiltro]);

  // Carregar dados iniciais
  useEffect(() => {
    carregarProdutos();
  }, [carregarProdutos]);

  // Abrir modal de edição de preço
  const abrirModalPreco = (produto) => {
    setProdutoSelecionado(produto);
    setNovoPreco(produto.precoAtual.toString());
    setObservacao('');
    setModalVisible(true);
  };

  // Atualizar preço
  const atualizarPreco = async () => {
    try {
      if (!novoPreco || isNaN(parseFloat(novoPreco))) {
        Alert.alert('Erro', 'Digite um preço válido');
        return;
      }

      const preco = parseFloat(novoPreco);
      const resultado = await precificacaoService.atualizarPreco(
        produtoSelecionado.id,
        preco,
        null,
        observacao
      );

      if (resultado.alerta) {
        Alert.alert(
          'Alerta de Variação',
          `O preço do produto "${resultado.alerta.produto}" teve uma variação de ${resultado.alerta.variacao}%\n\nPreço anterior: R$ ${resultado.alerta.precoAnterior.toFixed(2)}\nNovo preço: R$ ${resultado.alerta.precoNovo.toFixed(2)}`,
          [{ text: 'OK' }]
        );
      }

      setModalVisible(false);
      await carregarProdutos();
      Alert.alert('Sucesso', 'Preço atualizado com sucesso!');
    } catch (error) {
      console.error('Erro ao atualizar preço:', error);
      Alert.alert('Erro', 'Não foi possível atualizar o preço');
    }
  };

  // Formatar preço
  const formatarPreco = (preco) => {
    return `R$ ${preco.toFixed(2).replace('.', ',')}`;
  };

  // Calcular variação de preço
  const calcularVariacao = (produto) => {
    if (produto.precoMinimo === 0) return null;
    const variacao = ((produto.precoAtual - produto.precoMinimo) / produto.precoMinimo) * 100;
    return variacao;
  };

  // Renderizar item da lista
  const renderProduto = ({ item }) => {
    const variacao = calcularVariacao(item);
    const corVariacao = variacao > 10 ? '#e74c3c' : variacao < -10 ? '#27ae60' : '#f39c12';

    return (
      <TouchableOpacity
        style={styles.produtoCard}
        onPress={() => abrirModalPreco(item)}
        activeOpacity={0.7}
      >
        <View style={styles.produtoHeader}>
          <View style={styles.produtoInfo}>
            <Text style={styles.produtoNome}>{item.nome}</Text>
            <Text style={styles.produtoCategoria}>{item.categoria}</Text>
            <Text style={styles.produtoUnidade}>{item.unidadeMedida}</Text>
          </View>
          <View style={styles.precoContainer}>
            <Text style={styles.precoAtual}>{formatarPreco(item.precoAtual)}</Text>
            {variacao !== null && (
              <View style={[styles.variacaoContainer, { backgroundColor: corVariacao }]}>
                <Icon
                  name={variacao > 0 ? 'trending-up' : 'trending-down'}
                  size={12}
                  color="white"
                />
                <Text style={styles.variacaoTexto}>
                  {Math.abs(variacao).toFixed(1)}%
                </Text>
              </View>
            )}
          </View>
        </View>
        
        <View style={styles.produtoFooter}>
          <View style={styles.precoRange}>
            <Text style={styles.precoLabel}>Min: {formatarPreco(item.precoMinimo)}</Text>
            <Text style={styles.precoLabel}>Máx: {formatarPreco(item.precoMaximo)}</Text>
          </View>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => abrirModalPreco(item)}
          >
            <Icon name="edit" size={16} color="#3498db" />
            <Text style={styles.editButtonText}>Editar</Text>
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

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Precificação</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate('CadastrarProduto')}
        >
          <Icon name="add" size={24} color="white" />
        </TouchableOpacity>
      </View>

      {/* Barra de pesquisa */}
      <View style={styles.searchContainer}>
        <Icon name="search" size={20} color="#7f8c8d" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar produtos..."
          value={searchText}
          onChangeText={setSearchText}
          placeholderTextColor="#bdc3c7"
        />
      </View>

      {/* Filtros de categoria */}
      {renderCategoriaFiltro()}

      {/* Lista de produtos */}
      <FlatList
        data={produtosFiltrados}
        renderItem={renderProduto}
        keyExtractor={(item) => item.id}
        style={styles.lista}
        contentContainerStyle={styles.listaContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="inventory" size={64} color="#bdc3c7" />
            <Text style={styles.emptyText}>Nenhum produto encontrado</Text>
            <Text style={styles.emptySubtext}>
              {searchText || categoriaFiltro
                ? 'Tente ajustar os filtros'
                : 'Adicione produtos para começar'}
            </Text>
          </View>
        }
      />

      {/* Modal de edição de preço */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Atualizar Preço</Text>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={styles.closeButton}
              >
                <Icon name="close" size={24} color="#7f8c8d" />
              </TouchableOpacity>
            </View>

            {produtoSelecionado && (
              <View style={styles.modalBody}>
                <Text style={styles.produtoModalNome}>{produtoSelecionado.nome}</Text>
                <Text style={styles.produtoModalInfo}>
                  Preço atual: {formatarPreco(produtoSelecionado.precoAtual)}
                </Text>

                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>Novo Preço (R$)</Text>
                  <TextInput
                    style={styles.priceInput}
                    value={novoPreco}
                    onChangeText={setNovoPreco}
                    keyboardType="numeric"
                    placeholder="0,00"
                    placeholderTextColor="#bdc3c7"
                  />
                </View>

                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>Observação (opcional)</Text>
                  <TextInput
                    style={styles.observacaoInput}
                    value={observacao}
                    onChangeText={setObservacao}
                    placeholder="Motivo da alteração..."
                    placeholderTextColor="#bdc3c7"
                    multiline
                    numberOfLines={3}
                  />
                </View>

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={() => setModalVisible(false)}
                  >
                    <Text style={styles.cancelButtonText}>Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.saveButton}
                    onPress={atualizarPreco}
                  >
                    <Text style={styles.saveButtonText}>Salvar</Text>
                  </TouchableOpacity>
                </View>
              </View>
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
    backgroundColor: '#3498db',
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
    backgroundColor: '#3498db',
    borderColor: '#3498db'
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
  produtoCard: {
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
  produtoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12
  },
  produtoInfo: {
    flex: 1
  },
  produtoNome: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 4
  },
  produtoCategoria: {
    fontSize: 14,
    color: '#7f8c8d',
    textTransform: 'capitalize',
    marginBottom: 2
  },
  produtoUnidade: {
    fontSize: 12,
    color: '#95a5a6'
  },
  precoContainer: {
    alignItems: 'flex-end'
  },
  precoAtual: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#27ae60',
    marginBottom: 4
  },
  variacaoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10
  },
  variacaoTexto: {
    fontSize: 10,
    color: 'white',
    fontWeight: 'bold',
    marginLeft: 2
  },
  produtoFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f2f6'
  },
  precoRange: {
    flex: 1
  },
  precoLabel: {
    fontSize: 12,
    color: '#7f8c8d',
    marginBottom: 2
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#ecf0f1',
    borderRadius: 16
  },
  editButtonText: {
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
    width: width * 0.9,
    maxHeight: '80%'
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
    padding: 20
  },
  produtoModalNome: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8
  },
  produtoModalInfo: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 24
  },
  inputContainer: {
    marginBottom: 20
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2c3e50',
    marginBottom: 8
  },
  priceInput: {
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#2c3e50',
    backgroundColor: '#f8f9fa'
  },
  observacaoInput: {
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: '#2c3e50',
    backgroundColor: '#f8f9fa',
    textAlignVertical: 'top'
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    marginRight: 8,
    backgroundColor: '#ecf0f1',
    borderRadius: 8,
    alignItems: 'center'
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#7f8c8d'
  },
  saveButton: {
    flex: 1,
    paddingVertical: 12,
    marginLeft: 8,
    backgroundColor: '#3498db',
    borderRadius: 8,
    alignItems: 'center'
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: 'white'
  }
});

export default PrecificacaoScreen;