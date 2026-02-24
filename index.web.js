import { registerRootComponent } from 'expo';
import { AppRegistry } from 'react-native';
import App from './App';
import { Platform } from 'react-native';
// Importar polyfills para web
import './web-polyfills';
// Importar configuração específica para web
import webConfig from './web/app-config';

// Registrar o componente App para a plataforma web
AppRegistry.registerComponent('CozinhaPro', () => App);

// Configurações específicas para web
if (Platform.OS === 'web') {
  console.log('Inicializando aplicação web Cozinha Pro - Controle Inteligente');
  
  // Configurar o elemento raiz
  const rootTag = document.getElementById('root') || document.getElementById('main');
  if (rootTag) {
    rootTag.style.display = 'flex';
    rootTag.style.flexDirection = 'column';
    rootTag.style.height = '100%';
    rootTag.style.width = '100%';
    rootTag.style.overflow = 'hidden';
  }

  // Inicializar configuração web
  const webApp = webConfig.initialize();
  
  // Garantir que a aplicação seja inicializada corretamente
  console.log('Configuração web inicializada com sucesso');
  
  // Definir função global para mostrar tela de erro
  window.showErrorScreen = function(message) {
    const loadingScreen = document.getElementById('loading-screen');
    const errorScreen = document.getElementById('error-screen');
    const errorMessage = document.getElementById('error-message');
    
    if (errorMessage) {
      errorMessage.textContent = message || 'Ocorreu um problema ao carregar a aplicação. Por favor, tente novamente.';
    }
    
    if (loadingScreen) {
      loadingScreen.style.display = 'none';
    }
    
    if (errorScreen) {
      errorScreen.style.display = 'flex';
    }
  };
  
  // Definir função global para esconder a tela de carregamento
  window.hideLoadingScreen = function() {
    const loadingScreen = document.getElementById('loading-screen');
    if (loadingScreen) {
      loadingScreen.style.opacity = '0';
      setTimeout(() => {
        loadingScreen.style.display = 'none';
      }, 300);
    }
  };
  
  // Sobrescrever o método de renderização para notificar quando o app estiver pronto
  const originalRender = AppRegistry.runApplication;
  AppRegistry.runApplication = (appKey, appParameters) => {
    const result = originalRender(appKey, appParameters);
    
    // Notificar que o app está pronto após a renderização inicial
    setTimeout(() => webApp.appReady(), 100);
    
    return result;
  };
  
  // Iniciar a aplicação web
  AppRegistry.runApplication('CozinhaPro', {
    rootTag: rootTag,
    initialProps: {}
  });
  
  // Verificar se o DOM está completamente carregado
  if (document.readyState === 'complete') {
    setTimeout(() => webApp.appReady(), 500);
  } else {
    window.addEventListener('load', () => {
      setTimeout(() => webApp.appReady(), 500);
    });
  }
}

// Registrar o componente raiz para plataformas não-web
if (Platform.OS !== 'web') {
  registerRootComponent(App);
}