#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Cores para output no terminal
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function checkFile(filePath, description) {
  if (fs.existsSync(filePath)) {
    log(`✅ ${description}`, 'green');
    return true;
  } else {
    log(`❌ ${description}`, 'red');
    return false;
  }
}

function checkEnvVariable(varName) {
  const envPath = path.join(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    if (envContent.includes(`${varName}=`) && !envContent.includes(`${varName}=YOUR_`)) {
      log(`✅ ${varName} configurado`, 'green');
      return true;
    }
  }
  log(`❌ ${varName} não configurado ou usando valor placeholder`, 'red');
  return false;
}

function runCommand(command, description) {
  try {
    log(`🔄 ${description}...`, 'blue');
    execSync(command, { stdio: 'inherit' });
    log(`✅ ${description} concluído`, 'green');
    return true;
  } catch (error) {
    log(`❌ Erro em ${description}: ${error.message}`, 'red');
    return false;
  }
}

function main() {
  log('🚀 Preparando aplicação para produção...', 'cyan');
  log('=' * 50, 'cyan');

  let allChecksPass = true;

  // Verificar arquivos essenciais
  log('\n📁 Verificando arquivos essenciais:', 'yellow');
  const essentialFiles = [
    ['.env', 'Arquivo de variáveis de ambiente'],
    ['app.json', 'Configuração do Expo'],
    ['eas.json', 'Configuração do EAS Build'],
    ['PRIVACY_POLICY.md', 'Política de Privacidade'],
    ['TERMS_OF_SERVICE.md', 'Termos de Uso'],
    ['src/config/firebase.js', 'Configuração Firebase']
  ];

  essentialFiles.forEach(([file, desc]) => {
    if (!checkFile(file, desc)) allChecksPass = false;
  });

  // Verificar variáveis de ambiente
  log('\n🔐 Verificando variáveis de ambiente:', 'yellow');
  const envVars = [
    'FIREBASE_API_KEY',
    'FIREBASE_AUTH_DOMAIN',
    'FIREBASE_PROJECT_ID',
    'FIREBASE_STORAGE_BUCKET',
    'FIREBASE_MESSAGING_SENDER_ID',
    'FIREBASE_APP_ID'
  ];

  envVars.forEach(varName => {
    if (!checkEnvVariable(varName)) allChecksPass = false;
  });

  // Verificar dependências
  log('\n📦 Verificando dependências:', 'yellow');
  if (!runCommand('npm audit --audit-level=high', 'Auditoria de segurança')) {
    log('⚠️  Vulnerabilidades encontradas. Execute: npm audit fix', 'yellow');
  }

  // Executar testes
  log('\n🧪 Executando testes:', 'yellow');
  if (!runCommand('npm run test:coverage', 'Testes com cobertura')) {
    allChecksPass = false;
  }

  // Verificar lint
  log('\n🔍 Verificando qualidade do código:', 'yellow');
  if (!runCommand('npm run lint', 'ESLint')) {
    log('⚠️  Problemas de lint encontrados. Execute: npm run lint:fix', 'yellow');
  }

  // Verificar build
  log('\n🏗️  Testando build:', 'yellow');
  if (!runCommand('expo export --dev', 'Build de teste')) {
    allChecksPass = false;
  }

  // Resultado final
  log('\n' + '=' * 50, 'cyan');
  if (allChecksPass) {
    log('🎉 Aplicação pronta para produção!', 'green');
    log('\nPróximos passos:', 'cyan');
    log('1. eas build --platform all --profile production', 'blue');
    log('2. eas submit --platform all', 'blue');
  } else {
    log('❌ Aplicação NÃO está pronta para produção!', 'red');
    log('\nCorreja os problemas acima antes de continuar.', 'yellow');
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { main, checkFile, checkEnvVariable };