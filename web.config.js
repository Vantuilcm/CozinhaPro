// Configurações específicas para a versão web do aplicativo
module.exports = {
  // Configurações para o ambiente web
  web: {
    // Configurações do build
    build: {
      // Configurações do babel para web
      babel: {
        include: [
          // Incluir pacotes que precisam ser transpilados
          'react-native-reanimated',
          'react-native-paper',
          'react-native-vector-icons',
          'react-native-safe-area-context',
          '@react-navigation',
          '@react-native-community',
        ],
      },
    },
    // Configurações do servidor de desenvolvimento
    devServer: {
      // Habilitar hot reload
      hot: true,
      // Abrir automaticamente no navegador
      open: true,
    },
  },
};