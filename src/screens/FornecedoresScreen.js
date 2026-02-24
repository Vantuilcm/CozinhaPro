import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  RefreshControl,
  Linking,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import PrecificacaoService from '../services/PrecificacaoService';

const FornecedoresScreen = ({ navigation }) => {
  const [fornecedores, setFornecedores] = useState([]);
  const [fornecedoresFiltrados, setFornecedoresFiltrados] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalEdicao, setModalEdicao] = useState(false);
  const [fornecedorSelecionado, setFornecedorSelecionado] = useState(null);
  const [textoBusca, setTextoBusca] = useState('');
  const [novoFornecedor, setNovoFornecedor] = useState({
    nome: '',
    contato: '',
    telefone: '',
    email: '',
    endereco: '',
    observacoes: '',
  });

  useEffect(() => {
    carregarFornecedores();
  }, []);

  useEffect(() => {
    filtrarFornecedores();
  }, [fornecedores, textoBusca]);

  const carregarFornecedores = async () => {
    setLoading(true);
    try {
      const fornecedoresList = await PrecificacaoService.listarFornecedores();
      setFornecedores(fornecedoresList);
    } catch (error) {
      console.error('Erro ao carregar fornecedores:', error);
      Alert.alert('Erro', 'Não foi possível carregar os fornecedores');
    } finally {
      setLoading(false);
    }
  };

  const filtrarFornecedores = () => {
    if (!textoBusca.trim()) {
      setFornecedoresFiltrados(fornecedores);
      return;
    }

    const filtrados = fornecedores.filter(fornecedor =>
      fornecedor.nome.toLowerCase().includes(textoBusca.toLowerCase()) ||
      fornecedor.contato.toLowerCase().includes(textoBusca.toLowerCase()) ||
      fornecedor.telefone.includes(textoBusca) ||
      fornecedor.email.toLowerCase().includes(textoBusca.toLowerCase())
    );
    setFornecedoresFiltrados(filtrados);
  };

  const salvarFornecedor = async () => {
    if (!novoFornecedor.nome.trim()) {
      Alert.alert('Erro', 'O nome do fornecedor é obrigatório');
      return;
    }

    try {
      if (modalEdicao && fornecedorSelecionado) {
        // Atualizar fornecedor existente
        await PrecificacaoService.atualizarFornecedor({
          ...novoFornecedor,
          id: fornecedorSelecionado.id,
        });
        Alert.alert('Sucesso', 'Fornecedor atualizado com sucesso!');
      } else {
        // Criar novo fornecedor
        await PrecificacaoService.criarFornecedor(novoFornecedor);
        Alert.alert('Sucesso', 'Fornecedor cadastrado com sucesso!');
      }
      
      fecharModal();
      carregarFornecedores();
    } catch (error) {
      console.error('Erro ao salvar fornecedor:', error);
      Alert.alert('Erro', 'Não foi possível salvar o fornecedor');
    }
  };

  const excluirFornecedor = (fornecedor) => {
    Alert.alert(
      'Confirmar Exclusão',
      `Deseja realmente excluir o fornecedor "${fornecedor.nome}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await PrecificacaoService.excluirFornecedor(fornecedor.id);
              Alert.alert('Sucesso', 'Fornecedor excluído com sucesso!');
              carregarFornecedores();
            } catch (error) {
              console.error('Erro ao excluir fornecedor:', error);
              Alert.alert('Erro', 'Não foi possível excluir o fornecedor');
            }
          },
        },
      ]
    );
  };

  const abrirModalNovo = () => {
    setNovoFornecedor({
      nome: '',
      contato: '',
      telefone: '',
      email: '',
      endereco: '',
      observacoes: '',
    });
    setModalEdicao(false);
    setFornecedorSelecionado(null);
    setModalVisible(true);
  };

  const abrirModalEdicao = (fornecedor) => {
    setNovoFornecedor({
      nome: fornecedor.nome,
      contato: fornecedor.contato || '',
      telefone: fornecedor.telefone || '',
      email: fornecedor.email || '',
      endereco: fornecedor.endereco || '',
      observacoes: fornecedor.observacoes || '',
    });
    setModalEdicao(true);
    setFornecedorSelecionado(fornecedor);
    setModalVisible(true);
  };

  const fecharModal = () => {
    setModalVisible(false);
    setModalEdicao(false);
    setFornecedorSelecionado(null);
    setNovoFornecedor({
      nome: '',
      contato: '',
      telefone: '',
      email: '',
      endereco: '',
      observacoes: '',
    });
  };

  const ligarPara = (telefone) => {
    if (telefone) {
      Linking.openURL(`tel:${telefone}`);
    }
  };

  const enviarEmail = (email) => {
    if (email) {
      Linking.openURL(`mailto:${email}`);
    }
  };

  const renderFornecedorItem = ({ item }) => (
    <View style={styles.fornecedorCard}>
      <View style={styles.fornecedorHeader}>
        <View style={styles.fornecedorInfo}>
          <Text style={styles.fornecedorNome}>{item.nome}</Text>
          {item.contato && (
            <Text style={styles.fornecedorContato}>{item.contato}</Text>
          )}
        </View>
        <View style={styles.fornecedorActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => abrirModalEdicao(item)}
          >
            <Icon name="edit" size={20} color="#3498db" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => excluirFornecedor(item)}
          >
            <Icon name="delete" size={20} color="#e74c3c" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.fornecedorDetalhes}>
        {item.telefone && (
          <TouchableOpacity
            style={styles.contatoItem}
            onPress={() => ligarPara(item.telefone)}
          >
            <Icon name="phone" size={16} color="#27ae60" />
            <Text style={styles.contatoTexto}>{item.telefone}</Text>
          </TouchableOpacity>
        )}
        
        {item.email && (
          <TouchableOpacity
            style={styles.contatoItem}
            onPress={() => enviarEmail(item.email)}
          >
            <Icon name="email" size={16} color="#3498db" />
            <Text style={styles.contatoTexto}>{item.email}</Text>
          </TouchableOpacity>
        )}
        
        {item.endereco && (
          <View style={styles.contatoItem}>
            <Icon name="location-on" size={16} color="#e67e22" />
            <Text style={styles.contatoTexto}>{item.endereco}</Text>
          </View>
        )}
        
        {item.observacoes && (
          <View style={styles.observacoesContainer}>
            <Icon name="note" size={16} color="#95a5a6" />
            <Text style={styles.observacoesTexto}>{item.observacoes}</Text>
          </View>
        )}
      </View>

      {/* Estatísticas do fornecedor */}
      <View style={styles.estatisticasContainer}>
        <View style={styles.estatisticaItem}>
          <Text style={styles.estatisticaValor}>{item.totalProdutos || 0}</Text>
          <Text style={styles.estatisticaLabel}>Produtos</Text>
        </View>
        <View style={styles.estatisticaItem}>
          <Text style={styles.estatisticaValor}>
            {item.ultimaCompra ? new Date(item.ultimaCompra).toLocaleDateString('pt-BR') : 'N/A'}
          </Text>
          <Text style={styles.estatisticaLabel}>Última Compra</Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Fornecedores</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={abrirModalNovo}
        >
          <Icon name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Icon name="search" size={20} color="#7f8c8d" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar fornecedores..."
            value={textoBusca}
            onChangeText={setTextoBusca}
            placeholderTextColor="#bdc3c7"
          />
          {textoBusca.length > 0 && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => setTextoBusca('')}
            >
              <Icon name="clear" size={20} color="#7f8c8d" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.summaryContainer}>
          <Text style={styles.summaryText}>
            {fornecedoresFiltrados.length} {fornecedoresFiltrados.length === 1 ? 'fornecedor' : 'fornecedores'}
            {textoBusca ? ' encontrado(s)' : ' cadastrado(s)'}
          </Text>
        </View>

        <FlatList
          data={fornecedoresFiltrados}
          renderItem={renderFornecedorItem}
          keyExtractor={(item) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={carregarFornecedores} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Icon name="store" size={64} color="#bdc3c7" />
              <Text style={styles.emptyText}>
                {textoBusca ? 'Nenhum fornecedor encontrado' : 'Nenhum fornecedor cadastrado'}
              </Text>
              <Text style={styles.emptySubtext}>
                {textoBusca
                  ? 'Tente buscar com outros termos'
                  : 'Toque no botão + para adicionar um fornecedor'}
              </Text>
            </View>
          }
          contentContainerStyle={fornecedoresFiltrados.length === 0 ? styles.emptyList : null}
        />
      </View>

      {/* Modal de Cadastro/Edição */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={fecharModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {modalEdicao ? 'Editar Fornecedor' : 'Novo Fornecedor'}
              </Text>
              <TouchableOpacity onPress={fecharModal}>
                <Icon name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalForm}>
              <Text style={styles.inputLabel}>Nome *</Text>
              <TextInput
                style={styles.input}
                placeholder="Nome do fornecedor"
                value={novoFornecedor.nome}
                onChangeText={(text) => setNovoFornecedor({ ...novoFornecedor, nome: text })}
                placeholderTextColor="#bdc3c7"
              />

              <Text style={styles.inputLabel}>Pessoa de Contato</Text>
              <TextInput
                style={styles.input}
                placeholder="Nome do contato"
                value={novoFornecedor.contato}
                onChangeText={(text) => setNovoFornecedor({ ...novoFornecedor, contato: text })}
                placeholderTextColor="#bdc3c7"
              />

              <Text style={styles.inputLabel}>Telefone</Text>
              <TextInput
                style={styles.input}
                placeholder="(11) 99999-9999"
                value={novoFornecedor.telefone}
                onChangeText={(text) => setNovoFornecedor({ ...novoFornecedor, telefone: text })}
                keyboardType="phone-pad"
                placeholderTextColor="#bdc3c7"
              />

              <Text style={styles.inputLabel}>E-mail</Text>
              <TextInput
                style={styles.input}
                placeholder="email@exemplo.com"
                value={novoFornecedor.email}
                onChangeText={(text) => setNovoFornecedor({ ...novoFornecedor, email: text })}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholderTextColor="#bdc3c7"
              />

              <Text style={styles.inputLabel}>Endereço</Text>
              <TextInput
                style={styles.input}
                placeholder="Endereço completo"
                value={novoFornecedor.endereco}
                onChangeText={(text) => setNovoFornecedor({ ...novoFornecedor, endereco: text })}
                placeholderTextColor="#bdc3c7"
              />

              <Text style={styles.inputLabel}>Observações</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Observações adicionais"
                value={novoFornecedor.observacoes}
                onChangeText={(text) => setNovoFornecedor({ ...novoFornecedor, observacoes: text })}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                placeholderTextColor="#bdc3c7"
              />
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={fecharModal}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.modalSaveButton}
                onPress={salvarFornecedor}
              >
                <Text style={styles.modalSaveText}>
                  {modalEdicao ? 'Atualizar' : 'Salvar'}
                </Text>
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
  addButton: {
    padding: 5,
  },
  searchContainer: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 25,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    height: 40,
    fontSize: 16,
    color: '#2c3e50',
  },
  clearButton: {
    padding: 5,
  },
  content: {
    flex: 1,
  },
  summaryContainer: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  summaryText: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  fornecedorCard: {
    backgroundColor: '#fff',
    marginHorizontal: 10,
    marginVertical: 5,
    borderRadius: 12,
    padding: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  fornecedorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  fornecedorInfo: {
    flex: 1,
  },
  fornecedorNome: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 2,
  },
  fornecedorContato: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  fornecedorActions: {
    flexDirection: 'row',
  },
  actionButton: {
    padding: 8,
    marginLeft: 5,
  },
  fornecedorDetalhes: {
    marginBottom: 15,
  },
  contatoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  contatoTexto: {
    fontSize: 14,
    color: '#34495e',
    marginLeft: 8,
    flex: 1,
  },
  observacoesContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 5,
  },
  observacoesTexto: {
    fontSize: 14,
    color: '#7f8c8d',
    marginLeft: 8,
    flex: 1,
    fontStyle: 'italic',
  },
  estatisticasContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#ecf0f1',
  },
  estatisticaItem: {
    alignItems: 'center',
  },
  estatisticaValor: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#e67e22',
  },
  estatisticaLabel: {
    fontSize: 12,
    color: '#7f8c8d',
    marginTop: 2,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyList: {
    flexGrow: 1,
  },
  emptyText: {
    fontSize: 18,
    color: '#7f8c8d',
    marginTop: 15,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#bdc3c7',
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 40,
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
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
    marginTop: 15,
  },
  input: {
    backgroundColor: '#f8f9fa',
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
    backgroundColor: '#e67e22',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalSaveText: {
    color: '#fff',
    fontWeight: '600',
  },
});

export default FornecedoresScreen;