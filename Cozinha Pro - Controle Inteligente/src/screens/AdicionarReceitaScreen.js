import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  FlatList,
  Modal,
  Dimensions
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { receitasService, formatarMoeda, CATEGORIAS_RECEITA, UNIDADES_MEDIDA } from '../services';

const { width } = Dimensions.get('window');

const AdicionarReceitaScreen = ({ navigation, route }) => {
  const receitaParaEditar = route?.params?.receita;
  const isEdicao = !!receitaParaEditar;

  // Estados principais
  const [loading, setLoading] = useState(false);
  const [receita, setReceita] = useState({
    nome: '',
    categoria: '',
    tempoPreparo: '',
    rendimento: '',
    modoPreparo: '',
    observacoes: '',
    ingredientes: []
  });

  // Estados para ingredientes
  const [ingredientesDisponiveis, setIngredientesDisponiveis] = useState([]);
  const [modalIngrediente, setModalIngrediente] = useState(false);
  const [ingredienteSelecionado, setIngredienteSelecionado] = useState(null);
  const [quantidadeIngrediente, setQuantidadeIngrediente] = useState('');
  const [unidadeIngrediente, setUnidadeIngrediente] = useState('');

  // Estados para cálculos
  const [custoTotal, setCustoTotal] = useState(0);
  const [custoPorPorcao, setCustoPorPorcao] = useState(0);
  const [informacoesNutricionais, setInformacoesNutricionais] = useState(null);

  // Carregar dados iniciais
  useEffect(() => {
    carregarIngredientes();
    if (isEdicao) {
      preencherDadosEdicao();
    }
  }, []);

  // Recalcular custos quando ingredientes ou rendimento mudam
  useEffect(() => {
    if (receita.ingredientes.length > 0 && receita.rendimento) {
      calcularCustos();
    }
  }, [receita.ingredientes, receita.rendimento]);

  const carregarIngredientes = async () => {
    try {
      const ingredientes = await receitasService.getIngredientes();
      setIngredientesDisponiveis(ingredientes);
    } catch (error) {
      console.error('Erro ao carregar ingredientes:', error);
      Alert.alert('Erro', 'Não foi possível carregar os ingredientes');
    }
  };

  const preencherDadosEdicao = () => {
    setReceita({
      ...receitaParaEditar,
      tempoPreparo: receitaParaEditar.tempoPreparo.toString(),
      rendimento: receitaParaEditar.rendimento.toString()
    });
  };

  const calcularCustos = async () => {
    try {
      if (receita.ingredientes.length === 0 || !receita.rendimento) {
        setCustoTotal(0);
        setCustoPorPorcao(0);
        return;
      }

      const custoCalculado = await receitasService.calcularCustoReceita(receita.ingredientes);
      const custoPorPorcaoCalculado = await receitasService.calcularCustoPorPorcao(
        receita.ingredientes,
        parseInt(receita.rendimento)
      );

      setCustoTotal(custoCalculado);
      setCustoPorPorcao(custoPorPorcaoCalculado);

      // Calcular informações nutricionais
      if (receita.rendimento) {
        const nutricao = await receitasService.calcularNutricaoPorPorcao(
          receita.ingredientes,
          parseInt(receita.rendimento)
        );
        setInformacoesNutricionais(nutricao);
      }
    } catch (error) {
      console.error('Erro ao calcular custos:', error);
    }
  };

  const adicionarIngrediente = () => {
    if (!ingredienteSelecionado || !quantidadeIngrediente || !unidadeIngrediente) {
      Alert.alert('Atenção', 'Preencha todos os campos do ingrediente');
      return;
    }

    const novoIngrediente = {
      id: ingredienteSelecionado.id,
      nome: ingredienteSelecionado.nome,
      quantidade: parseFloat(quantidadeIngrediente),
      unidade: unidadeIngrediente,
      custoUnitario: ingredienteSelecionado.custoUnitario || 0
    };

    setReceita(prev => ({
      ...prev,
      ingredientes: [...prev.ingredientes, novoIngrediente]
    }));

    // Limpar campos
    setIngredienteSelecionado(null);
    setQuantidadeIngrediente('');
    setUnidadeIngrediente('');
    setModalIngrediente(false);
  };

  const removerIngrediente = (index) => {
    setReceita(prev => ({
      ...prev,
      ingredientes: prev.ingredientes.filter((_, i) => i !== index)
    }));
  };

  const salvarReceita = async () => {
    try {
      // Validações
      if (!receita.nome.trim()) {
        Alert.alert('Atenção', 'Nome da receita é obrigatório');
        return;
      }

      if (!receita.categoria) {
        Alert.alert('Atenção', 'Categoria é obrigatória');
        return;
      }

      if (!receita.tempoPreparo || parseInt(receita.tempoPreparo) <= 0) {
        Alert.alert('Atenção', 'Tempo de preparo deve ser maior que zero');
        return;
      }

      if (!receita.rendimento || parseInt(receita.rendimento) <= 0) {
        Alert.alert('Atenção', 'Rendimento deve ser maior que zero');
        return;
      }

      if (receita.ingredientes.length === 0) {
        Alert.alert('Atenção', 'Adicione pelo menos um ingrediente');
        return;
      }

      setLoading(true);

      const dadosReceita = {
        ...receita,
        tempoPreparo: parseInt(receita.tempoPreparo),
        rendimento: parseInt(receita.rendimento)
      };

      if (isEdicao) {
        await receitasService.updateReceita(receitaParaEditar.id, dadosReceita);
        Alert.alert('Sucesso', 'Receita atualizada com sucesso!');
      } else {
        await receitasService.addReceita(dadosReceita);
        Alert.alert('Sucesso', 'Receita criada com sucesso!');
      }

      navigation.goBack();
    } catch (error) {
      console.error('Erro ao salvar receita:', error);
      Alert.alert('Erro', 'Não foi possível salvar a receita');
    } finally {
      setLoading(false);
    }
  };

  const renderIngredienteReceita = ({ item, index }) => (
    <View style={styles.ingredienteItem}>
      <View style={styles.ingredienteInfo}>
        <Text style={styles.ingredienteNome}>{item.nome}</Text>
        <Text style={styles.ingredienteQuantidade}>
          {item.quantidade} {item.unidade}
        </Text>
        {item.custoUnitario > 0 && (
          <Text style={styles.ingredienteCusto}>
            {formatarMoeda(item.custoUnitario * item.quantidade)}
          </Text>
        )}
      </View>
      <TouchableOpacity
        style={styles.removerButton}
        onPress={() => removerIngrediente(index)}
      >
        <Icon name="close" size={20} color="#e74c3c" />
      </TouchableOpacity>
    </View>
  );

  const renderIngredienteDisponivel = ({ item }) => (
    <TouchableOpacity
      style={[
        styles.ingredienteDisponivelItem,
        ingredienteSelecionado?.id === item.id && styles.ingredienteSelecionado
      ]}
      onPress={() => setIngredienteSelecionado(item)}
    >
      <Text style={styles.ingredienteDisponivelNome}>{item.nome}</Text>
      <Text style={styles.ingredienteDisponivelCusto}>
        {formatarMoeda(item.custoUnitario || 0)}/{item.unidadePadrao || 'un'}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-back" size={24} color="#2c3e50" />
          </TouchableOpacity>
          <Text style={styles.title}>
            {isEdicao ? 'Editar Receita' : 'Nova Receita'}
          </Text>
        </View>

        {/* Informações Básicas */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informações Básicas</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nome da Receita *</Text>
            <TextInput
              style={styles.input}
              value={receita.nome}
              onChangeText={(text) => setReceita(prev => ({ ...prev, nome: text }))}
              placeholder="Ex: Bolo de Chocolate"
              placeholderTextColor="#95a5a6"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Categoria *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.categoriaContainer}>
                {CATEGORIAS_RECEITA.map((categoria) => (
                  <TouchableOpacity
                    key={categoria}
                    style={[
                      styles.categoriaButton,
                      receita.categoria === categoria && styles.categoriaButtonActive
                    ]}
                    onPress={() => setReceita(prev => ({ ...prev, categoria }))}
                  >
                    <Text
                      style={[
                        styles.categoriaButtonText,
                        receita.categoria === categoria && styles.categoriaButtonTextActive
                      ]}
                    >
                      {categoria}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
              <Text style={styles.label}>Tempo (min) *</Text>
              <TextInput
                style={styles.input}
                value={receita.tempoPreparo}
                onChangeText={(text) => setReceita(prev => ({ ...prev, tempoPreparo: text }))}
                placeholder="30"
                keyboardType="numeric"
                placeholderTextColor="#95a5a6"
              />
            </View>
            <View style={[styles.inputGroup, { flex: 1, marginLeft: 10 }]}>
              <Text style={styles.label}>Rendimento *</Text>
              <TextInput
                style={styles.input}
                value={receita.rendimento}
                onChangeText={(text) => setReceita(prev => ({ ...prev, rendimento: text }))}
                placeholder="4"
                keyboardType="numeric"
                placeholderTextColor="#95a5a6"
              />
            </View>
          </View>
        </View>

        {/* Ingredientes */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Ingredientes</Text>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => setModalIngrediente(true)}
            >
              <Icon name="add" size={20} color="white" />
              <Text style={styles.addButtonText}>Adicionar</Text>
            </TouchableOpacity>
          </View>

          {receita.ingredientes.length > 0 ? (
            <FlatList
              data={receita.ingredientes}
              renderItem={renderIngredienteReceita}
              keyExtractor={(item, index) => index.toString()}
              scrollEnabled={false}
            />
          ) : (
            <View style={styles.emptyState}>
              <Icon name="restaurant" size={48} color="#bdc3c7" />
              <Text style={styles.emptyStateText}>Nenhum ingrediente adicionado</Text>
            </View>
          )}
        </View>

        {/* Cálculos de Custo */}
        {custoTotal > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Análise de Custos</Text>
            <View style={styles.custosGrid}>
              <View style={styles.custoCard}>
                <Text style={styles.custoLabel}>Custo Total</Text>
                <Text style={styles.custoValor}>{formatarMoeda(custoTotal)}</Text>
              </View>
              <View style={styles.custoCard}>
                <Text style={styles.custoLabel}>Custo por Porção</Text>
                <Text style={styles.custoValor}>{formatarMoeda(custoPorPorcao)}</Text>
              </View>
            </View>
            
            {informacoesNutricionais && (
              <View style={styles.nutricaoCard}>
                <Text style={styles.nutricaoTitle}>Informações Nutricionais (por porção)</Text>
                <View style={styles.nutricaoGrid}>
                  <View style={styles.nutricaoItem}>
                    <Text style={styles.nutricaoLabel}>Calorias</Text>
                    <Text style={styles.nutricaoValor}>
                      {informacoesNutricionais.calorias?.toFixed(0) || 0} kcal
                    </Text>
                  </View>
                  <View style={styles.nutricaoItem}>
                    <Text style={styles.nutricaoLabel}>Proteínas</Text>
                    <Text style={styles.nutricaoValor}>
                      {informacoesNutricionais.proteinas?.toFixed(1) || 0}g
                    </Text>
                  </View>
                  <View style={styles.nutricaoItem}>
                    <Text style={styles.nutricaoLabel}>Carboidratos</Text>
                    <Text style={styles.nutricaoValor}>
                      {informacoesNutricionais.carboidratos?.toFixed(1) || 0}g
                    </Text>
                  </View>
                  <View style={styles.nutricaoItem}>
                    <Text style={styles.nutricaoLabel}>Gorduras</Text>
                    <Text style={styles.nutricaoValor}>
                      {informacoesNutricionais.gorduras?.toFixed(1) || 0}g
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </View>
        )}

        {/* Modo de Preparo */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Modo de Preparo</Text>
          <TextInput
            style={styles.textArea}
            value={receita.modoPreparo}
            onChangeText={(text) => setReceita(prev => ({ ...prev, modoPreparo: text }))}
            placeholder="Descreva o passo a passo do preparo..."
            placeholderTextColor="#95a5a6"
            multiline
            numberOfLines={6}
            textAlignVertical="top"
          />
        </View>

        {/* Observações */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Observações</Text>
          <TextInput
            style={styles.textArea}
            value={receita.observacoes}
            onChangeText={(text) => setReceita(prev => ({ ...prev, observacoes: text }))}
            placeholder="Dicas, substituições, observações especiais..."
            placeholderTextColor="#95a5a6"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>
      </ScrollView>

      {/* Botão Salvar */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.saveButton, loading && styles.saveButtonDisabled]}
          onPress={salvarReceita}
          disabled={loading}
        >
          <Icon name="save" size={20} color="white" />
          <Text style={styles.saveButtonText}>
            {loading ? 'Salvando...' : isEdicao ? 'Atualizar Receita' : 'Criar Receita'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Modal Adicionar Ingrediente */}
      <Modal
        visible={modalIngrediente}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Adicionar Ingrediente</Text>
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setModalIngrediente(false)}
            >
              <Icon name="close" size={24} color="#2c3e50" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {/* Seleção de Ingrediente */}
            <View style={styles.modalSection}>
              <Text style={styles.modalSectionTitle}>Selecionar Ingrediente</Text>
              <FlatList
                data={ingredientesDisponiveis}
                renderItem={renderIngredienteDisponivel}
                keyExtractor={(item) => item.id.toString()}
                style={styles.ingredientesLista}
                scrollEnabled={false}
              />
            </View>

            {/* Quantidade e Unidade */}
            {ingredienteSelecionado && (
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}>Quantidade</Text>
                <View style={styles.row}>
                  <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
                    <TextInput
                      style={styles.input}
                      value={quantidadeIngrediente}
                      onChangeText={setQuantidadeIngrediente}
                      placeholder="Quantidade"
                      keyboardType="numeric"
                      placeholderTextColor="#95a5a6"
                    />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1, marginLeft: 10 }]}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={styles.unidadesContainer}>
                        {UNIDADES_MEDIDA.map((unidade) => (
                          <TouchableOpacity
                            key={unidade}
                            style={[
                              styles.unidadeButton,
                              unidadeIngrediente === unidade && styles.unidadeButtonActive
                            ]}
                            onPress={() => setUnidadeIngrediente(unidade)}
                          >
                            <Text
                              style={[
                                styles.unidadeButtonText,
                                unidadeIngrediente === unidade && styles.unidadeButtonTextActive
                              ]}
                            >
                              {unidade}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </ScrollView>
                  </View>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Botões do Modal */}
          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={styles.modalCancelButton}
              onPress={() => setModalIngrediente(false)}
            >
              <Text style={styles.modalCancelButtonText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.modalConfirmButton,
                (!ingredienteSelecionado || !quantidadeIngrediente || !unidadeIngrediente) &&
                styles.modalConfirmButtonDisabled
              ]}
              onPress={adicionarIngrediente}
              disabled={!ingredienteSelecionado || !quantidadeIngrediente || !unidadeIngrediente}
            >
              <Text style={styles.modalConfirmButtonText}>Adicionar</Text>
            </TouchableOpacity>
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
  scrollView: {
    flex: 1
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1'
  },
  backButton: {
    marginRight: 15
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50'
  },
  section: {
    backgroundColor: 'white',
    margin: 15,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 15
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15
  },
  inputGroup: {
    marginBottom: 15
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#34495e',
    marginBottom: 8
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#2c3e50',
    backgroundColor: '#fff'
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#2c3e50',
    backgroundColor: '#fff',
    minHeight: 100
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  categoriaContainer: {
    flexDirection: 'row',
    paddingVertical: 5
  },
  categoriaButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#ecf0f1',
    marginRight: 10
  },
  categoriaButtonActive: {
    backgroundColor: '#3498db'
  },
  categoriaButtonText: {
    fontSize: 14,
    color: '#7f8c8d'
  },
  categoriaButtonTextActive: {
    color: 'white',
    fontWeight: '600'
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#27ae60',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8
  },
  addButtonText: {
    color: 'white',
    fontWeight: '600',
    marginLeft: 5
  },
  ingredienteItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginBottom: 8
  },
  ingredienteInfo: {
    flex: 1
  },
  ingredienteNome: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50'
  },
  ingredienteQuantidade: {
    fontSize: 14,
    color: '#7f8c8d',
    marginTop: 2
  },
  ingredienteCusto: {
    fontSize: 14,
    color: '#27ae60',
    fontWeight: '600',
    marginTop: 2
  },
  removerButton: {
    padding: 8
  },
  emptyState: {
    alignItems: 'center',
    padding: 40
  },
  emptyStateText: {
    fontSize: 16,
    color: '#95a5a6',
    marginTop: 10
  },
  custosGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15
  },
  custoCard: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8,
    marginHorizontal: 5,
    alignItems: 'center'
  },
  custoLabel: {
    fontSize: 12,
    color: '#7f8c8d',
    marginBottom: 5
  },
  custoValor: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50'
  },
  nutricaoCard: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8
  },
  nutricaoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 10
  },
  nutricaoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between'
  },
  nutricaoItem: {
    width: '48%',
    alignItems: 'center',
    marginBottom: 10
  },
  nutricaoLabel: {
    fontSize: 12,
    color: '#7f8c8d'
  },
  nutricaoValor: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50'
  },
  footer: {
    padding: 20,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#ecf0f1'
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3498db',
    padding: 15,
    borderRadius: 8
  },
  saveButtonDisabled: {
    backgroundColor: '#95a5a6'
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8
  },
  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: 'white'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1'
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50'
  },
  modalCloseButton: {
    padding: 5
  },
  modalContent: {
    flex: 1,
    padding: 20
  },
  modalSection: {
    marginBottom: 25
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 15
  },
  ingredientesLista: {
    maxHeight: 200
  },
  ingredienteDisponivelItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginBottom: 8
  },
  ingredienteSelecionado: {
    borderColor: '#3498db',
    backgroundColor: '#ebf3fd'
  },
  ingredienteDisponivelNome: {
    fontSize: 16,
    color: '#2c3e50'
  },
  ingredienteDisponivelCusto: {
    fontSize: 14,
    color: '#27ae60',
    fontWeight: '600'
  },
  unidadesContainer: {
    flexDirection: 'row'
  },
  unidadeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    backgroundColor: '#ecf0f1',
    marginRight: 8
  },
  unidadeButtonActive: {
    backgroundColor: '#3498db'
  },
  unidadeButtonText: {
    fontSize: 12,
    color: '#7f8c8d'
  },
  unidadeButtonTextActive: {
    color: 'white',
    fontWeight: '600'
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#ecf0f1'
  },
  modalCancelButton: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
    marginRight: 10
  },
  modalCancelButtonText: {
    fontSize: 16,
    color: '#7f8c8d'
  },
  modalConfirmButton: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    backgroundColor: '#27ae60',
    alignItems: 'center',
    marginLeft: 10
  },
  modalConfirmButtonDisabled: {
    backgroundColor: '#95a5a6'
  },
  modalConfirmButtonText: {
    fontSize: 16,
    color: 'white',
    fontWeight: '600'
  }
});

export default AdicionarReceitaScreen;