import { collection, addDoc, updateDoc, deleteDoc, doc, getDocs, getDoc, query, where, orderBy, limit } from 'firebase/firestore';
import { db } from '../config/firebase';
import { calcularCustoReceita } from './receitasService';

// Coleções do Firestore
const PRECOS_COLLECTION = 'precos';
const HISTORICO_PRECOS_COLLECTION = 'historico_precos';
const CONCORRENCIA_COLLECTION = 'concorrencia';
const PRODUTOS_COLLECTION = 'produtos';

// ==================== CÁLCULO DE MARGEM DE LUCRO ====================

/**
 * Calcula a margem de lucro baseada no custo e preço de venda
 */
export const calcularMargemLucro = (custoTotal, precoVenda) => {
  if (!precoVenda || precoVenda <= 0) {
    throw new Error('Preço de venda deve ser maior que zero');
  }
  
  const lucro = precoVenda - custoTotal;
  const margemPercentual = (lucro / precoVenda) * 100;
  const markupPercentual = (lucro / custoTotal) * 100;
  
  return {
    custoTotal,
    precoVenda,
    lucro,
    margemPercentual: Math.round(margemPercentual * 100) / 100,
    markupPercentual: Math.round(markupPercentual * 100) / 100,
    rentabilidade: margemPercentual > 0 ? 'Lucrativo' : 'Prejuízo'
  };
};

/**
 * Calcula preço de venda baseado na margem desejada
 */
export const calcularPrecoVenda = (custoTotal, margemDesejada) => {
  if (!margemDesejada || margemDesejada < 0 || margemDesejada >= 100) {
    throw new Error('Margem desejada deve estar entre 0 e 100%');
  }
  
  const precoVenda = custoTotal / (1 - (margemDesejada / 100));
  
  return {
    custoTotal,
    margemDesejada,
    precoVenda: Math.round(precoVenda * 100) / 100,
    lucroEsperado: precoVenda - custoTotal
  };
};

/**
 * Calcula diferentes cenários de precificação
 */
export const calcularCenariosPrecificacao = (custoTotal) => {
  const cenarios = [
    { nome: 'Conservador', margem: 20 },
    { nome: 'Moderado', margem: 35 },
    { nome: 'Agressivo', margem: 50 },
    { nome: 'Premium', margem: 65 }
  ];
  
  return cenarios.map(cenario => {
    const calculo = calcularPrecoVenda(custoTotal, cenario.margem);
    return {
      ...cenario,
      ...calculo
    };
  });
};

// ==================== ANÁLISE DE CONCORRÊNCIA ====================

/**
 * Adiciona dados de concorrência
 */
export const addConcorrencia = async (dadosConcorrencia) => {
  try {
    const concorrenciaData = {
      ...dadosConcorrencia,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const docRef = await addDoc(collection(db, CONCORRENCIA_COLLECTION), concorrenciaData);
    return { id: docRef.id, ...concorrenciaData };
  } catch (error) {
    console.error('Erro ao adicionar dados de concorrência:', error);
    throw error;
  }
};

/**
 * Busca dados de concorrência por produto
 */
export const getConcorrenciaPorProduto = async (produtoId) => {
  try {
    const concorrenciaRef = collection(db, CONCORRENCIA_COLLECTION);
    const q = query(
      concorrenciaRef, 
      where('produtoId', '==', produtoId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Erro ao buscar concorrência:', error);
    throw error;
  }
};

/**
 * Analisa posicionamento de preço em relação à concorrência
 */
export const analisarPosicionamentoPreco = async (produtoId, meuPreco) => {
  try {
    const dadosConcorrencia = await getConcorrenciaPorProduto(produtoId);
    
    if (dadosConcorrencia.length === 0) {
      return {
        posicionamento: 'Sem dados de concorrência',
        recomendacao: 'Colete dados de concorrência para análise'
      };
    }
    
    const precosConcorrencia = dadosConcorrencia.map(item => item.preco);
    const precoMedio = precosConcorrencia.reduce((a, b) => a + b, 0) / precosConcorrencia.length;
    const precoMinimo = Math.min(...precosConcorrencia);
    const precoMaximo = Math.max(...precosConcorrencia);
    
    let posicionamento = '';
    let recomendacao = '';
    
    if (meuPreco < precoMinimo) {
      posicionamento = 'Abaixo do mercado';
      recomendacao = 'Considere aumentar o preço para melhorar a margem';
    } else if (meuPreco > precoMaximo) {
      posicionamento = 'Acima do mercado';
      recomendacao = 'Preço alto - certifique-se de que o valor justifica';
    } else if (meuPreco < precoMedio) {
      posicionamento = 'Competitivo - abaixo da média';
      recomendacao = 'Bom posicionamento para volume de vendas';
    } else {
      posicionamento = 'Competitivo - acima da média';
      recomendacao = 'Posicionamento premium - foque no valor agregado';
    }
    
    return {
      meuPreco,
      precoMedio: Math.round(precoMedio * 100) / 100,
      precoMinimo,
      precoMaximo,
      posicionamento,
      recomendacao,
      diferencaMedia: Math.round((meuPreco - precoMedio) * 100) / 100,
      percentualDiferenca: Math.round(((meuPreco - precoMedio) / precoMedio) * 100 * 100) / 100
    };
  } catch (error) {
    console.error('Erro ao analisar posicionamento:', error);
    throw error;
  }
};

// ==================== HISTÓRICO DE PREÇOS ====================

/**
 * Adiciona entrada no histórico de preços
 */
export const addHistoricoPreco = async (produtoId, preco, motivo = '') => {
  try {
    const historicoData = {
      produtoId,
      preco,
      motivo,
      timestamp: new Date(),
      createdAt: new Date()
    };
    
    const docRef = await addDoc(collection(db, HISTORICO_PRECOS_COLLECTION), historicoData);
    return { id: docRef.id, ...historicoData };
  } catch (error) {
    console.error('Erro ao adicionar histórico de preço:', error);
    throw error;
  }
};

/**
 * Busca histórico de preços de um produto
 */
export const getHistoricoPrecos = async (produtoId, limitResults = 50) => {
  try {
    const historicoRef = collection(db, HISTORICO_PRECOS_COLLECTION);
    const q = query(
      historicoRef,
      where('produtoId', '==', produtoId),
      orderBy('timestamp', 'desc'),
      limit(limitResults)
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Erro ao buscar histórico de preços:', error);
    throw error;
  }
};

/**
 * Analisa tendência de preços
 */
export const analisarTendenciaPrecos = async (produtoId) => {
  try {
    const historico = await getHistoricoPrecos(produtoId, 10);
    
    if (historico.length < 2) {
      return {
        tendencia: 'Dados insuficientes',
        variacao: 0,
        recomendacao: 'Colete mais dados de histórico'
      };
    }
    
    const precoAtual = historico[0].preco;
    const precoAnterior = historico[1].preco;
    const precoMaisAntigo = historico[historico.length - 1].preco;
    
    const variacaoRecente = ((precoAtual - precoAnterior) / precoAnterior) * 100;
    const variacaoTotal = ((precoAtual - precoMaisAntigo) / precoMaisAntigo) * 100;
    
    let tendencia = '';
    if (variacaoRecente > 5) {
      tendencia = 'Alta recente';
    } else if (variacaoRecente < -5) {
      tendencia = 'Queda recente';
    } else {
      tendencia = 'Estável';
    }
    
    return {
      tendencia,
      variacaoRecente: Math.round(variacaoRecente * 100) / 100,
      variacaoTotal: Math.round(variacaoTotal * 100) / 100,
      precoAtual,
      precoAnterior,
      precoMaisAntigo,
      numeroRegistros: historico.length
    };
  } catch (error) {
    console.error('Erro ao analisar tendência:', error);
    throw error;
  }
};

// ==================== SUGESTÕES AUTOMÁTICAS ====================

/**
 * Gera sugestões automáticas de preço
 */
export const gerarSugestoesPreco = async (produtoId, custoTotal) => {
  try {
    const sugestoes = [];
    
    // Sugestão baseada em margem padrão
    const cenarios = calcularCenariosPrecificacao(custoTotal);
    sugestoes.push({
      tipo: 'Margem Padrão',
      descricao: 'Baseado em margens de mercado',
      opcoes: cenarios
    });
    
    // Sugestão baseada na concorrência
    try {
      const analiseConc = await analisarPosicionamentoPreco(produtoId, custoTotal * 1.3);
      if (analiseConc.precoMedio) {
        sugestoes.push({
          tipo: 'Baseado na Concorrência',
          descricao: 'Preços competitivos do mercado',
          opcoes: [
            {
              nome: 'Competitivo',
              precoVenda: analiseConc.precoMedio,
              margem: ((analiseConc.precoMedio - custoTotal) / analiseConc.precoMedio) * 100
            },
            {
              nome: '5% Abaixo da Média',
              precoVenda: analiseConc.precoMedio * 0.95,
              margem: ((analiseConc.precoMedio * 0.95 - custoTotal) / (analiseConc.precoMedio * 0.95)) * 100
            }
          ]
        });
      }
    } catch (error) {
      console.log('Dados de concorrência não disponíveis');
    }
    
    // Sugestão baseada no histórico
    try {
      const tendencia = await analisarTendenciaPrecos(produtoId);
      if (tendencia.precoAtual) {
        const ajuste = tendencia.variacaoRecente > 0 ? 1.05 : 0.98;
        sugestoes.push({
          tipo: 'Baseado no Histórico',
          descricao: `Tendência: ${tendencia.tendencia}`,
          opcoes: [
            {
              nome: 'Seguir Tendência',
              precoVenda: tendencia.precoAtual * ajuste,
              margem: ((tendencia.precoAtual * ajuste - custoTotal) / (tendencia.precoAtual * ajuste)) * 100
            }
          ]
        });
      }
    } catch (error) {
      console.log('Histórico de preços não disponível');
    }
    
    // Sugestão de preço psicológico
    const precoBase = custoTotal * 1.4; // 40% de margem base
    const precoPsicologico = Math.floor(precoBase) + 0.99;
    sugestoes.push({
      tipo: 'Preço Psicológico',
      descricao: 'Preços que terminam em .99 para maior apelo',
      opcoes: [
        {
          nome: 'Preço Psicológico',
          precoVenda: precoPsicologico,
          margem: ((precoPsicologico - custoTotal) / precoPsicologico) * 100
        }
      ]
    });
    
    return {
      produtoId,
      custoTotal,
      sugestoes,
      geradoEm: new Date()
    };
  } catch (error) {
    console.error('Erro ao gerar sugestões:', error);
    throw error;
  }
};

/**
 * Calcula preço ótimo baseado em múltiplos fatores
 */
export const calcularPrecoOtimo = async (produtoId, custoTotal, objetivos = {}) => {
  try {
    const {
      margemMinima = 20,
      margemMaxima = 60,
      prioridadeVolume = false, // true para volume, false para margem
      considerarConcorrencia = true
    } = objetivos;
    
    let precoOtimo = custoTotal * (1 + margemMinima / 100);
    let justificativa = [];
    
    // Ajuste baseado na concorrência
    if (considerarConcorrencia) {
      try {
        const analiseConc = await analisarPosicionamentoPreco(produtoId, precoOtimo);
        if (analiseConc.precoMedio) {
          if (prioridadeVolume) {
            precoOtimo = Math.min(precoOtimo, analiseConc.precoMedio * 0.95);
            justificativa.push('Ajustado para competitividade (foco em volume)');
          } else {
            precoOtimo = Math.min(precoOtimo, analiseConc.precoMedio * 1.05);
            justificativa.push('Ajustado considerando concorrência (foco em margem)');
          }
        }
      } catch (error) {
        justificativa.push('Concorrência não considerada (dados indisponíveis)');
      }
    }
    
    // Verificar limites de margem
    const margemCalculada = ((precoOtimo - custoTotal) / precoOtimo) * 100;
    if (margemCalculada > margemMaxima) {
      precoOtimo = custoTotal / (1 - margemMaxima / 100);
      justificativa.push(`Limitado à margem máxima de ${margemMaxima}%`);
    }
    
    return {
      precoOtimo: Math.round(precoOtimo * 100) / 100,
      margemFinal: Math.round(((precoOtimo - custoTotal) / precoOtimo) * 100 * 100) / 100,
      lucroUnitario: Math.round((precoOtimo - custoTotal) * 100) / 100,
      justificativa,
      parametrosUsados: objetivos
    };
  } catch (error) {
    console.error('Erro ao calcular preço ótimo:', error);
    throw error;
  }
};

// ==================== RELATÓRIOS DE PRECIFICAÇÃO ====================

/**
 * Gera relatório completo de precificação
 */
export const gerarRelatorioCompleto = async (produtoId, custoTotal, precoAtual) => {
  try {
    const relatorio = {
      produtoId,
      custoTotal,
      precoAtual,
      geradoEm: new Date()
    };
    
    // Análise de margem atual
    relatorio.margemAtual = calcularMargemLucro(custoTotal, precoAtual);
    
    // Cenários de precificação
    relatorio.cenarios = calcularCenariosPrecificacao(custoTotal);
    
    // Análise de concorrência
    try {
      relatorio.concorrencia = await analisarPosicionamentoPreco(produtoId, precoAtual);
    } catch (error) {
      relatorio.concorrencia = { erro: 'Dados não disponíveis' };
    }
    
    // Tendência de preços
    try {
      relatorio.tendencia = await analisarTendenciaPrecos(produtoId);
    } catch (error) {
      relatorio.tendencia = { erro: 'Histórico não disponível' };
    }
    
    // Sugestões automáticas
    relatorio.sugestoes = await gerarSugestoesPreco(produtoId, custoTotal);
    
    // Preço ótimo
    relatorio.precoOtimo = await calcularPrecoOtimo(produtoId, custoTotal);
    
    return relatorio;
  } catch (error) {
    console.error('Erro ao gerar relatório:', error);
    throw error;
  }
};

export default {
  // Margem de lucro
  calcularMargemLucro,
  calcularPrecoVenda,
  calcularCenariosPrecificacao,
  
  // Concorrência
  addConcorrencia,
  getConcorrenciaPorProduto,
  analisarPosicionamentoPreco,
  
  // Histórico
  addHistoricoPreco,
  getHistoricoPrecos,
  analisarTendenciaPrecos,
  
  // Sugestões
  gerarSugestoesPreco,
  calcularPrecoOtimo,
  
  // Relatórios
  gerarRelatorioCompleto
};