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
import { estoqueService, formatarMoeda } from '../services';

const { width } = Dimensions.get('window');

const EstoqueScreen = ({ navigation }) => {
  const [ingredientes, setIngredientes] = useState([]);
  const [ingredientesFiltrados, setIngredientesFiltrados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMovimentacao, setModalMovimentacao] = useState(false);
  const [ingredienteSelecionado, setIngredienteSelecionado] = useState(null);
  const [alertasEstoque, setAlertasEstoque] = useState([]);
  
  // Estados para adicionar/editar ingrediente
  const [nomeIngrediente, setNomeIngrediente] = useState('');
  const [unidadeMedida, setUnidadeMedida] = useState('kg');
  const [precoUnitario, setPrecoUnitario] = useState('');
  const [quantidadeAtual, setQuantidadeAtual] = useState('');
  const [estoqueMinimo, setEstoqueMinimo] = useState('');
  const [categoria, setCategoria] = useState('outros');
  
  // Estados para movimentação
  const [tipoMovimentacao, setTipoMovimentacao] = useState('entrada');
  const [quantidadeMovimentacao, setQuantidadeMovimentacao] = useState('');
  const [observacaoMovimentacao, setObservacaoMovimentacao] = useState('');

  const unidades = ['kg', 'g', 'l', 'ml', 'unidade', 'pacote', 'caixa'];
  const categorias = [
    { id: 'carnes', nome: 'Carnes' },
    { id: 'vegetais', nome: 'Vegetais' },
    { id: 'frutas', nome: 'Frutas' },
    { id: 'laticinios', nome: 'Laticínios' },
    { id: 'graos', nome: 'Grãos e Cereais' },
    { id: 'temperos', nome: 'Temperos' },
    { id: 'bebidas', nome: 'Bebidas' },
    { id: 'outros', nome: 'Outros' }
  ];

  // Carregar ingredientes
  const carregarIngredientes = useCallback(async () => {
    try {
      setLoading(true);
      const ingredientesData = await estoqueService.getIngredientes();
      setIngredientes(ingredientesData);
      setIngredientesFiltrados(ingredientesData);
      
      // Verificar alertas de estoque baixo
      const alertas = await estoqueService.getAlertasEstoqueBaixo();
      setAlertasEstoque(alertas);
    } catch (error) {
      console.error('Erro ao carregar ingredientes:', error);
      Alert.alert('Erro', 'Não foi possível carregar os ingredientes');
    } finally {
      setLoading(false);
    }
  }, []);

  // Filtrar ingredientes
  const filtrarIngredientes = useCallback((texto) => {
    setSearchText(texto);
    if (!texto.trim()) {
      setIngredientesFiltrados(ingredientes);
      return;
    }
    
    const filtrados = ingredientes.filter(ingrediente =>
      ingrediente.nome.toLowerCase().includes(texto.toLowerCase()) ||
      ingrediente.categoria.toLowerCase().includes(texto.toLowerCase())
    );
    setIngredientesFiltrados(filtrados);
  }, [ingredientes]);

  // Adicionar/Editar ingrediente
  const salvarIngrediente = async () => {
    if (!nomeIngrediente.trim()) {
      Alert.alert('Erro', 'Nome do ingrediente é obrigatório');
      return;
    }
    
    if (!precoUnitario || isNaN(parseFloat(precoUnitario))) {
      Alert.alert('Erro', 'Preço unitário deve ser um número válido');
      return;
    }
    
    if (!quantidadeAtual || isNaN(parseFloat(quantidadeAtual))) {
      Alert.alert('Erro', 'Quantidade atual deve ser um número válido');
      return;
    }

    try {
      const dadosIngrediente = {
        nome: nomeIngrediente.trim(),
        unidadeMedida,
        precoUnitario: parseFloat(precoUnitario),
        quantidadeAtual: parseFloat(quantidadeAtual),
        estoqueMinimo: parseFloat(estoqueMinimo) || 0,
        categoria
      };

      if (ingredienteSelecionado) {
        await estoqueService.updateIngrediente(ingredienteSelecionado.id, dadosIngrediente);
        Alert.alert('Sucesso', 'Ingrediente atualizado com sucesso!');
      } else {
        await estoqueService.addIngrediente(dadosIngrediente);
        Alert.alert('Sucesso', 'Ingrediente adicionado com sucesso!');
      }
      
      limparFormulario();
      setModalVisible(false);
      carregarIngredientes();
    } catch (error) {
      console.error('Erro ao salvar ingrediente:', error);
      Alert.alert('Erro', 'Não foi possível salvar o ingrediente');
    }
  };

  // Registrar movimentação
  const registrarMovimentacao = async () => {
    if (!quantidadeMovimentacao || isNaN(parseFloat(quantidadeMovimentacao))) {
      Alert.alert('Erro', 'Quantidade deve ser um número válido');
      return;
    }

    try {
      await estoqueService.registrarMovimentacao(
        ingredienteSelecionado.id,
        tipoMovimentacao,
        parseFloat(quantidadeMovimentacao),
        observacaoMovimentacao.trim()
      );
      
      Alert.alert('Sucesso', 'Movimentação registrada com sucesso!');
      setModalMovimentacao(false);
      setQuantidadeMovimentacao('');
      setObservacaoMovimentacao('');
      carregarIngredientes();
    } catch (error) {
      console.error('Erro ao registrar movimentação:', error);
      Alert.alert('Erro', 'Não foi possível registrar a movimentação');
    }
  };

  // Excluir ingrediente
  const excluirIngrediente = (ingrediente) => {
    Alert.alert(
      'Confirmar Exclusão',
      `Deseja realmente excluir o ingrediente "${ingrediente.nome}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await estoqueService.deleteIngrediente(ingrediente.id);
              Alert.alert('Sucesso', 'Ingrediente excluído com sucesso!');
              carregarIngredientes();
            } catch (error) {
              console.error('Erro ao excluir ingrediente:', error);
              Alert.alert('Erro', 'Não foi possível excluir o ingrediente');
            }
          }
        }
      ]
    );
  };

  // Limpar formulário
  const limparFormulario = () => {
    setNomeIngrediente('');
    setUnidadeMedida('kg');
    setPrecoUnitario('');
    setQuantidadeAtual('');
    setEstoqueMinimo('');
    setCategoria('outros');
    setIngredienteSelecionado(null);
  };

  // Abrir modal para editar
  const editarIngrediente = (ingrediente) => {
    setIngredienteSelecionado(ingrediente);
    setNomeIngrediente(ingrediente.nome);
    setUnidadeMedida(ingrediente.unidadeMedida);
    setPrecoUnitario(ingrediente.precoUnitario.toString());
    setQuantidadeAtual(ingrediente.quantidadeAtual.toString());
    setEstoqueMinimo(ingrediente.estoqueMinimo?.toString() || '');
    setCategoria(ingrediente.categoria);
    setModalVisible(true);
  };

  // Abrir modal de movimentação
  const abrirMovimentacao = (ingrediente) => {
    setIngredienteSelecionado(ingrediente);
    setModalMovimentacao(true);
  };

  // Obter cor do status do estoque
  const getCorEstoque = (ingrediente) => {
    if (ingrediente.quantidadeAtual <= 0) return '#e74c3c';
    if (ingrediente.quantidadeAtual <= ingrediente.estoqueMinimo) return '#f39c12';
    return '#27ae60';
  };

  // Renderizar item do ingrediente
  const renderIngrediente = ({ item }) => (
    <TouchableOpacity
      style={styles.ingredienteCard}
      onPress={() => editarIngrediente(item)}
    >
      <View style={styles.ingredienteHeader}>
        <Text style={styles.ingredienteNome}>{item.nome}</Text>
        <View style={styles.acoes}>
          <TouchableOpacity
            style={styles.botaoMovimentacao}
            onPress={() => abrirMovimentacao(item)}
          >
            <Icon name="swap-horiz" size={20} color="#3498db" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.botaoExcluir}
            onPress={() => excluirIngrediente(item)}
          >
            <Icon name="delete" size={20} color="#e74c3c" />
          </TouchableOpacity>
        </View>
      </View>
      
      <View style={styles.ingredienteInfo}>
        <Text style={styles.categoria}>{categorias.find(c => c.id === item.categoria)?.nome}</Text>
        <View style={[styles.statusEstoque, { backgroundColor: getCorEstoque(item) }]}>
          <Text style={styles.statusTexto}>
            {item.quantidadeAtual} {item.unidadeMedida}
          </Text>
        </View>
      </View>
      
      <View style={styles.ingredienteDetalhes}>
        <Text style={styles.preco}>{formatarMoeda(item.precoUnitario)}/{item.unidadeMedida}</Text>
        {item.estoqueMinimo > 0 && (
          <Text style={styles.estoqueMinimo}>Mín: {item.estoqueMinimo} {item.unidadeMedida}</Text>
        )}
      </View>
    </TouchableOpacity>
  );

  // Renderizar alerta de estoque
  const renderAlerta = ({ item }) => (
    <View style={styles.alertaCard}>
      <Icon name="warning" size={24} color="#f39c12" />
      <View style={styles.alertaTexto}>
        <Text style={styles.alertaNome}>{item.nome}</Text>
        <Text style={styles.alertaDescricao}>
          Estoque baixo: {item.quantidadeAtual} {item.unidadeMedida}
        </Text>
      </View>
    </View>
  );

  useEffect(() => {
    carregarIngredientes();
  }, [carregarIngredientes]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    carregarIngredientes().finally(() => setRefreshing(false));
  }, [carregarIngredientes]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.titulo}>Controle de Estoque</Text>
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

      {/* Alertas de Estoque */}
      {alertasEstoque.length > 0 && (
        <View style={styles.alertasContainer}>
          <Text style={styles.alertasTitulo}>⚠️ Alertas de Estoque Baixo</Text>
          <FlatList
            data={alertasEstoque}
            renderItem={renderAlerta}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
          />
        </View>
      )}

      {/* Busca */}
      <View style={styles.buscaContainer}>
        <Icon name="search" size={20} color="#7f8c8d" style={styles.buscaIcon} />
        <TextInput
          style={styles.buscaInput}
          placeholder="Buscar ingredientes..."
          value={searchText}
          onChangeText={filtrarIngredientes}
        />
      </View>

      {/* Lista de Ingredientes */}
      <FlatList
        data={ingredientesFiltrados}
        renderItem={renderIngrediente}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={styles.lista}
        showsVerticalScrollIndicator={false}
      />

      {/* Modal Adicionar/Editar Ingrediente */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitulo}>
                {ingredienteSelecionado ? 'Editar Ingrediente' : 'Novo Ingrediente'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Icon name="close" size={24} color="#7f8c8d" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Nome do Ingrediente</Text>
                <TextInput
                  style={styles.input}
                  value={nomeIngrediente}
                  onChangeText={setNomeIngrediente}
                  placeholder="Ex: Tomate"
                />
              </View>

              <View style={styles.inputRow}>
                <View style={styles.inputHalf}>
                  <Text style={styles.label}>Unidade</Text>
                  <View style={styles.picker}>
                    {/* Implementar picker ou dropdown */}
                    <TextInput
                      style={styles.input}
                      value={unidadeMedida}
                      onChangeText={setUnidadeMedida}
                      placeholder="kg"
                    />
                  </View>
                </View>
                <View style={styles.inputHalf}>
                  <Text style={styles.label}>Categoria</Text>
                  <TextInput
                    style={styles.input}
                    value={categoria}
                    onChangeText={setCategoria}
                    placeholder="outros"
                  />
                </View>
              </View>

              <View style={styles.inputRow}>
                <View style={styles.inputHalf}>
                  <Text style={styles.label}>Preço Unitário</Text>
                  <TextInput
                    style={styles.input}
                    value={precoUnitario}
                    onChangeText={setPrecoUnitario}
                    placeholder="0,00"
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.inputHalf}>
                  <Text style={styles.label}>Quantidade Atual</Text>
                  <TextInput
                    style={styles.input}
                    value={quantidadeAtual}
                    onChangeText={setQuantidadeAtual}
                    placeholder="0"
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Estoque Mínimo</Text>
                <TextInput
                  style={styles.input}
                  value={estoqueMinimo}
                  onChangeText={setEstoqueMinimo}
                  placeholder="0"
                  keyboardType="numeric"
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
                onPress={salvarIngrediente}
              >
                <Text style={styles.textoBotaoSalvar}>Salvar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Movimentação */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalMovimentacao}
        onRequestClose={() => setModalMovimentacao(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitulo}>Movimentação de Estoque</Text>
              <TouchableOpacity onPress={() => setModalMovimentacao(false)}>
                <Icon name="close" size={24} color="#7f8c8d" />
              </TouchableOpacity>
            </View>

            {ingredienteSelecionado && (
              <View style={styles.modalBody}>
                <Text style={styles.ingredienteMovimentacao}>
                  {ingredienteSelecionado.nome}
                </Text>
                <Text style={styles.estoqueAtual}>
                  Estoque atual: {ingredienteSelecionado.quantidadeAtual} {ingredienteSelecionado.unidadeMedida}
                </Text>

                <View style={styles.tipoMovimentacao}>
                  <TouchableOpacity
                    style={[
                      styles.botaoTipo,
                      tipoMovimentacao === 'entrada' && styles.botaoTipoAtivo
                    ]}
                    onPress={() => setTipoMovimentacao('entrada')}
                  >
                    <Text style={[
                      styles.textoTipo,
                      tipoMovimentacao === 'entrada' && styles.textoTipoAtivo
                    ]}>Entrada</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.botaoTipo,
                      tipoMovimentacao === 'saida' && styles.botaoTipoAtivo
                    ]}
                    onPress={() => setTipoMovimentacao('saida')}
                  >
                    <Text style={[
                      styles.textoTipo,
                      tipoMovimentacao === 'saida' && styles.textoTipoAtivo
                    ]}>Saída</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Quantidade</Text>
                  <TextInput
                    style={styles.input}
                    value={quantidadeMovimentacao}
                    onChangeText={setQuantidadeMovimentacao}
                    placeholder="0"
                    keyboardType="numeric"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Observação (opcional)</Text>
                  <TextInput
                    style={[styles.input, styles.inputObservacao]}
                    value={observacaoMovimentacao}
                    onChangeText={setObservacaoMovimentacao}
                    placeholder="Motivo da movimentação..."
                    multiline
                    numberOfLines={3}
                  />
                </View>
              </View>
            )}

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.botaoCancelar}
                onPress={() => setModalMovimentacao(false)}
              >
                <Text style={styles.textoBotaoCancelar}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.botaoSalvar}
                onPress={registrarMovimentacao}
              >
                <Text style={styles.textoBotaoSalvar}>Registrar</Text>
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
  botaoAdicionar: {
    backgroundColor: '#27ae60',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center'
  },
  alertasContainer: {
    backgroundColor: '#fff3cd',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef'
  },
  alertasTitulo: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#856404',
    marginBottom: 10
  },
  alertaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 10,
    marginRight: 10,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#f39c12'
  },
  alertaTexto: {
    marginLeft: 10
  },
  alertaNome: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2c3e50'
  },
  alertaDescricao: {
    fontSize: 12,
    color: '#7f8c8d'
  },
  buscaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    margin: 15,
    paddingHorizontal: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  buscaIcon: {
    marginRight: 10
  },
  buscaInput: {
    flex: 1,
    height: 50,
    fontSize: 16
  },
  lista: {
    padding: 15
  },
  ingredienteCard: {
    backgroundColor: '#fff',
    padding: 15,
    marginBottom: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  ingredienteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  ingredienteNome: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    flex: 1
  },
  acoes: {
    flexDirection: 'row'
  },
  botaoMovimentacao: {
    padding: 8,
    marginLeft: 5
  },
  botaoExcluir: {
    padding: 8,
    marginLeft: 5
  },
  ingredienteInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  categoria: {
    fontSize: 14,
    color: '#7f8c8d',
    backgroundColor: '#ecf0f1',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12
  },
  statusEstoque: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15
  },
  statusTexto: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold'
  },
  ingredienteDetalhes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  preco: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#27ae60'
  },
  estoqueMinimo: {
    fontSize: 12,
    color: '#7f8c8d'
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
  inputObservacao: {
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
  ingredienteMovimentacao: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: 5
  },
  estoqueAtual: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
    marginBottom: 20
  },
  tipoMovimentacao: {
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
  botaoTipoAtivo: {
    backgroundColor: '#3498db',
    borderColor: '#3498db'
  },
  textoTipo: {
    fontSize: 16,
    color: '#7f8c8d'
  },
  textoTipoAtivo: {
    color: '#fff',
    fontWeight: 'bold'
  }
});

export default EstoqueScreen;