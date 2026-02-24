const webpack = require('webpack');
const WebpackDevServer = require('webpack-dev-server');
const config = require('./webpack.config.js');
const path = require('path');
const fs = require('fs');

// Verificar se as dependências necessárias estão instaladas
const requiredDependencies = [
  'webpack',
  'webpack-dev-server',
  'html-webpack-plugin',
  'babel-loader',
  '@babel/core',
  '@babel/preset-env',
  '@babel/preset-react',
  '@babel/plugin-transform-runtime',
  'react-native-web'
];

function checkDependencies() {
  console.log('Verificando dependências necessárias...');
  const packageJsonPath = path.resolve(__dirname, '..', 'package.json');
  
  if (!fs.existsSync(packageJsonPath)) {
    console.error('Arquivo package.json não encontrado!');
    return false;
  }
  
  const packageJson = require(packageJsonPath);
  const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies };
  
  const missingDeps = [];
  for (const dep of requiredDependencies) {
    if (!dependencies[dep]) {
      missingDeps.push(dep);
    }
  }
  
  if (missingDeps.length > 0) {
    console.warn('Dependências faltando:', missingDeps.join(', '));
    console.warn('Execute: npm install --save-dev ' + missingDeps.join(' '));
    return false;
  }
  
  return true;
}

// Iniciar o servidor de desenvolvimento
function startDevServer() {
  console.log('Iniciando servidor de desenvolvimento web...');
  console.log('Utilizando configuração do index.web.js para renderização...');
  
  const compiler = webpack(config);
  const devServerOptions = { ...config.devServer, open: true };
  const server = new WebpackDevServer(devServerOptions, compiler);
  
  // Verificar se o método startCallback existe (versões mais recentes do webpack-dev-server)
  if (server.startCallback) {
    server.startCallback(() => {
      console.log(`Servidor iniciado em http://localhost:${config.devServer.port}`);
      console.log('Cozinha Pro - Controle Inteligente está rodando!');
    });
  } else {
    // Fallback para versões mais antigas
    server.listen(config.devServer.port, 'localhost', (err) => {
      if (err) {
        console.error('Erro ao iniciar servidor:', err);
        return;
      }
      console.log(`Servidor iniciado em http://localhost:${config.devServer.port}`);
      console.log('Cozinha Pro - Controle Inteligente está rodando!');
    });
  }

}

// Verificar dependências e iniciar servidor
if (checkDependencies()) {
  startDevServer();
} else {
  console.log('Instale as dependências necessárias antes de iniciar o servidor web.');
}