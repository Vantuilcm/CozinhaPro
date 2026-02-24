// Exportações centralizadas dos serviços

// Serviços de autenticação
export { default as authService } from './authService';

// Serviços de receitas
export { default as receitasService } from './receitasService';
export {
  getIngredientes,
  addIngrediente,
  updateIngrediente,
  calcularCustoReceita,
  calcularCustoPorPorcao,
  ajustarPorcoes,
  calcularNutricaoPorPorcao,
  getReceitas,
  getReceitaById,
  addReceita,
  updateReceita,
  deleteReceita,
  getReceitasPorCategoria,
  duplicarReceita
} from './receitasService';

// Serviços de precificação
export { default as precificacaoService } from './precificacaoService';
export {
  calcularMargemLucro,
  calcularPrecoVenda,
  analisarCenariosPrecificacao,
  addConcorrente,
  getConcorrentes,
  updateConcorrente,
  deleteConcorrente,
  addHistoricoPreco,
  getHistoricoPrecos,
  analisarTendenciaPrecos,
  gerarSugestaoPreco,
  calcularPrecoOtimo,
  gerarRelatorioPrecificacao
} from './precificacaoService';

// Serviços de estoque
export { default as estoqueService } from './estoqueService';
export {
  getProdutosEstoque,
  addProdutoEstoque,
  entradaProduto,
  saidaProduto,
  registrarMovimentacao,
  verificarAlertas,
  salvarAlerta,
  getAlertasAtivos,
  marcarAlertaVisualizado,
  gerarRelatorioMovimentacao,
  gerarRelatorioEstoqueBaixo,
  gerarRelatorioVencimento,
  getFornecedores,
  addFornecedor,
  gerarSugestoesPedido
} from './estoqueService';

// Serviços financeiros
export { default as financeiroService } from './financeiroService';
export {
  registrarTransacao,
  getTransacoesPorPeriodo,
  calcularSaldoAtual,
  gerarProjecaoFluxoCaixa,
  registrarCusto,
  analisarCustosPorCategoria,
  calcularCustoMedio,
  gerarRelatorioDRE,
  gerarRelatorioFluxoCaixa,
  analisarRentabilidadeProdutos,
  calcularROI,
  calcularPontoEquilibrio,
  getCategorias
} from './financeiroService';

// Configurações
export { db } from '../config/firebase';

// Utilitários comuns
export const formatarMoeda = (valor) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(valor);
};

export const formatarData = (data) => {
  return new Intl.DateTimeFormat('pt-BR').format(new Date(data));
};

export const formatarPorcentagem = (valor) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'percent',
    minimumFractionDigits: 2
  }).format(valor / 100);
};

// Validadores
export const validarEmail = (email) => {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
};

export const validarCPF = (cpf) => {
  cpf = cpf.replace(/[^\d]/g, '');
  if (cpf.length !== 11) return false;
  
  // Verificar se todos os dígitos são iguais
  if (/^(\d)\1{10}$/.test(cpf)) return false;
  
  // Validar dígitos verificadores
  let soma = 0;
  for (let i = 0; i < 9; i++) {
    soma += parseInt(cpf.charAt(i)) * (10 - i);
  }
  let resto = 11 - (soma % 11);
  if (resto === 10 || resto === 11) resto = 0;
  if (resto !== parseInt(cpf.charAt(9))) return false;
  
  soma = 0;
  for (let i = 0; i < 10; i++) {
    soma += parseInt(cpf.charAt(i)) * (11 - i);
  }
  resto = 11 - (soma % 11);
  if (resto === 10 || resto === 11) resto = 0;
  if (resto !== parseInt(cpf.charAt(10))) return false;
  
  return true;
};

export const validarCNPJ = (cnpj) => {
  cnpj = cnpj.replace(/[^\d]/g, '');
  if (cnpj.length !== 14) return false;
  
  // Verificar se todos os dígitos são iguais
  if (/^(\d)\1{13}$/.test(cnpj)) return false;
  
  // Validar primeiro dígito verificador
  let tamanho = cnpj.length - 2;
  let numeros = cnpj.substring(0, tamanho);
  let digitos = cnpj.substring(tamanho);
  let soma = 0;
  let pos = tamanho - 7;
  
  for (let i = tamanho; i >= 1; i--) {
    soma += numeros.charAt(tamanho - i) * pos--;
    if (pos < 2) pos = 9;
  }
  
  let resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
  if (resultado !== parseInt(digitos.charAt(0))) return false;
  
  // Validar segundo dígito verificador
  tamanho = tamanho + 1;
  numeros = cnpj.substring(0, tamanho);
  soma = 0;
  pos = tamanho - 7;
  
  for (let i = tamanho; i >= 1; i--) {
    soma += numeros.charAt(tamanho - i) * pos--;
    if (pos < 2) pos = 9;
  }
  
  resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
  if (resultado !== parseInt(digitos.charAt(1))) return false;
  
  return true;
};

// Constantes úteis
export const CATEGORIAS_RECEITA = [
  'Doces',
  'Salgados',
  'Bebidas',
  'Massas',
  'Carnes',
  'Vegetarianos',
  'Veganos',
  'Sem Glúten',
  'Sem Lactose',
  'Outros'
];

export const CATEGORIAS_FINANCEIRAS = [
  { id: 'vendas', nome: 'Vendas', tipo: 'receita' },
  { id: 'servicos', nome: 'Serviços', tipo: 'receita' },
  { id: 'outras_receitas', nome: 'Outras Receitas', tipo: 'receita' },
  { id: 'custo_operacional', nome: 'Custo Operacional', tipo: 'despesa' },
  { id: 'materia_prima', nome: 'Matéria Prima', tipo: 'despesa' },
  { id: 'mao_obra', nome: 'Mão de Obra', tipo: 'despesa' },
  { id: 'administrativa', nome: 'Administrativa', tipo: 'despesa' },
  { id: 'marketing', nome: 'Marketing', tipo: 'despesa' },
  { id: 'equipamentos', nome: 'Equipamentos', tipo: 'despesa' },
  { id: 'aluguel', nome: 'Aluguel', tipo: 'despesa' },
  { id: 'energia', nome: 'Energia', tipo: 'despesa' },
  { id: 'agua', nome: 'Água', tipo: 'despesa' },
  { id: 'telefone', nome: 'Telefone/Internet', tipo: 'despesa' },
  { id: 'impostos', nome: 'Impostos', tipo: 'despesa' },
  { id: 'outras_despesas', nome: 'Outras Despesas', tipo: 'despesa' }
];

export const UNIDADES_MEDIDA = [
  'kg', 'g', 'mg',
  'l', 'ml',
  'unidade', 'dúzia',
  'xícara', 'colher (sopa)', 'colher (chá)',
  'pitada', 'a gosto'
];