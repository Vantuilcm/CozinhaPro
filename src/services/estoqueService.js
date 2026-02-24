import { collection, addDoc, updateDoc, deleteDoc, doc, getDocs, getDoc, query, where, orderBy, limit, increment, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Coleções do Firestore
const ESTOQUE_COLLECTION = 'estoque';
const MOVIMENTACOES_COLLECTION = 'movimentacoes_estoque';
const PRODUTOS_COLLECTION = 'produtos';
const FORNECEDORES_COLLECTION = 'fornecedores';
const ALERTAS_COLLECTION = 'alertas_estoque';

// ==================== GESTÃO DE PRODUTOS NO ESTOQUE ====================

/**
 * Busca todos os produtos no estoque
 */
export const getProdutosEstoque = async () => {
  try {
    const estoqueRef = collection(db, ESTOQUE_COLLECTION);
    const q = query(estoqueRef, orderBy('produto.nome'));
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Erro ao buscar produtos do estoque:', error);
    throw error;
  }
};

/**
 * Busca um produto específico no estoque
 */
export const getProdutoEstoque = async (produtoId) => {
  try {
    const estoqueRef = collection(db, ESTOQUE_COLLECTION);
    const q = query(estoqueRef, where('produtoId', '==', produtoId));
    const snapshot = await getDocs(q);
    
    if (!snapshot.empty) {
      const doc = snapshot.docs[0];
      return { id: doc.id, ...doc.data() };
    }
    
    return null;
  } catch (error) {
    console.error('Erro ao buscar produto no estoque:', error);
    throw error;
  }
};

/**
 * Adiciona um novo produto ao estoque
 */
export const addProdutoEstoque = async (produtoData) => {
  try {
    const estoqueData = {
      produtoId: produtoData.produtoId,
      produto: produtoData.produto,
      quantidadeAtual: produtoData.quantidadeInicial || 0,
      quantidadeMinima: produtoData.quantidadeMinima || 10,
      quantidadeMaxima: produtoData.quantidadeMaxima || 1000,
      unidadeMedida: produtoData.unidadeMedida,
      localizacao: produtoData.localizacao || '',
      lote: produtoData.lote || '',
      dataValidade: produtoData.dataValidade || null,
      custoUnitario: produtoData.custoUnitario || 0,
      valorTotal: (produtoData.quantidadeInicial || 0) * (produtoData.custoUnitario || 0),
      status: 'ativo',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const docRef = await addDoc(collection(db, ESTOQUE_COLLECTION), estoqueData);
    
    // Registra movimentação inicial
    await registrarMovimentacao({
      produtoId: produtoData.produtoId,
      tipo: 'entrada',
      quantidade: produtoData.quantidadeInicial || 0,
      motivo: 'Estoque inicial',
      custoUnitario: produtoData.custoUnitario || 0,
      valorTotal: (produtoData.quantidadeInicial || 0) * (produtoData.custoUnitario || 0)
    });
    
    return { id: docRef.id, ...estoqueData };
  } catch (error) {
    console.error('Erro ao adicionar produto ao estoque:', error);
    throw error;
  }
};

// ==================== ENTRADA E SAÍDA DE PRODUTOS ====================

/**
 * Registra entrada de produtos no estoque
 */
export const entradaProduto = async (movimentacaoData) => {
  try {
    const { produtoId, quantidade, custoUnitario, motivo, fornecedorId, numeroNota, lote, dataValidade } = movimentacaoData;
    
    // Busca o produto no estoque
    const produtoEstoque = await getProdutoEstoque(produtoId);
    
    if (!produtoEstoque) {
      throw new Error('Produto não encontrado no estoque');
    }
    
    // Calcula novos valores
    const novaQuantidade = produtoEstoque.quantidadeAtual + quantidade;
    const valorMovimentacao = quantidade * custoUnitario;
    const novoValorTotal = produtoEstoque.valorTotal + valorMovimentacao;
    const novoCustoMedio = novoValorTotal / novaQuantidade;
    
    // Atualiza o estoque
    const estoqueRef = doc(db, ESTOQUE_COLLECTION, produtoEstoque.id);
    await updateDoc(estoqueRef, {
      quantidadeAtual: novaQuantidade,
      custoUnitario: novoCustoMedio,
      valorTotal: novoValorTotal,
      lote: lote || produtoEstoque.lote,
      dataValidade: dataValidade || produtoEstoque.dataValidade,
      updatedAt: new Date()
    });
    
    // Registra a movimentação
    const movimentacao = await registrarMovimentacao({
      produtoId,
      tipo: 'entrada',
      quantidade,
      custoUnitario,
      valorTotal: valorMovimentacao,
      motivo: motivo || 'Entrada de estoque',
      fornecedorId,
      numeroNota,
      lote,
      dataValidade,
      quantidadeAnterior: produtoEstoque.quantidadeAtual,
      quantidadeNova: novaQuantidade
    });
    
    // Verifica alertas
    await verificarAlertas(produtoId, novaQuantidade);
    
    return {
      movimentacao,
      estoqueAtualizado: {
        quantidadeAtual: novaQuantidade,
        custoUnitario: novoCustoMedio,
        valorTotal: novoValorTotal
      }
    };
  } catch (error) {
    console.error('Erro na entrada de produto:', error);
    throw error;
  }
};

/**
 * Registra saída de produtos do estoque
 */
export const saidaProduto = async (movimentacaoData) => {
  try {
    const { produtoId, quantidade, motivo, receitaId, vendaId } = movimentacaoData;
    
    // Busca o produto no estoque
    const produtoEstoque = await getProdutoEstoque(produtoId);
    
    if (!produtoEstoque) {
      throw new Error('Produto não encontrado no estoque');
    }
    
    if (produtoEstoque.quantidadeAtual < quantidade) {
      throw new Error('Quantidade insuficiente em estoque');
    }
    
    // Calcula novos valores
    const novaQuantidade = produtoEstoque.quantidadeAtual - quantidade;
    const valorMovimentacao = quantidade * produtoEstoque.custoUnitario;
    const novoValorTotal = produtoEstoque.valorTotal - valorMovimentacao;
    
    // Atualiza o estoque
    const estoqueRef = doc(db, ESTOQUE_COLLECTION, produtoEstoque.id);
    await updateDoc(estoqueRef, {
      quantidadeAtual: novaQuantidade,
      valorTotal: novoValorTotal,
      updatedAt: new Date()
    });
    
    // Registra a movimentação
    const movimentacao = await registrarMovimentacao({
      produtoId,
      tipo: 'saida',
      quantidade,
      custoUnitario: produtoEstoque.custoUnitario,
      valorTotal: valorMovimentacao,
      motivo: motivo || 'Saída de estoque',
      receitaId,
      vendaId,
      quantidadeAnterior: produtoEstoque.quantidadeAtual,
      quantidadeNova: novaQuantidade
    });
    
    // Verifica alertas
    await verificarAlertas(produtoId, novaQuantidade);
    
    return {
      movimentacao,
      estoqueAtualizado: {
        quantidadeAtual: novaQuantidade,
        valorTotal: novoValorTotal
      }
    };
  } catch (error) {
    console.error('Erro na saída de produto:', error);
    throw error;
  }
};

/**
 * Registra uma movimentação no histórico
 */
export const registrarMovimentacao = async (movimentacaoData) => {
  try {
    const movimentacao = {
      ...movimentacaoData,
      timestamp: new Date(),
      createdAt: new Date()
    };
    
    const docRef = await addDoc(collection(db, MOVIMENTACOES_COLLECTION), movimentacao);
    return { id: docRef.id, ...movimentacao };
  } catch (error) {
    console.error('Erro ao registrar movimentação:', error);
    throw error;
  }
};

// ==================== ALERTAS DE ESTOQUE ====================

/**
 * Verifica e gera alertas de estoque baixo
 */
export const verificarAlertas = async (produtoId, quantidadeAtual) => {
  try {
    const produtoEstoque = await getProdutoEstoque(produtoId);
    
    if (!produtoEstoque) return;
    
    const alertas = [];
    
    // Alerta de estoque baixo
    if (quantidadeAtual <= produtoEstoque.quantidadeMinima) {
      alertas.push({
        tipo: 'estoque_baixo',
        prioridade: quantidadeAtual === 0 ? 'critica' : 'alta',
        mensagem: quantidadeAtual === 0 
          ? `Produto ${produtoEstoque.produto.nome} está em falta!`
          : `Produto ${produtoEstoque.produto.nome} com estoque baixo (${quantidadeAtual} ${produtoEstoque.unidadeMedida})`,
        produtoId,
        quantidadeAtual,
        quantidadeMinima: produtoEstoque.quantidadeMinima
      });
    }
    
    // Alerta de validade próxima (30 dias)
    if (produtoEstoque.dataValidade) {
      const hoje = new Date();
      const dataValidade = new Date(produtoEstoque.dataValidade);
      const diasParaVencer = Math.ceil((dataValidade - hoje) / (1000 * 60 * 60 * 24));
      
      if (diasParaVencer <= 30 && diasParaVencer > 0) {
        alertas.push({
          tipo: 'validade_proxima',
          prioridade: diasParaVencer <= 7 ? 'alta' : 'media',
          mensagem: `Produto ${produtoEstoque.produto.nome} vence em ${diasParaVencer} dias`,
          produtoId,
          dataValidade: produtoEstoque.dataValidade,
          diasParaVencer
        });
      } else if (diasParaVencer <= 0) {
        alertas.push({
          tipo: 'produto_vencido',
          prioridade: 'critica',
          mensagem: `Produto ${produtoEstoque.produto.nome} está vencido!`,
          produtoId,
          dataValidade: produtoEstoque.dataValidade
        });
      }
    }
    
    // Salva os alertas
    for (const alerta of alertas) {
      await salvarAlerta(alerta);
    }
    
    return alertas;
  } catch (error) {
    console.error('Erro ao verificar alertas:', error);
    throw error;
  }
};

/**
 * Salva um alerta no banco de dados
 */
export const salvarAlerta = async (alertaData) => {
  try {
    const alerta = {
      ...alertaData,
      status: 'ativo',
      visualizado: false,
      createdAt: new Date()
    };
    
    const docRef = await addDoc(collection(db, ALERTAS_COLLECTION), alerta);
    return { id: docRef.id, ...alerta };
  } catch (error) {
    console.error('Erro ao salvar alerta:', error);
    throw error;
  }
};

/**
 * Busca alertas ativos
 */
export const getAlertasAtivos = async () => {
  try {
    const alertasRef = collection(db, ALERTAS_COLLECTION);
    const q = query(
      alertasRef, 
      where('status', '==', 'ativo'),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Erro ao buscar alertas:', error);
    throw error;
  }
};

/**
 * Marca um alerta como visualizado
 */
export const marcarAlertaVisualizado = async (alertaId) => {
  try {
    const alertaRef = doc(db, ALERTAS_COLLECTION, alertaId);
    await updateDoc(alertaRef, {
      visualizado: true,
      visualizadoEm: new Date()
    });
    
    return { success: true };
  } catch (error) {
    console.error('Erro ao marcar alerta como visualizado:', error);
    throw error;
  }
};

// ==================== RELATÓRIOS DE MOVIMENTAÇÃO ====================

/**
 * Gera relatório de movimentações por período
 */
export const getRelatorioMovimentacoes = async (dataInicio, dataFim, filtros = {}) => {
  try {
    const movimentacoesRef = collection(db, MOVIMENTACOES_COLLECTION);
    let q = query(
      movimentacoesRef,
      where('timestamp', '>=', dataInicio),
      where('timestamp', '<=', dataFim),
      orderBy('timestamp', 'desc')
    );
    
    const snapshot = await getDocs(q);
    let movimentacoes = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    // Aplicar filtros adicionais
    if (filtros.tipo) {
      movimentacoes = movimentacoes.filter(m => m.tipo === filtros.tipo);
    }
    
    if (filtros.produtoId) {
      movimentacoes = movimentacoes.filter(m => m.produtoId === filtros.produtoId);
    }
    
    // Calcular estatísticas
    const estatisticas = {
      totalMovimentacoes: movimentacoes.length,
      totalEntradas: movimentacoes.filter(m => m.tipo === 'entrada').length,
      totalSaidas: movimentacoes.filter(m => m.tipo === 'saida').length,
      valorTotalEntradas: movimentacoes
        .filter(m => m.tipo === 'entrada')
        .reduce((total, m) => total + (m.valorTotal || 0), 0),
      valorTotalSaidas: movimentacoes
        .filter(m => m.tipo === 'saida')
        .reduce((total, m) => total + (m.valorTotal || 0), 0)
    };
    
    return {
      movimentacoes,
      estatisticas,
      periodo: { dataInicio, dataFim }
    };
  } catch (error) {
    console.error('Erro ao gerar relatório de movimentações:', error);
    throw error;
  }
};

/**
 * Gera relatório de produtos com baixo estoque
 */
export const getRelatorioBaixoEstoque = async () => {
  try {
    const produtos = await getProdutosEstoque();
    
    const produtosBaixoEstoque = produtos.filter(produto => 
      produto.quantidadeAtual <= produto.quantidadeMinima
    );
    
    return {
      produtos: produtosBaixoEstoque,
      total: produtosBaixoEstoque.length,
      geradoEm: new Date()
    };
  } catch (error) {
    console.error('Erro ao gerar relatório de baixo estoque:', error);
    throw error;
  }
};

/**
 * Gera relatório de produtos próximos ao vencimento
 */
export const getRelatorioVencimento = async (diasAntecedencia = 30) => {
  try {
    const produtos = await getProdutosEstoque();
    const hoje = new Date();
    const dataLimite = new Date(hoje.getTime() + (diasAntecedencia * 24 * 60 * 60 * 1000));
    
    const produtosVencimento = produtos.filter(produto => {
      if (!produto.dataValidade) return false;
      
      const dataValidade = new Date(produto.dataValidade);
      return dataValidade <= dataLimite;
    }).map(produto => {
      const dataValidade = new Date(produto.dataValidade);
      const diasParaVencer = Math.ceil((dataValidade - hoje) / (1000 * 60 * 60 * 24));
      
      return {
        ...produto,
        diasParaVencer,
        status: diasParaVencer <= 0 ? 'vencido' : diasParaVencer <= 7 ? 'critico' : 'atencao'
      };
    });
    
    return {
      produtos: produtosVencimento,
      total: produtosVencimento.length,
      vencidos: produtosVencimento.filter(p => p.status === 'vencido').length,
      criticos: produtosVencimento.filter(p => p.status === 'critico').length,
      geradoEm: new Date()
    };
  } catch (error) {
    console.error('Erro ao gerar relatório de vencimento:', error);
    throw error;
  }
};

// ==================== INTEGRAÇÃO COM FORNECEDORES ====================

/**
 * Busca fornecedores
 */
export const getFornecedores = async () => {
  try {
    const fornecedoresRef = collection(db, FORNECEDORES_COLLECTION);
    const q = query(fornecedoresRef, orderBy('nome'));
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Erro ao buscar fornecedores:', error);
    throw error;
  }
};

/**
 * Adiciona um novo fornecedor
 */
export const addFornecedor = async (fornecedorData) => {
  try {
    const fornecedor = {
      ...fornecedorData,
      status: 'ativo',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const docRef = await addDoc(collection(db, FORNECEDORES_COLLECTION), fornecedor);
    return { id: docRef.id, ...fornecedor };
  } catch (error) {
    console.error('Erro ao adicionar fornecedor:', error);
    throw error;
  }
};

/**
 * Gera sugestão de pedido baseado no estoque baixo
 */
export const gerarSugestaoPedido = async (fornecedorId = null) => {
  try {
    const produtosBaixoEstoque = await getRelatorioBaixoEstoque();
    
    let produtosPedido = produtosBaixoEstoque.produtos;
    
    // Filtrar por fornecedor se especificado
    if (fornecedorId) {
      produtosPedido = produtosPedido.filter(produto => 
        produto.fornecedorPrincipal === fornecedorId
      );
    }
    
    // Calcular quantidade sugerida para pedido
    const itensPedido = produtosPedido.map(produto => {
      const quantidadeSugerida = produto.quantidadeMaxima - produto.quantidadeAtual;
      const valorEstimado = quantidadeSugerida * produto.custoUnitario;
      
      return {
        produtoId: produto.produtoId,
        produto: produto.produto,
        quantidadeAtual: produto.quantidadeAtual,
        quantidadeMinima: produto.quantidadeMinima,
        quantidadeMaxima: produto.quantidadeMaxima,
        quantidadeSugerida,
        custoUnitario: produto.custoUnitario,
        valorEstimado
      };
    });
    
    const valorTotalPedido = itensPedido.reduce((total, item) => total + item.valorEstimado, 0);
    
    return {
      fornecedorId,
      itens: itensPedido,
      totalItens: itensPedido.length,
      valorTotal: valorTotalPedido,
      geradoEm: new Date()
    };
  } catch (error) {
    console.error('Erro ao gerar sugestão de pedido:', error);
    throw error;
  }
};

export default {
  // Gestão de produtos
  getProdutosEstoque,
  getProdutoEstoque,
  addProdutoEstoque,
  
  // Movimentações
  entradaProduto,
  saidaProduto,
  registrarMovimentacao,
  
  // Alertas
  verificarAlertas,
  getAlertasAtivos,
  marcarAlertaVisualizado,
  
  // Relatórios
  getRelatorioMovimentacoes,
  getRelatorioBaixoEstoque,
  getRelatorioVencimento,
  
  // Fornecedores
  getFornecedores,
  addFornecedor,
  gerarSugestaoPedido
};