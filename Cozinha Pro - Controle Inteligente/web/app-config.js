/**
 * Configuração específica para a versão web do Cozinha Pro
 * Este arquivo contém funções auxiliares para melhorar a experiência web
 */

// Importações dos serviços de integração
import '../src/services/paymentIntegrationService';
import '../src/services/deliveryIntegrationService';
import '../src/services/supplierIntegrationService';
import '../src/services/emailMarketingService';

// Função para inicializar a aplicação web
export function initializeWebApp() {
  // Registrar manipuladores de eventos para detectar quando o app está pronto
  document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM carregado, aguardando renderização do React');
  });

  // Configurar detecção de erros específicos da web
  setupErrorHandling();
  
  // Configurar adaptações para diferentes dispositivos
  setupDeviceAdaptation();
  
  // Inicializar serviços de integração
  try {
    console.log('Inicializando serviços de integração...');
    // Os serviços serão inicializados automaticamente quando importados
    console.log('Serviços de integração carregados com sucesso');
  } catch (error) {
    console.error('Erro ao carregar serviços de integração:', error);
  }
  
  return {
    // Método para notificar que o app está pronto
    appReady: () => {
      if (window.hideLoadingScreen && typeof window.hideLoadingScreen === 'function') {
        window.hideLoadingScreen();
      }
    },
    
    // Método para reportar erros
    reportError: (error) => {
      console.error('Erro reportado pela aplicação:', error);
      if (window.showErrorScreen && typeof window.showErrorScreen === 'function') {
        window.showErrorScreen(error.message || 'Erro na aplicação');
      }
    }
  };
}

// Configurar tratamento de erros
function setupErrorHandling() {
  // Capturar erros não tratados
  window.addEventListener('error', (event) => {
    console.error('Erro global capturado:', event.error);
    // Evitar mostrar a tela de erro para erros de recursos (imagens, etc)
    if (!event.filename.includes('http')) return;
    
    if (window.showErrorScreen && typeof window.showErrorScreen === 'function') {
      window.showErrorScreen('Erro ao carregar recurso: ' + event.filename);
    }
  });
  
  // Capturar rejeições de promessas não tratadas
  window.addEventListener('unhandledrejection', (event) => {
    console.error('Promise rejeitada não tratada:', event.reason);
    if (window.showErrorScreen && typeof window.showErrorScreen === 'function') {
      window.showErrorScreen('Erro assíncrono: ' + (event.reason?.message || 'Erro desconhecido'));
    }
  });
}

// Configurar adaptações para diferentes dispositivos
function setupDeviceAdaptation() {
  const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  const isTablet = /iPad|Android(?!.*Mobile)/i.test(navigator.userAgent);
  
  // Adicionar classes ao body para estilização específica
  if (isMobile) document.body.classList.add('mobile-device');
  if (isTablet) document.body.classList.add('tablet-device');
  
  // Configurar orientação
  const handleOrientationChange = () => {
    const isLandscape = window.innerWidth > window.innerHeight;
    document.body.classList.toggle('landscape', isLandscape);
    document.body.classList.toggle('portrait', !isLandscape);
  };
  
  window.addEventListener('resize', handleOrientationChange);
  handleOrientationChange(); // Configuração inicial
}

// Exportar funções úteis
export default {
  initialize: initializeWebApp,
  isWebEnvironment: typeof window !== 'undefined',
};