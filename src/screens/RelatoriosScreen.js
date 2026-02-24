import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  RefreshControl,
} from 'react-native';
import {
  VictoryChart,
  VictoryLine,
  VictoryArea,
  VictoryBar,
  VictoryAxis,
  VictoryTheme,
  VictoryLabel,
  VictoryPie,
  VictoryContainer,
} from 'victory-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import PrecificacaoService from '../services/PrecificacaoService';

const { width } = Dimensions.get('window');
const chartWidth = width - 40;

const RelatoriosScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [dadosVariacao, setDadosVariacao] = useState([]);
  const [produtosMaiorVariacao, setProdutosMaiorVariacao] = useState([]);
  const [distribuicaoCategorias, setDistribuicaoCategorias] = useState([]);
  const [resumoFinanceiro, setResumoFinanceiro] = useState({
    totalProdutos: 0,
    valorTotalEstoque: 0,
    mediaVariacao: 0,
    produtosAlerta: 0,
  });
  const [periodo, setPeriodo] = useState('7'); // 7, 30, 90 dias

  useEffect(() => {
    carregarDados();
  }, [periodo]);

  const carregarDados = async () => {
    setLoading(true);
    try {
      await Promise.all([
        carregarDadosVariacao(),
        carregarProdutosMaiorVariacao(),
        carregarDistribuicaoCategorias(),
        carregarResumoFinanceiro(),
      ]);
    } catch (error) {
      console.error('Erro ao carregar dados dos relatórios:', error);
    } finally {
      setLoading(false);
    }
  };

  const carregarDadosVariacao = async () => {
    try {
      const relatorio = await PrecificacaoService.relatorioVariacaoPrecos(parseInt(periodo));
      
      // Simular dados de variação por dia (em um app real, viria do banco)
      const dados = [];
      const hoje = new Date();
      
      for (let i = parseInt(periodo) - 1; i >= 0; i--) {
        const data = new Date(hoje);
        data.setDate(data.getDate() - i);
        
        dados.push({
          x: data.getDate(),
          y: Math.random() * 10 - 5, // Variação entre -5% e +5%
          label: `${data.getDate()}/${data.getMonth() + 1}`,
        });
      }
      
      setDadosVariacao(dados);
    } catch (error) {
      console.error('Erro ao carregar dados de variação:', error);
    }
  };

  const carregarProdutosMaiorVariacao = async () => {
    try {
      const produtos = await PrecificacaoService.produtosMaiorVariacao();
      
      // Transformar para formato do gráfico
      const dadosGrafico = produtos.slice(0, 5).map((produto, index) => ({
        x: index + 1,
        y: Math.abs(produto.variacao || 0),
        label: produto.nome.substring(0, 10) + '...',
        produto: produto.nome,
        variacao: produto.variacao || 0,
      }));
      
      setProdutosMaiorVariacao(dadosGrafico);
    } catch (error) {
      console.error('Erro ao carregar produtos com maior variação:', error);
    }
  };

  const carregarDistribuicaoCategorias = async () => {
    try {
      const produtos = await PrecificacaoService.listarProdutos();
      
      // Agrupar por categoria
      const categorias = {};
      produtos.forEach(produto => {
        if (categorias[produto.categoria]) {
          categorias[produto.categoria]++;
        } else {
          categorias[produto.categoria] = 1;
        }
      });
      
      // Transformar para formato do gráfico de pizza
      const cores = ['#3498db', '#e74c3c', '#2ecc71', '#f39c12', '#9b59b6', '#1abc9c', '#34495e'];
      const dadosPizza = Object.keys(categorias).map((categoria, index) => ({
        x: categoria,
        y: categorias[categoria],
        color: cores[index % cores.length],
      }));
      
      setDistribuicaoCategorias(dadosPizza);
    } catch (error) {
      console.error('Erro ao carregar distribuição de categorias:', error);
    }
  };

  const carregarResumoFinanceiro = async () => {
    try {
      const produtos = await PrecificacaoService.listarProdutos();
      
      const totalProdutos = produtos.length;
      const valorTotalEstoque = produtos.reduce((total, produto) => total + produto.precoAtual, 0);
      const produtosComVariacao = produtos.filter(p => p.variacao && Math.abs(p.variacao) > 0);
      const mediaVariacao = produtosComVariacao.length > 0 
        ? produtosComVariacao.reduce((total, p) => total + Math.abs(p.variacao || 0), 0) / produtosComVariacao.length
        : 0;
      const produtosAlerta = produtos.filter(p => p.variacao && Math.abs(p.variacao) > (p.alertaVariacao || 10)).length;
      
      setResumoFinanceiro({
        totalProdutos,
        valorTotalEstoque,
        mediaVariacao,
        produtosAlerta,
      });
    } catch (error) {
      console.error('Erro ao carregar resumo financeiro:', error);
    }
  };

  const renderPeriodoButton = (dias, label) => (
    <TouchableOpacity
      style={[
        styles.periodoButton,
        periodo === dias && styles.periodoButtonActive,
      ]}
      onPress={() => setPeriodo(dias)}
    >
      <Text
        style={[
          styles.periodoButtonText,
          periodo === dias && styles.periodoButtonTextActive,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderResumoCard = (titulo, valor, icone, cor, sufixo = '') => (
    <View style={[styles.resumoCard, { borderLeftColor: cor }]}>
      <View style={styles.resumoHeader}>
        <Icon name={icone} size={24} color={cor} />
        <Text style={styles.resumoTitulo}>{titulo}</Text>
      </View>
      <Text style={[styles.resumoValor, { color: cor }]}>
        {sufixo}{typeof valor === 'number' ? valor.toLocaleString('pt-BR', {
          minimumFractionDigits: sufixo === 'R$ ' ? 2 : 0,
          maximumFractionDigits: sufixo === 'R$ ' ? 2 : 1,
        }) : valor}
      </Text>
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
        <Text style={styles.headerTitle}>Relatórios</Text>
        <TouchableOpacity style={styles.refreshButton} onPress={carregarDados}>
          <Icon name="refresh" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={carregarDados} />
        }
      >
        {/* Resumo Financeiro */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Resumo Geral</Text>
          <View style={styles.resumoGrid}>
            {renderResumoCard(
              'Total de Produtos',
              resumoFinanceiro.totalProdutos,
              'inventory',
              '#3498db'
            )}
            {renderResumoCard(
              'Valor do Estoque',
              resumoFinanceiro.valorTotalEstoque,
              'attach-money',
              '#27ae60',
              'R$ '
            )}
            {renderResumoCard(
              'Variação Média',
              resumoFinanceiro.mediaVariacao,
              'trending-up',
              '#f39c12',
              '',
              '%'
            )}
            {renderResumoCard(
              'Produtos em Alerta',
              resumoFinanceiro.produtosAlerta,
              'warning',
              '#e74c3c'
            )}
          </View>
        </View>

        {/* Seletor de Período */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Período de Análise</Text>
          <View style={styles.periodoContainer}>
            {renderPeriodoButton('7', '7 dias')}
            {renderPeriodoButton('30', '30 dias')}
            {renderPeriodoButton('90', '90 dias')}
          </View>
        </View>

        {/* Gráfico de Variação de Preços */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Variação de Preços - Últimos {periodo} dias</Text>
          <View style={styles.chartContainer}>
            <VictoryChart
              theme={VictoryTheme.material}
              width={chartWidth}
              height={200}
              padding={{ left: 60, top: 20, right: 40, bottom: 40 }}
            >
              <VictoryAxis dependentAxis tickFormat={(t) => `${t}%`} />
              <VictoryAxis />
              <VictoryArea
                data={dadosVariacao}
                style={{
                  data: { fill: '#3498db', fillOpacity: 0.3, stroke: '#3498db', strokeWidth: 2 },
                }}
                animate={{
                  duration: 1000,
                  onLoad: { duration: 500 },
                }}
              />
              <VictoryLine
                data={dadosVariacao}
                style={{
                  data: { stroke: '#3498db', strokeWidth: 3 },
                }}
                animate={{
                  duration: 1000,
                  onLoad: { duration: 500 },
                }}
              />
            </VictoryChart>
          </View>
        </View>

        {/* Produtos com Maior Variação */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Produtos com Maior Variação</Text>
          <View style={styles.chartContainer}>
            <VictoryChart
              theme={VictoryTheme.material}
              width={chartWidth}
              height={250}
              padding={{ left: 80, top: 20, right: 40, bottom: 60 }}
              domainPadding={{ x: 20 }}
            >
              <VictoryAxis dependentAxis tickFormat={(t) => `${t}%`} />
              <VictoryAxis
                tickFormat={() => ''}
                tickLabelComponent={<VictoryLabel angle={-45} />}
              />
              <VictoryBar
                data={produtosMaiorVariacao}
                style={{
                  data: { fill: '#e74c3c' },
                }}
                animate={{
                  duration: 1000,
                  onLoad: { duration: 500 },
                }}
              />
            </VictoryChart>
          </View>
          
          {/* Lista dos produtos */}
          <View style={styles.produtosList}>
            {produtosMaiorVariacao.map((item, index) => (
              <View key={index} style={styles.produtoItem}>
                <Text style={styles.produtoNome}>{item.produto}</Text>
                <Text style={[
                  styles.produtoVariacao,
                  { color: item.variacao >= 0 ? '#e74c3c' : '#27ae60' }
                ]}>
                  {item.variacao >= 0 ? '+' : ''}{item.variacao.toFixed(1)}%
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Distribuição por Categorias */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Distribuição por Categorias</Text>
          <View style={styles.chartContainer}>
            <VictoryPie
              data={distribuicaoCategorias}
              width={chartWidth}
              height={250}
              colorScale={distribuicaoCategorias.map(item => item.color)}
              labelComponent={<VictoryLabel style={{ fontSize: 12, fill: 'white' }} />}
              animate={{
                duration: 1000,
              }}
            />
          </View>
          
          {/* Legenda */}
          <View style={styles.legenda}>
            {distribuicaoCategorias.map((item, index) => (
              <View key={index} style={styles.legendaItem}>
                <View style={[styles.legendaCor, { backgroundColor: item.color }]} />
                <Text style={styles.legendaTexto}>
                  {item.x} ({item.y})
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Espaçamento final */}
        <View style={styles.bottomSpacing} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#8e44ad',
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
  refreshButton: {
    padding: 5,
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
  resumoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  resumoCard: {
    width: '48%',
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    borderLeftWidth: 4,
  },
  resumoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  resumoTitulo: {
    fontSize: 12,
    color: '#7f8c8d',
    marginLeft: 8,
    flex: 1,
  },
  resumoValor: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  periodoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  periodoButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#ecf0f1',
  },
  periodoButtonActive: {
    backgroundColor: '#3498db',
  },
  periodoButtonText: {
    color: '#7f8c8d',
    fontWeight: '600',
  },
  periodoButtonTextActive: {
    color: '#fff',
  },
  chartContainer: {
    alignItems: 'center',
    backgroundColor: '#fafafa',
    borderRadius: 8,
    padding: 10,
  },
  produtosList: {
    marginTop: 15,
  },
  produtoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1',
  },
  produtoNome: {
    fontSize: 14,
    color: '#2c3e50',
    flex: 1,
  },
  produtoVariacao: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  legenda: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 15,
  },
  legendaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 15,
    marginBottom: 8,
  },
  legendaCor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 6,
  },
  legendaTexto: {
    fontSize: 12,
    color: '#7f8c8d',
  },
  bottomSpacing: {
    height: 20,
  },
});

export default RelatoriosScreen;