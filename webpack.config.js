const createExpoWebpackConfigAsync = require('@expo/webpack-config');
const path = require('path');
const fs = require('fs');
const webConfig = require('./web.config');

module.exports = async function (env, argv) {
  // Configuração base do Expo
  const config = await createExpoWebpackConfigAsync(
    {
      ...env,
      babel: {
        dangerouslyAddBabelTransformRuntime: true,
      },
    },
    argv
  );
  
  // Resolver problemas com carregamento de imagens
  config.module.rules.forEach(rule => {
    if (rule.oneOf) {
      rule.oneOf.forEach(oneOfRule => {
        if (
          oneOfRule.use &&
          Array.isArray(oneOfRule.use) &&
          oneOfRule.use.some(useItem => 
            useItem.loader && 
            useItem.loader.includes('file-loader')
          )
        ) {
          // Modificar configuração para arquivos de imagem
          const fileLoaderIndex = oneOfRule.use.findIndex(useItem => 
            useItem.loader && 
            useItem.loader.includes('file-loader')
          );
          
          if (fileLoaderIndex !== -1) {
            oneOfRule.use[fileLoaderIndex].options = {
              ...oneOfRule.use[fileLoaderIndex].options,
              esModule: false,
              name: 'static/media/[name].[hash:8].[ext]',
            };
          }
        }
      });
    }
  });

  // Adicionar fallback para módulos Node.js
  config.resolve.fallback = {
    ...config.resolve.fallback,
    fs: false,
    path: require.resolve('path-browserify'),
    crypto: require.resolve('crypto-browserify'),
    'react-native': 'react-native-web',
  };
  
  // Adicionar alias para facilitar importações
  config.resolve.alias = {
    ...config.resolve.alias,
    '@components': path.resolve(__dirname, 'src/components'),
    '@screens': path.resolve(__dirname, 'src/screens'),
    '@navigation': path.resolve(__dirname, 'src/navigation'),
    '@contexts': path.resolve(__dirname, 'src/contexts'),
    '@hooks': path.resolve(__dirname, 'src/hooks'),
    '@services': path.resolve(__dirname, 'src/services'),
    '@utils': path.resolve(__dirname, 'src/utils'),
    '@assets': path.resolve(__dirname, 'assets'),
  };
  
  // Usar o HTML personalizado se existir
  const customIndexPath = path.resolve(__dirname, 'web/index.html');
  if (fs.existsSync(customIndexPath) && config.plugins) {
    const HtmlWebpackPlugin = config.plugins.find(
      (plugin) => plugin.constructor.name === 'HtmlWebpackPlugin'
    );
    
    if (HtmlWebpackPlugin) {
      HtmlWebpackPlugin.options.template = customIndexPath;
    }
  }
  
  // Aplicar configurações específicas para web do web.config.js
  if (webConfig && webConfig.web) {
    // Aplicar configurações do servidor de desenvolvimento
    if (webConfig.web.devServer && config.devServer) {
      config.devServer = {
        ...config.devServer,
        ...webConfig.web.devServer,
      };
    }
  }

  return config;
};