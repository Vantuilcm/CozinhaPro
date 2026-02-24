// Polyfills para garantir compatibilidade com ambiente web

// Polyfill para APIs específicas do React Native que podem não estar disponíveis no ambiente web
if (typeof window !== 'undefined') {
  // Garantir que o objeto global esteja disponível
  window.global = window;

  // Polyfill para APIs de animação
  if (!window.requestAnimationFrame) {
    window.requestAnimationFrame = function(callback) {
      return setTimeout(callback, 0);
    };
  }
  
  if (!window.cancelAnimationFrame) {
    window.cancelAnimationFrame = function(id) {
      clearTimeout(id);
    };
  }

  // Polyfill para APIs de armazenamento
  if (!window.localStorage) {
    const storage = {};
    window.localStorage = {
      getItem: (key) => storage[key] || null,
      setItem: (key, value) => { storage[key] = value; },
      removeItem: (key) => { delete storage[key]; },
      clear: () => { Object.keys(storage).forEach(key => { delete storage[key]; }); }
    };
  }

  // Polyfill para APIs de rede
  if (!window.fetch) {
    console.warn('Fetch API não está disponível. Considere adicionar um polyfill para fetch.');
  }
}

// Exportar para que possa ser importado no index.web.js
export default {};