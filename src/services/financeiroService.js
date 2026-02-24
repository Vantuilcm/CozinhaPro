import { collection, addDoc, updateDoc, deleteDoc, doc, getDocs, getDoc, query, where, orderBy, limit, startAfter, endBefore } from 'firebase/firestore';
import { db } from '../config/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Coleções do Firestore
const TRANSACOES_COLLECTION = 'transacoes_financeiras';
const CATEGORIAS_COLLECTION = 'categorias_financeiras';
const ORCAMENTOS_COLLECTION = 'orcamentos';
const METAS_COLLECTION = 'metas_financeiras';
const RELATORIOS_COLLECTION = 'relatorios_financeiros';

// ==================== FLUXO DE CAIXA ====================

/**
 * Registra uma nova transação financeira
 */
export const registrarTransacao = async (transacaoData) => {
  try {
    const transacao = {
      ...transacaoData,
      data: transacaoData.data || new Date(),
      status: transacaoData.status || 'confirmada',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const docRef = await addDoc(collection(db, TRANSACOES_COLLECTION), transacao);
    return { id: docRef.id, ...transacao };
  } catch (error) {
    console.error('Erro ao registrar transação:', error);
    throw error;
  }
};

/**
 * Busca transações por período
 */
export const getTransacoesPorPeriodo = async (dataInicio, dataFim, filtros = {}) => {
  try {
    const transacoesRef = collection(db, TRANSACOES_COLLECTION);
    let q = query(
      transacoesRef,
      where('data', '>=', dataInicio),
      where('data', '<=', dataFim),
      orderBy('data', 'desc')
    );
    
    const snapshot = await getDocs(q);
    let transacoes = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    // Aplicar filtros adicionais
    if (filtros.tipo) {
      transacoes = transacoes.filter(t => t.tipo === filtros.tipo);
    }
    
    if (filtros.categoria) {
      transacoes = transacoes.filter(t => t.categoria === filtros.categoria);
    }
    
    if (filtros.status) {
      transacoes = transacoes.filter(t => t.status === filtros.status);
    }
    
    return transacoes;
  } catch (error) {
    console.error('Erro ao buscar transações:', error);
    throw error;
  }
};

/**
 * Calcula o saldo atual do fluxo de caixa
 */
export const calcularSaldoAtual = async () => {
  try {
    const hoje = new Date();
    const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    
    const transacoes = await getTransacoesPorPeriodo(inicioMes, hoje);
    
    const receitas = transacoes
      .filter(t => t.tipo === 'receita' && t.status === 'confirmada')
      .reduce((total, t) => total + t.valor, 0);
    
    const despesas = transacoes
      .filter(t => t.tipo === 'despesa' && t.status === 'confirmada')
      .reduce((total, t) => total + t.valor, 0);
    
    const saldoMes = receitas - despesas;
    
    // Buscar saldo anterior (acumulado)
    const saldoAnterior = await getSaldoAnterior(inicioMes);
    const saldoTotal = saldoAnterior + saldoMes;
    
    return {
      saldoTotal,
      saldoMes,
      receitas,
      despesas,
      periodo: { inicio: inicioMes, fim: hoje }
    };
  } catch (error) {
    console.error('Erro ao calcular saldo atual:', error);
    throw error;
  }
};

/**
 * Busca saldo anterior acumulado
 */
export const getSaldoAnterior = async (dataReferencia) => {
  try {
    // Buscar todas as transações anteriores à data de referência
    const transacoesRef = collection(db, TRANSACOES_COLLECTION);
    const q = query(
      transacoesRef,
      where('data', '<', dataReferencia),
      where('status', '==', 'confirmada')
    );
    
    const snapshot = await getDocs(q);
    const transacoes = snapshot.docs.map(doc => doc.data());
    
    const receitas = transacoes
      .filter(t => t.tipo === 'receita')
      .reduce((total, t) => total + t.valor, 0);
    
    const despesas = transacoes
      .filter(t => t.tipo === 'despesa')
      .reduce((total, t) => total + t.valor, 0);
    
    return receitas - despesas;
  } catch (error) {
    console.error('Erro ao buscar saldo anterior:', error);
    return 0;
  }
};

/**
 * Gera projeção de fluxo de caixa
 */
export const gerarProjecaoFluxoCaixa = async (mesesAFrente = 3) => {
  try {
    const hoje = new Date();
    const projecoes = [];
    
    for (let i = 0; i < mesesAFrente; i++) {
      const mesProjecao = new Date(hoje.getFullYear(), hoje.getMonth() + i + 1, 1);
      const fimMes = new Date(mesProjecao.getFullYear(), mesProjecao.getMonth() + 1, 0);
      
      // Buscar transações recorrentes
      const transacoesRecorrentes = await getTransacoesRecorrentes();
      
      // Calcular média histórica
      const mediaHistorica = await calcularMediaHistorica(mesProjecao);
      
      const receitasProjetadas = transacoesRecorrentes
        .filter(t => t.tipo === 'receita')
        .reduce((total, t) => total + t.valor, 0) + mediaHistorica.receitas;
      
      const despesasProjetadas = transacoesRecorrentes
        .filter(t => t.tipo === 'despesa')
        .reduce((total, t) => total + t.valor, 0) + mediaHistorica.despesas;
      
      projecoes.push({
        mes: mesProjecao,
        receitasProjetadas,
        despesasProjetadas,
        saldoProjetado: receitasProjetadas - despesasProjetadas,
        baseadoEm: 'transacoes_recorrentes_e_media_historica'
      });
    }
    
    return {
      projecoes,
      geradoEm: new Date(),
      mesesProjetados: mesesAFrente
    };
  } catch (error) {
    console.error('Erro ao gerar projeção de fluxo de caixa:', error);
    throw error;
  }
};

// ==================== CONTROLE DE CUSTOS ====================

/**
 * Registra um custo operacional
 */
export const registrarCusto = async (custoData) => {
  try {
    const custo = {
      ...custoData,
      tipo: 'despesa',
      categoria: custoData.categoria || 'custo_operacional',
      data: custoData.data || new Date(),
      status: 'confirmada'
    };
    
    return await registrarTransacao(custo);
  } catch (error) {
    console.error('Erro ao registrar custo:', error);
    throw error;
  }
};

/**
 * Analisa custos por categoria
 */
export const analisarCustosPorCategoria = async (dataInicio, dataFim) => {
  try {
    const transacoes = await getTransacoesPorPeriodo(dataInicio, dataFim, { tipo: 'despesa' });
    
    const custosPorCategoria = {};
    
    transacoes.forEach(transacao => {
      const categoria = transacao.categoria || 'sem_categoria';
      if (!custosPorCategoria[categoria]) {
        custosPorCategoria[categoria] = {
          categoria,
          total: 0,
          transacoes: [],
          percentual: 0
        };
      }
      
      custosPorCategoria[categoria].total += transacao.valor;
      custosPorCategoria[categoria].transacoes.push(transacao);
    });
    
    const totalGeral = Object.values(custosPorCategoria)
      .reduce((total, cat) => total + cat.total, 0);
    
    // Calcular percentuais
    Object.values(custosPorCategoria).forEach(categoria => {
      categoria.percentual = totalGeral > 0 ? (categoria.total / totalGeral) * 100 : 0;
    });
    
    return {
      categorias: Object.values(custosPorCategoria)
        .sort((a, b) => b.total - a.total),
      totalGeral,
      periodo: { dataInicio, dataFim }
    };
  } catch (error) {
    console.error('Erro ao analisar custos por categoria:', error);
    throw error;
  }
};

/**
 * Calcula custo médio por período
 */
export const calcularCustoMedio = async (categoria = null, mesesAnalise = 6) => {
  try {
    const hoje = new Date();
    const dataInicio = new Date(hoje.getFullYear(), hoje.getMonth() - mesesAnalise, 1);
    
    const filtros = { tipo: 'despesa' };
    if (categoria) {
      filtros.categoria = categoria;
    }
    
    const transacoes = await getTransacoesPorPeriodo(dataInicio, hoje, filtros);
    
    const custosPorMes = {};
    
    transacoes.forEach(transacao => {
      const mesAno = `${transacao.data.getFullYear()}-${transacao.data.getMonth()}`;
      if (!custosPorMes[mesAno]) {
        custosPorMes[mesAno] = 0;
      }
      custosPorMes[mesAno] += transacao.valor;
    });
    
    const valores = Object.values(custosPorMes);
    const custoMedio = valores.length > 0 ? valores.reduce((a, b) => a + b, 0) / valores.length : 0;
    const custoMaximo = valores.length > 0 ? Math.max(...valores) : 0;
    const custoMinimo = valores.length > 0 ? Math.min(...valores) : 0;
    
    return {
      custoMedio,
      custoMaximo,
      custoMinimo,
      mesesAnalisados: valores.length,
      categoria: categoria || 'todas',
      periodo: { dataInicio, dataFim: hoje }
    };
  } catch (error) {
    console.error('Erro ao calcular custo médio:', error);
    throw error;
  }
};

// ==================== RELATÓRIOS FINANCEIROS ====================

/**
 * Gera relatório DRE (Demonstrativo de Resultado do Exercício)
 */
export const gerarRelatorioDRE = async (dataInicio, dataFim) => {
  try {
    const transacoes = await getTransacoesPorPeriodo(dataInicio, dataFim);
    
    // Separar receitas e despesas
    const receitas = transacoes.filter(t => t.tipo === 'receita' && t.status === 'confirmada');
    const despesas = transacoes.filter(t => t.tipo === 'despesa' && t.status === 'confirmada');
    
    // Calcular totais
    const receitaBruta = receitas.reduce((total, r) => total + r.valor, 0);
    const totalDespesas = despesas.reduce((total, d) => total + d.valor, 0);
    
    // Separar despesas por tipo
    const custosOperacionais = despesas
      .filter(d => ['custo_operacional', 'materia_prima', 'mao_obra'].includes(d.categoria))
      .reduce((total, d) => total + d.valor, 0);
    
    const despesasAdministrativas = despesas
      .filter(d => ['administrativa', 'escritorio', 'contabilidade'].includes(d.categoria))
      .reduce((total, d) => total + d.valor, 0);
    
    const despesasVendas = despesas
      .filter(d => ['marketing', 'vendas', 'comissoes'].includes(d.categoria))
      .reduce((total, d) => total + d.valor, 0);
    
    const outrasReceitas = receitas
      .filter(r => r.categoria !== 'vendas')
      .reduce((total, r) => total + r.valor, 0);
    
    const receitaLiquida = receitaBruta;
    const lucroOperacional = receitaLiquida - custosOperacionais - despesasAdministrativas - despesasVendas;
    const lucroLiquido = lucroOperacional + outrasReceitas;
    
    // Calcular margens
    const margemBruta = receitaBruta > 0 ? ((receitaLiquida - custosOperacionais) / receitaBruta) * 100 : 0;
    const margemOperacional = receitaBruta > 0 ? (lucroOperacional / receitaBruta) * 100 : 0;
    const margemLiquida = receitaBruta > 0 ? (lucroLiquido / receitaBruta) * 100 : 0;
    
    return {
      periodo: { dataInicio, dataFim },
      receitas: {
        receitaBruta,
        receitaLiquida,
        outrasReceitas
      },
      despesas: {
        custosOperacionais,
        despesasAdministrativas,
        despesasVendas,
        totalDespesas
      },
      resultados: {
        lucroOperacional,
        lucroLiquido
      },
      margens: {
        margemBruta,
        margemOperacional,
        margemLiquida
      },
      geradoEm: new Date()
    };
  } catch (error) {
    console.error('Erro ao gerar relatório DRE:', error);
    throw error;
  }
};

/**
 * Gera relatório de fluxo de caixa
 */
export const gerarRelatorioFluxoCaixa = async (dataInicio, dataFim) => {
  try {
    const transacoes = await getTransacoesPorPeriodo(dataInicio, dataFim);
    
    // Agrupar por mês
    const fluxoPorMes = {};
    
    transacoes.forEach(transacao => {
      const mesAno = `${transacao.data.getFullYear()}-${String(transacao.data.getMonth() + 1).padStart(2, '0')}`;
      
      if (!fluxoPorMes[mesAno]) {
        fluxoPorMes[mesAno] = {
          mes: mesAno,
          receitas: 0,
          despesas: 0,
          saldo: 0
        };
      }
      
      if (transacao.tipo === 'receita' && transacao.status === 'confirmada') {
        fluxoPorMes[mesAno].receitas += transacao.valor;
      } else if (transacao.tipo === 'despesa' && transacao.status === 'confirmada') {
        fluxoPorMes[mesAno].despesas += transacao.valor;
      }
    });
    
    // Calcular saldos
    Object.values(fluxoPorMes).forEach(mes => {
      mes.saldo = mes.receitas - mes.despesas;
    });
    
    const mesesOrdenados = Object.values(fluxoPorMes)
      .sort((a, b) => a.mes.localeCompare(b.mes));
    
    // Calcular saldo acumulado
    let saldoAcumulado = await getSaldoAnterior(dataInicio);
    mesesOrdenados.forEach(mes => {
      saldoAcumulado += mes.saldo;
      mes.saldoAcumulado = saldoAcumulado;
    });
    
    return {
      periodo: { dataInicio, dataFim },
      fluxoMensal: mesesOrdenados,
      resumo: {
        totalReceitas: mesesOrdenados.reduce((total, mes) => total + mes.receitas, 0),
        totalDespesas: mesesOrdenados.reduce((total, mes) => total + mes.despesas, 0),
        saldoFinal: saldoAcumulado
      },
      geradoEm: new Date()
    };
  } catch (error) {
    console.error('Erro ao gerar relatório de fluxo de caixa:', error);
    throw error;
  }
};

// ==================== ANÁLISE DE RENTABILIDADE ====================

/**
 * Analisa rentabilidade por produto/receita
 */
export const analisarRentabilidadeProdutos = async (dataInicio, dataFim) => {
  try {
    // Buscar vendas por produto
    const vendas = await getTransacoesPorPeriodo(dataInicio, dataFim, { 
      tipo: 'receita', 
      categoria: 'vendas' 
    });
    
    const rentabilidadePorProduto = {};
    
    for (const venda of vendas) {
      if (!venda.produtoId) continue;
      
      const produtoId = venda.produtoId;
      
      if (!rentabilidadePorProduto[produtoId]) {
        rentabilidadePorProduto[produtoId] = {
          produtoId,
          produto: venda.produto || { nome: 'Produto não identificado' },
          totalVendas: 0,
          quantidadeVendida: 0,
          custoTotal: 0,
          lucroTotal: 0,
          margemLucro: 0,
          ticketMedio: 0
        };
      }
      
      const item = rentabilidadePorProduto[produtoId];
      item.totalVendas += venda.valor;
      item.quantidadeVendida += venda.quantidade || 1;
      
      // Calcular custo (se disponível)
      if (venda.custoUnitario) {
        item.custoTotal += venda.custoUnitario * (venda.quantidade || 1);
      }
    }
    
    // Calcular métricas finais
    Object.values(rentabilidadePorProduto).forEach(item => {
      item.lucroTotal = item.totalVendas - item.custoTotal;
      item.margemLucro = item.totalVendas > 0 ? (item.lucroTotal / item.totalVendas) * 100 : 0;
      item.ticketMedio = item.quantidadeVendida > 0 ? item.totalVendas / item.quantidadeVendida : 0;
    });
    
    return {
      produtos: Object.values(rentabilidadePorProduto)
        .sort((a, b) => b.lucroTotal - a.lucroTotal),
      periodo: { dataInicio, dataFim },
      geradoEm: new Date()
    };
  } catch (error) {
    console.error('Erro ao analisar rentabilidade de produtos:', error);
    throw error;
  }
};

/**
 * Calcula ROI (Return on Investment)
 */
export const calcularROI = async (investimento, dataInicio, dataFim) => {
  try {
    const dre = await gerarRelatorioDRE(dataInicio, dataFim);
    
    const lucroLiquido = dre.resultados.lucroLiquido;
    const roi = investimento > 0 ? ((lucroLiquido - investimento) / investimento) * 100 : 0;
    
    return {
      investimento,
      lucroLiquido,
      roi,
      periodo: { dataInicio, dataFim },
      interpretacao: roi > 0 ? 'Investimento rentável' : 'Investimento não rentável'
    };
  } catch (error) {
    console.error('Erro ao calcular ROI:', error);
    throw error;
  }
};

/**
 * Analisa ponto de equilíbrio
 */
export const calcularPontoEquilibrio = async (custosFixos, margemContribuicao) => {
  try {
    if (margemContribuicao <= 0) {
      throw new Error('Margem de contribuição deve ser maior que zero');
    }
    
    const pontoEquilibrio = custosFixos / (margemContribuicao / 100);
    
    return {
      custosFixos,
      margemContribuicao,
      pontoEquilibrio,
      interpretacao: `É necessário vender R$ ${pontoEquilibrio.toFixed(2)} para cobrir os custos fixos`
    };
  } catch (error) {
    console.error('Erro ao calcular ponto de equilíbrio:', error);
    throw error;
  }
};

// ==================== UTILITÁRIOS ====================

/**
 * Busca transações recorrentes
 */
export const getTransacoesRecorrentes = async () => {
  try {
    const transacoesRef = collection(db, TRANSACOES_COLLECTION);
    const q = query(transacoesRef, where('recorrente', '==', true));
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Erro ao buscar transações recorrentes:', error);
    return [];
  }
};

/**
 * Calcula média histórica de receitas e despesas
 */
export const calcularMediaHistorica = async (mesReferencia, mesesAnalise = 6) => {
  try {
    const dataInicio = new Date(mesReferencia.getFullYear(), mesReferencia.getMonth() - mesesAnalise, 1);
    const dataFim = new Date(mesReferencia.getFullYear(), mesReferencia.getMonth(), 0);
    
    const transacoes = await getTransacoesPorPeriodo(dataInicio, dataFim);
    
    const receitas = transacoes
      .filter(t => t.tipo === 'receita' && t.status === 'confirmada')
      .reduce((total, t) => total + t.valor, 0);
    
    const despesas = transacoes
      .filter(t => t.tipo === 'despesa' && t.status === 'confirmada')
      .reduce((total, t) => total + t.valor, 0);
    
    return {
      receitas: receitas / mesesAnalise,
      despesas: despesas / mesesAnalise
    };
  } catch (error) {
    console.error('Erro ao calcular média histórica:', error);
    return { receitas: 0, despesas: 0 };
  }
};

/**
 * Busca categorias financeiras
 */
export const getCategorias = async () => {
  try {
    const categoriasRef = collection(db, CATEGORIAS_COLLECTION);
    const q = query(categoriasRef, orderBy('nome'));
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Erro ao buscar categorias:', error);
    throw error;
  }
};

export default {
  // Fluxo de caixa
  registrarTransacao,
  getTransacoesPorPeriodo,
  calcularSaldoAtual,
  gerarProjecaoFluxoCaixa,
  
  // Controle de custos
  registrarCusto,
  analisarCustosPorCategoria,
  calcularCustoMedio,
  
  // Relatórios
  gerarRelatorioDRE,
  gerarRelatorioFluxoCaixa,
  
  // Rentabilidade
  analisarRentabilidadeProdutos,
  calcularROI,
  calcularPontoEquilibrio,
  
  // Utilitários
  getCategorias
};