import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import Icon from 'react-native-vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import PrecificacaoService from '../services/PrecificacaoService';

const ConfiguracoesScreen = ({ navigation }) => {
  const [configuracoes, setConfiguracoes] = useState({
    alertasAtivos: true,
    alertaVariacaoGlobal: 10,
    backupAutomatico: true,
    frequenciaBackup: 'diario',
    moedaPadrao: 'BRL',
    formatoData: 'DD/MM/YYYY',
    notificacoesPush: true,
    temaEscuro: false,
    sincronizacaoNuvem: false,
  });
  
  const [modalBackup, setModalBackup] = useState(false);
  const [modalImport, setModalImport] = useState(false);
  const [loading, setLoading] = useState(false);
  const [estatisticas, setEstatisticas] = useState({
    totalProdutos: 0,
    totalReceitas: 0,
    ultimoBackup: null,
    tamanhoBase: '0 KB',
  });

  const frequenciasBackup = [
    { label: 'Diário', value: 'diario' },
    { label: 'Semanal', value: 'semanal' },
    { label: 'Mensal', value: 'mensal' },
    { label: 'Manual', value: 'manual' },
  ];

  const moedas = [
    { label: 'Real (R$)', value: 'BRL' },
    { label: 'Dólar ($)', value: 'USD' },
    { label: 'Euro (€)', value: 'EUR' },
  ];

  const formatosData = [
    { label: 'DD/MM/YYYY', value: 'DD/MM/YYYY' },
    { label: 'MM/DD/YYYY', value: 'MM/DD/YYYY' },
    { label: 'YYYY-MM-DD', value: 'YYYY-MM-DD' },
  ];

  useEffect(() => {
    carregarConfiguracoes();
    carregarEstatisticas();
  }, []);

  const carregarConfiguracoes = async () => {
    try {
      const configSalvas = await AsyncStorage.getItem('@cozinha_pro_config');
      if (configSalvas) {
        setConfiguracoes({ ...configuracoes, ...JSON.parse(configSalvas) });
      }
    } catch (error) {
      console.error('Erro ao carregar configurações:', error);
    }
  };

  const salvarConfiguracoes = async (novasConfig) => {
    try {
      await AsyncStorage.setItem('@cozinha_pro_config', JSON.stringify(novasConfig));
      setConfiguracoes(novasConfig);
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
      Alert.alert('Erro', 'Não foi possível salvar as configurações.');
    }
  };

  const carregarEstatisticas = async () => {
    try {
      const produtos = await PrecificacaoService.listarProdutos();
      const receitas = await PrecificacaoService.listarReceitas();
      const ultimoBackup = await AsyncStorage.getItem('@ultimo_backup');
      
      setEstatisticas({
        totalProdutos: produtos.length,
        totalReceitas: receitas.length,
        ultimoBackup: ultimoBackup ? new Date(ultimoBackup).toLocaleDateString('pt-BR') : 'Nunca',
        tamanhoBase: '2.5 MB', // Simulado
      });
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error);
    }
  };

  const realizarBackup = async () => {
    setLoading(true);
    try {
      await PrecificacaoService.criarBackup();
      await AsyncStorage.setItem('@ultimo_backup', new Date().toISOString());
      
      Alert.alert(
        'Sucesso',
        'Backup realizado com sucesso!',
        [{ text: 'OK', onPress: () => setModalBackup(false) }]
      );
      
      carregarEstatisticas();
    } catch (error) {
      console.error('Erro ao realizar backup:', error);
      Alert.alert('Erro', 'Não foi possível realizar o backup.');
    } finally {
      setLoading(false);
    }
  };

  const limparDados = () => {
    Alert.alert(
      'Confirmar Limpeza',
      'Esta ação irá remover TODOS os dados do aplicativo. Esta ação não pode ser desfeita.\n\nDeseja continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpar Dados',
          style: 'destructive',
          onPress: async () => {
            try {
              // Aqui você implementaria a limpeza real do banco
              await AsyncStorage.clear();
              Alert.alert('Sucesso', 'Dados limpos com sucesso!');
              carregarEstatisticas();
            } catch (error) {
              Alert.alert('Erro', 'Não foi possível limpar os dados.');
            }
          },
        },
      ]
    );
  };

  const exportarDados = () => {
    Alert.alert(
      'Exportar Dados',
      'Os dados serão exportados em formato JSON. Escolha onde salvar o arquivo.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Exportar',
          onPress: () => {
            // Implementar exportação real
            Alert.alert('Info', 'Funcionalidade em desenvolvimento.');
          },
        },
      ]
    );
  };

  const renderConfigSwitch = (titulo, descricao, chave, icone) => (
    <View style={styles.configItem}>
      <View style={styles.configLeft}>
        <Icon name={icone} size={24} color="#3498db" style={styles.configIcon} />
        <View style={styles.configTexts}>
          <Text style={styles.configTitulo}>{titulo}</Text>
          <Text style={styles.configDescricao}>{descricao}</Text>
        </View>
      </View>
      <Switch
        value={configuracoes[chave]}
        onValueChange={(value) => {
          const novasConfig = { ...configuracoes, [chave]: value };
          salvarConfiguracoes(novasConfig);
        }}
        trackColor={{ false: '#ddd', true: '#3498db' }}
        thumbColor={configuracoes[chave] ? '#fff' : '#f4f3f4'}
      />
    </View>
  );

  const renderConfigPicker = (titulo, descricao, chave, opcoes, icone) => (
    <View style={styles.configItem}>
      <View style={styles.configLeft}>
        <Icon name={icone} size={24} color="#3498db" style={styles.configIcon} />
        <View style={styles.configTexts}>
          <Text style={styles.configTitulo}>{titulo}</Text>
          <Text style={styles.configDescricao}>{descricao}</Text>
        </View>
      </View>
      <View style={styles.pickerContainer}>
        <Picker
          selectedValue={configuracoes[chave]}
          onValueChange={(value) => {
            const novasConfig = { ...configuracoes, [chave]: value };
            salvarConfiguracoes(novasConfig);
          }}
          style={styles.picker}
        >
          {opcoes.map((opcao, index) => (
            <Picker.Item key={index} label={opcao.label} value={opcao.value} />
          ))}
        </Picker>
      </View>
    </View>
  );

  const renderConfigInput = (titulo, descricao, chave, icone, sufixo = '') => (
    <View style={styles.configItem}>
      <View style={styles.configLeft}>
        <Icon name={icone} size={24} color="#3498db" style={styles.configIcon} />
        <View style={styles.configTexts}>
          <Text style={styles.configTitulo}>{titulo}</Text>
          <Text style={styles.configDescricao}>{descricao}</Text>
        </View>
      </View>
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.configInput}
          value={configuracoes[chave].toString()}
          onChangeText={(value) => {
            const novasConfig = { ...configuracoes, [chave]: parseFloat(value) || 0 };
            salvarConfiguracoes(novasConfig);
          }}
          keyboardType="numeric"
          placeholder="0"
        />
        {sufixo && <Text style={styles.inputSufixo}>{sufixo}</Text>}
      </View>
    </View>
  );

  const renderEstatistica = (titulo, valor, icone, cor) => (
    <View style={[styles.estatisticaCard, { borderLeftColor: cor }]}>
      <Icon name={icone} size={24} color={cor} />
      <View style={styles.estatisticaTexts}>
        <Text style={styles.estatisticaTitulo}>{titulo}</Text>
        <Text style={[styles.estatisticaValor, { color: cor }]}>{valor}</Text>
      </View>
    </View>
  );

  const renderActionButton = (titulo, descricao, icone, cor, onPress, destrutivo = false) => (
    <TouchableOpacity
      style={[styles.actionButton, destrutivo && styles.actionButtonDestructive]}
      onPress={onPress}
    >
      <Icon name={icone} size={24} color={destrutivo ? '#e74c3c' : cor} />
      <View style={styles.actionTexts}>
        <Text style={[styles.actionTitulo, destrutivo && styles.actionTituloDestructive]}>
          {titulo}
        </Text>
        <Text style={[styles.actionDescricao, destrutivo && styles.actionDescricaoDestructive]}>
          {descricao}
        </Text>
      </View>
      <Icon name="chevron-right" size={20} color={destrutivo ? '#e74c3c' : '#bdc3c7'} />
    </TouchableOpacity>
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
        <Text style={styles.headerTitle}>Configurações</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Estatísticas */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Estatísticas do Sistema</Text>
          <View style={styles.estatisticasGrid}>
            {renderEstatistica('Produtos', estatisticas.totalProdutos, 'inventory', '#3498db')}
            {renderEstatistica('Receitas', estatisticas.totalReceitas, 'restaurant', '#e67e22')}
            {renderEstatistica('Último Backup', estatisticas.ultimoBackup, 'backup', '#27ae60')}
            {renderEstatistica('Tamanho da Base', estatisticas.tamanhoBase, 'storage', '#9b59b6')}
          </View>
        </View>

        {/* Alertas e Notificações */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alertas e Notificações</Text>
          {renderConfigSwitch(
            'Alertas Ativos',
            'Receber alertas de variação de preços',
            'alertasAtivos',
            'notifications'
          )}
          {renderConfigInput(
            'Variação Global de Alerta',
            'Percentual padrão para alertas',
            'alertaVariacaoGlobal',
            'trending-up',
            '%'
          )}
          {renderConfigSwitch(
            'Notificações Push',
            'Receber notificações no dispositivo',
            'notificacoesPush',
            'notifications-active'
          )}
        </View>

        {/* Backup e Sincronização */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Backup e Sincronização</Text>
          {renderConfigSwitch(
            'Backup Automático',
            'Realizar backup automaticamente',
            'backupAutomatico',
            'backup'
          )}
          {renderConfigPicker(
            'Frequência do Backup',
            'Com que frequência fazer backup',
            'frequenciaBackup',
            frequenciasBackup,
            'schedule'
          )}
          {renderConfigSwitch(
            'Sincronização na Nuvem',
            'Sincronizar dados com a nuvem',
            'sincronizacaoNuvem',
            'cloud'
          )}
        </View>

        {/* Preferências Gerais */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferências Gerais</Text>
          {renderConfigPicker(
            'Moeda Padrão',
            'Moeda utilizada nos cálculos',
            'moedaPadrao',
            moedas,
            'attach-money'
          )}
          {renderConfigPicker(
            'Formato de Data',
            'Como exibir as datas',
            'formatoData',
            formatosData,
            'date-range'
          )}
          {renderConfigSwitch(
            'Tema Escuro',
            'Usar tema escuro no aplicativo',
            'temaEscuro',
            'dark-mode'
          )}
        </View>

        {/* Ações do Sistema */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ações do Sistema</Text>
          {renderActionButton(
            'Realizar Backup',
            'Criar backup manual dos dados',
            'backup',
            '#27ae60',
            () => setModalBackup(true)
          )}
          {renderActionButton(
            'Exportar Dados',
            'Exportar dados em formato JSON',
            'file-download',
            '#3498db',
            exportarDados
          )}
          {renderActionButton(
            'Importar Dados',
            'Importar dados de um arquivo',
            'file-upload',
            '#f39c12',
            () => setModalImport(true)
          )}
          {renderActionButton(
            'Limpar Todos os Dados',
            'Remove todos os dados do aplicativo',
            'delete-forever',
            '#e74c3c',
            limparDados,
            true
          )}
        </View>

        {/* Informações do App */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sobre o Aplicativo</Text>
          <View style={styles.infoContainer}>
            <Text style={styles.infoText}>Cozinha Pro - Controle Inteligente</Text>
            <Text style={styles.infoVersion}>Versão 1.0.0</Text>
            <Text style={styles.infoDescription}>
              Sistema completo de gestão para restaurantes e cozinhas profissionais.
            </Text>
          </View>
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Modal de Backup */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalBackup}
        onRequestClose={() => setModalBackup(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Realizar Backup</Text>
              <TouchableOpacity onPress={() => setModalBackup(false)}>
                <Icon name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Icon name="backup" size={48} color="#27ae60" style={styles.modalIcon} />
              <Text style={styles.modalText}>
                O backup incluirá todos os produtos, receitas, histórico de preços e configurações.
              </Text>
              <Text style={styles.modalSubtext}>
                Último backup: {estatisticas.ultimoBackup}
              </Text>
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setModalBackup(false)}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalConfirmButton, loading && styles.modalButtonDisabled]}
                onPress={realizarBackup}
                disabled={loading}
              >
                <Text style={styles.modalConfirmText}>
                  {loading ? 'Realizando...' : 'Realizar Backup'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal de Importação */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalImport}
        onRequestClose={() => setModalImport(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Importar Dados</Text>
              <TouchableOpacity onPress={() => setModalImport(false)}>
                <Icon name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Icon name="file-upload" size={48} color="#f39c12" style={styles.modalIcon} />
              <Text style={styles.modalText}>
                Selecione um arquivo de backup para importar os dados.
              </Text>
              <Text style={styles.modalWarning}>
                ⚠️ Esta ação substituirá todos os dados atuais.
              </Text>
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setModalImport(false)}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.modalConfirmButton}
                onPress={() => {
                  Alert.alert('Info', 'Funcionalidade em desenvolvimento.');
                  setModalImport(false);
                }}
              >
                <Text style={styles.modalConfirmText}>Selecionar Arquivo</Text>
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
    backgroundColor: '#34495e',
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
  section: {
    backgroundColor: '#fff',
    margin: 10,
    borderRadius: 12,
    padding: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 15,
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
    flexDirection: 'row',
    alignItems: 'center',
  },
  estatisticaTexts: {
    marginLeft: 10,
    flex: 1,
  },
  estatisticaTitulo: {
    fontSize: 12,
    color: '#7f8c8d',
    marginBottom: 2,
  },
  estatisticaValor: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  configItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1',
  },
  configLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  configIcon: {
    marginRight: 15,
  },
  configTexts: {
    flex: 1,
  },
  configTitulo: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  configDescricao: {
    fontSize: 12,
    color: '#7f8c8d',
    marginTop: 2,
  },
  pickerContainer: {
    backgroundColor: '#f8f9fa',
    borderRadius: 6,
    minWidth: 120,
  },
  picker: {
    height: 40,
    width: 120,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 6,
    paddingHorizontal: 10,
  },
  configInput: {
    height: 40,
    minWidth: 60,
    textAlign: 'center',
    fontSize: 16,
    color: '#2c3e50',
  },
  inputSufixo: {
    fontSize: 14,
    color: '#7f8c8d',
    marginLeft: 5,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1',
  },
  actionButtonDestructive: {
    backgroundColor: '#fdf2f2',
    marginHorizontal: -20,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginBottom: 5,
  },
  actionTexts: {
    flex: 1,
    marginLeft: 15,
  },
  actionTitulo: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  actionTituloDestructive: {
    color: '#e74c3c',
  },
  actionDescricao: {
    fontSize: 12,
    color: '#7f8c8d',
    marginTop: 2,
  },
  actionDescricaoDestructive: {
    color: '#e74c3c',
  },
  infoContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  infoText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 5,
  },
  infoVersion: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 10,
  },
  infoDescription: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
    lineHeight: 20,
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
  modalBody: {
    alignItems: 'center',
    marginBottom: 20,
  },
  modalIcon: {
    marginBottom: 15,
  },
  modalText: {
    fontSize: 16,
    color: '#2c3e50',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 10,
  },
  modalSubtext: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  modalWarning: {
    fontSize: 14,
    color: '#e74c3c',
    textAlign: 'center',
    marginTop: 10,
    fontWeight: '600',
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
    backgroundColor: '#27ae60',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalButtonDisabled: {
    backgroundColor: '#bdc3c7',
  },
  modalConfirmText: {
    color: '#fff',
    fontWeight: '600',
  },
});

export default ConfiguracoesScreen;