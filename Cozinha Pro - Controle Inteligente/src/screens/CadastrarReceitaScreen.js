import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Modal,
  FlatList,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import Icon from 'react-native-vector-icons/MaterialIcons';
import PrecificacaoService from '../services/PrecificacaoService';

const CadastrarReceitaScreen = ({ navigation }) => {
  const [receita, setReceita] = useState({
    nome: '',
    categoria: '',
    tempoPreparo: '',
    rendimento: '',
    precoVenda: '',
    margemLucro: '',
    modoPreparo: '',
    observacoes: '',
  });

  const [ingredientes, setIngredientes] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [modalVisible, setModalVisible] = useState(false);
  const [ingredienteTemp, setIngredienteTemp] = useState({
    produtoId: '',
    quantidade: '',
    unidade: '',
  });
  const [custoTotal, setCustoTotal] = useState(0);
  const [custoPorPorcao, setCustoPorPorcao] = useState(0);

  const categorias = [
    'Pratos Principais',
    'Entradas',
    'Sobremesas',
    'Bebidas',
    'Lanches',
    'Saladas',
    'Sopas',
    'Massas',
    'Grelhados',
    'Outros',
  ];

  const unidadesMedida = [
    { label: 'Quilograma (kg)', value: 'kg' },
    { label: 'Grama (g)', value: 'g' },
    { label: 'Litro (L)', value: 'L' },
    { label: 'Mililitro (mL)', value: 'mL' },
    { label: 'Unidade (un)', value: 'un' },
    { label: 'Colher de sopa (cs)', value: 'cs' },
    { label: 'Colher de chá (cc)', value: 'cc' },
    { label: 'Xícara (xic)', value: 'xic' },
    { label: 'Pitada (pitada)', value: 'pitada' },
  ];

  useEffect(() => {
    carregarProdutos();
  }, []);

  useEffect(() => {
    calcularCustos();
  }, [ingredientes, receita.rendimento]);

  const carregarProdutos = async () => {
    try {
      const produtosList = await PrecificacaoService.listarProdutos();
      setProdutos(produtosList);
    } catch (error) {
      console.error('Erro ao carregar produtos:', error);
    }
  };

  const calcularCustos = () => {
    let total = 0;
    
    ingredientes.forEach(ingrediente => {
      const produto = produtos.find(p => p.id === ingrediente.produtoId);
      if (produto) {
        // Converter quantidade para a unidade base do produto
        let quantidadeConvertida = ingrediente.quantidade;
        
        // Conversões básicas (pode ser expandido)
        if (ingrediente.unidade === 'g' && produto.unidadeMedida === 'kg') {
          quantidadeConvertida = ingrediente.quantidade / 1000;
        } else if (ingrediente.unidade === 'mL' && produto.unidadeMedida === 'L') {
          quantidadeConvertida = ingrediente.quantidade / 1000;
        }
        
        const custo = quantidadeConvertida * produto.precoAtual;
        total += custo;
      }
    });
    
    setCustoTotal(total);
    
    if (receita.rendimento && receita.rendimento > 0) {
      setCustoPorPorcao(total / parseInt(receita.rendimento));
    } else {
      setCustoPorPorcao(0);
    }
  };

  const validarCampos = () => {
    const newErrors = {};

    if (!receita.nome.trim()) {
      newErrors.nome = 'Nome é obrigatório';
    }

    if (!receita.categoria) {
      newErrors.categoria = 'Categoria é obrigatória';
    }

    if (!receita.tempoPreparo || isNaN(parseInt(receita.tempoPreparo))) {
      newErrors.tempoPreparo = 'Tempo de preparo deve ser um número válido';
    }

    if (!receita.rendimento || isNaN(parseInt(receita.rendimento))) {
      newErrors.rendimento = 'Rendimento deve ser um número válido';
    }

    if (receita.precoVenda && isNaN(parseFloat(receita.precoVenda))) {
      newErrors.precoVenda = 'Preço de venda deve ser um número válido';
    }

    if (receita.margemLucro && isNaN(parseFloat(receita.margemLucro))) {
      newErrors.margemLucro = 'Margem de lucro deve ser um número válido';
    }

    if (ingredientes.length === 0) {
      newErrors.ingredientes = 'Adicione pelo menos um ingrediente';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const adicionarIngrediente = () => {
    if (!ingredienteTemp.produtoId || !ingredienteTemp.quantidade || !ingredienteTemp.unidade) {
      Alert.alert('Erro', 'Preencha todos os campos do ingrediente.');
      return;
    }

    const produto = produtos.find(p => p.id === ingredienteTemp.produtoId);
    if (!produto) {
      Alert.alert('Erro', 'Produto não encontrado.');
      return;
    }

    const novoIngrediente = {
      ...ingredienteTemp,
      quantidade: parseFloat(ingredienteTemp.quantidade),
      nomeProduto: produto.nome,
      precoProduto: produto.precoAtual,
    };

    setIngredientes([...ingredientes, novoIngrediente]);
    setIngredienteTemp({ produtoId: '', quantidade: '', unidade: '' });
    setModalVisible(false);
  };

  const removerIngrediente = (index) => {
    const novosIngredientes = ingredientes.filter((_, i) => i !== index);
    setIngredientes(novosIngredientes);
  };

  const salvarReceita = async () => {
    if (!validarCampos()) {
      Alert.alert('Erro', 'Por favor, corrija os campos destacados.');
      return;
    }

    setLoading(true);

    try {
      const receitaData = {
        ...receita,
        tempoPreparo: parseInt(receita.tempoPreparo),
        rendimento: parseInt(receita.rendimento),
        precoVenda: receita.precoVenda ? parseFloat(receita.precoVenda) : null,
        margemLucro: receita.margemLucro ? parseFloat(receita.margemLucro) : null,
        custoTotal,
      };

      const receitaId = await PrecificacaoService.criarReceita(receitaData);

      // Adicionar ingredientes
      for (const ingrediente of ingredientes) {
        await PrecificacaoService.adicionarIngredienteReceita(
          receitaId,
          ingrediente.produtoId,
          ingrediente.quantidade,
          ingrediente.unidade
        );
      }

      Alert.alert(
        'Sucesso',
        'Receita cadastrada com sucesso!',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('Erro ao salvar receita:', error);
      Alert.alert('Erro', 'Não foi possível salvar a receita. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const renderInput = (label, key, placeholder, keyboardType = 'default', multiline = false) => (
    <View style={styles.inputContainer}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[
          styles.input,
          multiline && styles.textArea,
          errors[key] && styles.inputError,
        ]}
        value={receita[key]}
        onChangeText={(value) => {
          setReceita({ ...receita, [key]: value });
          if (errors[key]) {
            setErrors({ ...errors, [key]: null });
          }
        }}
        placeholder={placeholder}
        keyboardType={keyboardType}
        multiline={multiline}
        numberOfLines={multiline ? 4 : 1}
      />
      {errors[key] && <Text style={styles.errorText}>{errors[key]}</Text>}
    </View>
  );

  const renderPicker = (label, key, items) => (
    <View style={styles.inputContainer}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.pickerContainer, errors[key] && styles.inputError]}>
        <Picker
          selectedValue={receita[key]}
          onValueChange={(value) => {
            setReceita({ ...receita, [key]: value });
            if (errors[key]) {
              setErrors({ ...errors, [key]: null });
            }
          }}
          style={styles.picker}
        >
          <Picker.Item label={`Selecione ${label.toLowerCase()}`} value="" />
          {items.map((item, index) => (
            <Picker.Item key={index} label={item} value={item} />
          ))}
        </Picker>
      </View>
      {errors[key] && <Text style={styles.errorText}>{errors[key]}</Text>}
    </View>
  );

  const renderIngrediente = ({ item, index }) => (
    <View style={styles.ingredienteCard}>
      <View style={styles.ingredienteInfo}>
        <Text style={styles.ingredienteNome}>{item.nomeProduto}</Text>
        <Text style={styles.ingredienteQuantidade}>
          {item.quantidade} {item.unidade}
        </Text>
        <Text style={styles.ingredientePreco}>
          R$ {(item.quantidade * item.precoProduto).toFixed(2)}
        </Text>
      </View>
      <TouchableOpacity
        style={styles.removeButton}
        onPress={() => removerIngrediente(index)}
      >
        <Icon name="delete" size={20} color="#e74c3c" />
      </TouchableOpacity>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Cadastrar Receita</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.form}>
          {renderInput('Nome da Receita *', 'nome', 'Ex: Lasanha de Frango')}
          
          {renderPicker('Categoria *', 'categoria', categorias)}
          
          <View style={styles.timeRow}>
            <View style={styles.halfInput}>
              {renderInput(
                'Tempo de Preparo (min) *',
                'tempoPreparo',
                'Ex: 45',
                'numeric'
              )}
            </View>
            <View style={styles.halfInput}>
              {renderInput(
                'Rendimento (porções) *',
                'rendimento',
                'Ex: 8',
                'numeric'
              )}
            </View>
          </View>

          <View style={styles.ingredientesSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Ingredientes</Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => setModalVisible(true)}
              >
                <Icon name="add" size={20} color="#fff" />
                <Text style={styles.addButtonText}>Adicionar</Text>
              </TouchableOpacity>
            </View>
            
            {errors.ingredientes && (
              <Text style={styles.errorText}>{errors.ingredientes}</Text>
            )}
            
            <FlatList
              data={ingredientes}
              renderItem={renderIngrediente}
              keyExtractor={(item, index) => index.toString()}
              scrollEnabled={false}
            />
          </View>

          <View style={styles.custoSection}>
            <Text style={styles.sectionTitle}>Análise de Custos</Text>
            <View style={styles.custoRow}>
              <Text style={styles.custoLabel}>Custo Total:</Text>
              <Text style={styles.custoValue}>R$ {custoTotal.toFixed(2)}</Text>
            </View>
            <View style={styles.custoRow}>
              <Text style={styles.custoLabel}>Custo por Porção:</Text>
              <Text style={styles.custoValue}>R$ {custoPorPorcao.toFixed(2)}</Text>
            </View>
          </View>

          <View style={styles.priceSection}>
            <Text style={styles.sectionTitle}>Precificação</Text>
            
            <View style={styles.priceRow}>
              <View style={styles.halfInput}>
                {renderInput(
                  'Preço de Venda (R$)',
                  'precoVenda',
                  'Ex: 25.00',
                  'numeric'
                )}
              </View>
              <View style={styles.halfInput}>
                {renderInput(
                  'Margem de Lucro (%)',
                  'margemLucro',
                  'Ex: 150',
                  'numeric'
                )}
              </View>
            </View>
          </View>

          {renderInput(
            'Modo de Preparo',
            'modoPreparo',
            'Descreva o passo a passo...',
            'default',
            true
          )}
          
          {renderInput(
            'Observações',
            'observacoes',
            'Dicas, variações, etc...',
            'default',
            true
          )}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.cancelButtonText}>Cancelar</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.saveButton, loading && styles.saveButtonDisabled]}
          onPress={salvarReceita}
          disabled={loading}
        >
          <Icon name="save" size={20} color="#fff" style={styles.saveIcon} />
          <Text style={styles.saveButtonText}>
            {loading ? 'Salvando...' : 'Salvar Receita'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Modal para adicionar ingrediente */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Adicionar Ingrediente</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Icon name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalForm}>
              <Text style={styles.label}>Produto *</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={ingredienteTemp.produtoId}
                  onValueChange={(value) =>
                    setIngredienteTemp({ ...ingredienteTemp, produtoId: value })
                  }
                  style={styles.picker}
                >
                  <Picker.Item label="Selecione um produto" value="" />
                  {produtos.map((produto) => (
                    <Picker.Item
                      key={produto.id}
                      label={`${produto.nome} (R$ ${produto.precoAtual.toFixed(2)}/${produto.unidadeMedida})`}
                      value={produto.id}
                    />
                  ))}
                </Picker>
              </View>

              <View style={styles.quantidadeRow}>
                <View style={styles.quantidadeInput}>
                  <Text style={styles.label}>Quantidade *</Text>
                  <TextInput
                    style={styles.input}
                    value={ingredienteTemp.quantidade}
                    onChangeText={(value) =>
                      setIngredienteTemp({ ...ingredienteTemp, quantidade: value })
                    }
                    placeholder="Ex: 500"
                    keyboardType="numeric"
                  />
                </View>
                
                <View style={styles.unidadeInput}>
                  <Text style={styles.label}>Unidade *</Text>
                  <View style={styles.pickerContainer}>
                    <Picker
                      selectedValue={ingredienteTemp.unidade}
                      onValueChange={(value) =>
                        setIngredienteTemp({ ...ingredienteTemp, unidade: value })
                      }
                      style={styles.picker}
                    >
                      <Picker.Item label="Unidade" value="" />
                      {unidadesMedida.map((unidade, index) => (
                        <Picker.Item
                          key={index}
                          label={unidade.label}
                          value={unidade.value}
                        />
                      ))}
                    </Picker>
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.modalSaveButton}
                onPress={adicionarIngrediente}
              >
                <Text style={styles.modalSaveText}>Adicionar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#e67e22',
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
  placeholder: {
    width: 34,
  },
  content: {
    flex: 1,
  },
  form: {
    padding: 20,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    color: '#2c3e50',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: '#e74c3c',
  },
  errorText: {
    color: '#e74c3c',
    fontSize: 12,
    marginTop: 5,
  },
  pickerContainer: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    overflow: 'hidden',
  },
  picker: {
    height: 50,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfInput: {
    flex: 0.48,
  },
  ingredientesSection: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#eee',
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
  addButton: {
    backgroundColor: '#27ae60',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 6,
  },
  addButtonText: {
    color: '#fff',
    marginLeft: 5,
    fontWeight: '600',
  },
  ingredienteCard: {
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    marginBottom: 10,
    borderRadius: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  ingredienteInfo: {
    flex: 1,
  },
  ingredienteNome: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  ingredienteQuantidade: {
    fontSize: 14,
    color: '#7f8c8d',
    marginTop: 2,
  },
  ingredientePreco: {
    fontSize: 14,
    fontWeight: '600',
    color: '#27ae60',
    marginTop: 2,
  },
  removeButton: {
    padding: 10,
  },
  custoSection: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginTop: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  custoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  custoLabel: {
    fontSize: 16,
    color: '#2c3e50',
  },
  custoValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#e67e22',
  },
  priceSection: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  footer: {
    flexDirection: 'row',
    padding: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#95a5a6',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginRight: 10,
  },
  cancelButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 2,
    backgroundColor: '#27ae60',
    paddingVertical: 15,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: '#bdc3c7',
  },
  saveIcon: {
    marginRight: 8,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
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
    maxHeight: '80%',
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
  quantidadeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
  },
  quantidadeInput: {
    flex: 0.6,
  },
  unidadeInput: {
    flex: 0.35,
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
  modalSaveButton: {
    flex: 1,
    backgroundColor: '#27ae60',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalSaveText: {
    color: '#fff',
    fontWeight: '600',
  },
});

export default CadastrarReceitaScreen;