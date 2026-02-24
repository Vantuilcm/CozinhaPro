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
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import Icon from 'react-native-vector-icons/MaterialIcons';
import PrecificacaoService from '../services/PrecificacaoService';

const CadastrarProdutoScreen = ({ navigation }) => {
  const [produto, setProduto] = useState({
    nome: '',
    categoria: '',
    unidadeMedida: 'kg',
    codigoBarras: '',
    fornecedorPrincipal: '',
    precoAtual: '',
    precoMinimo: '',
    precoMaximo: '',
    alertaVariacao: '10',
  });

  const [fornecedores, setFornecedores] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const categorias = [
    'Carnes',
    'Frutos do Mar',
    'Vegetais',
    'Frutas',
    'Laticínios',
    'Grãos e Cereais',
    'Temperos e Condimentos',
    'Bebidas',
    'Doces e Sobremesas',
    'Outros',
  ];

  const unidadesMedida = [
    { label: 'Quilograma (kg)', value: 'kg' },
    { label: 'Grama (g)', value: 'g' },
    { label: 'Litro (L)', value: 'L' },
    { label: 'Mililitro (mL)', value: 'mL' },
    { label: 'Unidade (un)', value: 'un' },
    { label: 'Pacote (pct)', value: 'pct' },
    { label: 'Caixa (cx)', value: 'cx' },
  ];

  useEffect(() => {
    carregarFornecedores();
  }, []);

  const carregarFornecedores = async () => {
    try {
      const fornecedoresList = await PrecificacaoService.listarFornecedores();
      setFornecedores(fornecedoresList);
    } catch (error) {
      console.error('Erro ao carregar fornecedores:', error);
    }
  };

  const validarCampos = () => {
    const newErrors = {};

    if (!produto.nome.trim()) {
      newErrors.nome = 'Nome é obrigatório';
    }

    if (!produto.categoria) {
      newErrors.categoria = 'Categoria é obrigatória';
    }

    if (!produto.precoAtual || isNaN(parseFloat(produto.precoAtual))) {
      newErrors.precoAtual = 'Preço atual deve ser um número válido';
    }

    if (produto.precoMinimo && isNaN(parseFloat(produto.precoMinimo))) {
      newErrors.precoMinimo = 'Preço mínimo deve ser um número válido';
    }

    if (produto.precoMaximo && isNaN(parseFloat(produto.precoMaximo))) {
      newErrors.precoMaximo = 'Preço máximo deve ser um número válido';
    }

    if (produto.alertaVariacao && isNaN(parseFloat(produto.alertaVariacao))) {
      newErrors.alertaVariacao = 'Alerta de variação deve ser um número válido';
    }

    // Validar se preço mínimo é menor que máximo
    if (
      produto.precoMinimo &&
      produto.precoMaximo &&
      parseFloat(produto.precoMinimo) > parseFloat(produto.precoMaximo)
    ) {
      newErrors.precoMinimo = 'Preço mínimo deve ser menor que o máximo';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const salvarProduto = async () => {
    if (!validarCampos()) {
      Alert.alert('Erro', 'Por favor, corrija os campos destacados.');
      return;
    }

    setLoading(true);

    try {
      const produtoData = {
        ...produto,
        precoAtual: parseFloat(produto.precoAtual),
        precoMinimo: produto.precoMinimo ? parseFloat(produto.precoMinimo) : null,
        precoMaximo: produto.precoMaximo ? parseFloat(produto.precoMaximo) : null,
        alertaVariacao: produto.alertaVariacao ? parseFloat(produto.alertaVariacao) : 10,
      };

      await PrecificacaoService.criarProduto(produtoData);

      Alert.alert(
        'Sucesso',
        'Produto cadastrado com sucesso!',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('Erro ao salvar produto:', error);
      Alert.alert('Erro', 'Não foi possível salvar o produto. Tente novamente.');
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
        value={produto[key]}
        onChangeText={(value) => {
          setProduto({ ...produto, [key]: value });
          if (errors[key]) {
            setErrors({ ...errors, [key]: null });
          }
        }}
        placeholder={placeholder}
        keyboardType={keyboardType}
        multiline={multiline}
        numberOfLines={multiline ? 3 : 1}
      />
      {errors[key] && <Text style={styles.errorText}>{errors[key]}</Text>}
    </View>
  );

  const renderPicker = (label, key, items, valueKey = 'value', labelKey = 'label') => (
    <View style={styles.inputContainer}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.pickerContainer, errors[key] && styles.inputError]}>
        <Picker
          selectedValue={produto[key]}
          onValueChange={(value) => {
            setProduto({ ...produto, [key]: value });
            if (errors[key]) {
              setErrors({ ...errors, [key]: null });
            }
          }}
          style={styles.picker}
        >
          <Picker.Item label={`Selecione ${label.toLowerCase()}`} value="" />
          {items.map((item, index) => (
            <Picker.Item
              key={index}
              label={typeof item === 'string' ? item : item[labelKey]}
              value={typeof item === 'string' ? item : item[valueKey]}
            />
          ))}
        </Picker>
      </View>
      {errors[key] && <Text style={styles.errorText}>{errors[key]}</Text>}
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
        <Text style={styles.headerTitle}>Cadastrar Produto</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.form}>
          {renderInput('Nome do Produto *', 'nome', 'Ex: Filé de Frango')}
          
          {renderPicker('Categoria *', 'categoria', categorias)}
          
          {renderPicker('Unidade de Medida', 'unidadeMedida', unidadesMedida)}
          
          {renderInput('Código de Barras', 'codigoBarras', 'Ex: 7891234567890')}
          
          {renderPicker(
            'Fornecedor Principal',
            'fornecedorPrincipal',
            fornecedores,
            'id',
            'nome'
          )}
          
          <View style={styles.priceSection}>
            <Text style={styles.sectionTitle}>Informações de Preço</Text>
            
            {renderInput(
              'Preço Atual (R$) *',
              'precoAtual',
              'Ex: 15.90',
              'numeric'
            )}
            
            <View style={styles.priceRow}>
              <View style={styles.halfInput}>
                {renderInput(
                  'Preço Mínimo (R$)',
                  'precoMinimo',
                  'Ex: 12.00',
                  'numeric'
                )}
              </View>
              <View style={styles.halfInput}>
                {renderInput(
                  'Preço Máximo (R$)',
                  'precoMaximo',
                  'Ex: 20.00',
                  'numeric'
                )}
              </View>
            </View>
            
            {renderInput(
              'Alerta de Variação (%)',
              'alertaVariacao',
              'Ex: 10',
              'numeric'
            )}
          </View>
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
          onPress={salvarProduto}
          disabled={loading}
        >
          <Icon name="save" size={20} color="#fff" style={styles.saveIcon} />
          <Text style={styles.saveButtonText}>
            {loading ? 'Salvando...' : 'Salvar Produto'}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#3498db',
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
    height: 80,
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 15,
    marginTop: 10,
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
  halfInput: {
    flex: 0.48,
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
});

export default CadastrarProdutoScreen;