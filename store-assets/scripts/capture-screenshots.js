#!/usr/bin/env node

/**
 * Script para automatizar captura de screenshots
 * Funciona com iOS Simulator e Android Emulator
 * 
 * Uso: node capture-screenshots.js [platform] [device]
 * Exemplo: node capture-screenshots.js ios iphone-14-pro-max
 * 
 * Dependências:
 * - expo-cli
 * - iOS Simulator (para iOS)
 * - Android Emulator (para Android)
 */

const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

// Configurações de dispositivos
const DEVICES = {
  ios: {
    'iphone-14-pro-max': {
      name: 'iPhone 14 Pro Max',
      simulator: 'iPhone 14 Pro Max',
      resolution: '1290x2796',
      folder: 'iphone-6.7'
    },
    'iphone-13-pro': {
      name: 'iPhone 13 Pro',
      simulator: 'iPhone 13 Pro',
      resolution: '1170x2532',
      folder: 'iphone-6.5'
    },
    'ipad-pro-12.9': {
      name: 'iPad Pro 12.9"',
      simulator: 'iPad Pro (12.9-inch) (6th generation)',
      resolution: '2048x2732',
      folder: 'ipad-12.9'
    }
  },
  android: {
    'pixel-7-pro': {
      name: 'Pixel 7 Pro',
      avd: 'Pixel_7_Pro_API_33',
      resolution: '1440x3120',
      folder: 'phone'
    },
    'tablet-7': {
      name: 'Tablet 7"',
      avd: 'Tablet_7_API_33',
      resolution: '1200x1920',
      folder: 'tablet-7'
    },
    'tablet-10': {
      name: 'Tablet 10"',
      avd: 'Tablet_10_API_33',
      resolution: '1920x1200',
      folder: 'tablet-10'
    }
  }
};

// Screenshots necessários
const SCREENSHOTS = {
  ios: [
    { name: '01-login', description: 'Tela de Login/Boas-vindas' },
    { name: '02-dashboard', description: 'Dashboard Principal' },
    { name: '03-inventory', description: 'Gestão de Estoque' },
    { name: '04-reports', description: 'Relatórios e Analytics' },
    { name: '05-customers', description: 'Gestão de Clientes' }
  ],
  android: [
    { name: '01-login', description: 'Tela de Login/Boas-vindas' },
    { name: '02-dashboard', description: 'Dashboard Principal' },
    { name: '03-inventory', description: 'Gestão de Estoque' },
    { name: '04-reports', description: 'Relatórios e Analytics' },
    { name: '05-customers', description: 'Gestão de Clientes' },
    { name: '06-sales', description: 'Tela de Vendas/Pedidos' },
    { name: '07-settings', description: 'Configurações/Perfil' },
    { name: '08-crm', description: 'CRM Avançado' }
  ]
};

// Caminhos
const PATHS = {
  screenshots: path.join(__dirname, '..', 'screenshots'),
  project: path.join(__dirname, '..', '..')
};

class ScreenshotCapture {
  constructor() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
  }

  /**
   * Pergunta ao usuário
   */
  async question(prompt) {
    return new Promise(resolve => {
      this.rl.question(prompt, resolve);
    });
  }

  /**
   * Executa comando e retorna output
   */
  execCommand(command, options = {}) {
    try {
      return execSync(command, { 
        encoding: 'utf8', 
        stdio: 'pipe',
        ...options 
      }).trim();
    } catch (error) {
      console.error(`❌ Erro ao executar: ${command}`);
      console.error(error.message);
      return null;
    }
  }

  /**
   * Verifica se o Expo está instalado
   */
  checkExpo() {
    const result = this.execCommand('expo --version');
    if (result) {
      console.log(`✅ Expo CLI encontrado (v${result})`);
      return true;
    }
    console.error('❌ Expo CLI não encontrado. Instale com: npm install -g expo-cli');
    return false;
  }

  /**
   * Verifica simuladores iOS disponíveis
   */
  checkiOSSimulators() {
    const result = this.execCommand('xcrun simctl list devices available');
    if (!result) return false;

    console.log('📱 Simuladores iOS disponíveis:');
    Object.values(DEVICES.ios).forEach(device => {
      const available = result.includes(device.simulator);
      const status = available ? '✅' : '❌';
      console.log(`   ${status} ${device.name}`);
    });

    return true;
  }

  /**
   * Verifica emuladores Android disponíveis
   */
  checkAndroidEmulators() {
    const result = this.execCommand('emulator -list-avds');
    if (!result) {
      console.log('❌ Android Emulator não encontrado ou sem AVDs');
      return false;
    }

    console.log('🤖 Emuladores Android disponíveis:');
    const avds = result.split('\n').filter(line => line.trim());
    
    Object.values(DEVICES.android).forEach(device => {
      const available = avds.includes(device.avd);
      const status = available ? '✅' : '❌';
      console.log(`   ${status} ${device.name} (${device.avd})`);
    });

    return avds.length > 0;
  }

  /**
   * Inicia simulador iOS
   */
  async startiOSSimulator(deviceKey) {
    const device = DEVICES.ios[deviceKey];
    if (!device) {
      console.error(`❌ Dispositivo iOS não encontrado: ${deviceKey}`);
      return false;
    }

    console.log(`🚀 Iniciando ${device.name}...`);
    
    // Verificar se já está rodando
    const running = this.execCommand('xcrun simctl list devices booted');
    if (running && running.includes(device.simulator)) {
      console.log(`✅ ${device.name} já está rodando`);
      return true;
    }

    // Iniciar simulador
    const bootResult = this.execCommand(`xcrun simctl boot "${device.simulator}"`);
    if (bootResult === null) return false;

    // Abrir Simulator app
    this.execCommand('open -a Simulator');
    
    console.log(`✅ ${device.name} iniciado`);
    return true;
  }

  /**
   * Inicia emulador Android
   */
  async startAndroidEmulator(deviceKey) {
    const device = DEVICES.android[deviceKey];
    if (!device) {
      console.error(`❌ Dispositivo Android não encontrado: ${deviceKey}`);
      return false;
    }

    console.log(`🚀 Iniciando ${device.name}...`);
    
    // Verificar se já está rodando
    const running = this.execCommand('adb devices');
    if (running && running.includes('emulator')) {
      console.log(`✅ Emulador Android já está rodando`);
      return true;
    }

    // Iniciar emulador em background
    console.log('   Aguarde, isso pode levar alguns minutos...');
    spawn('emulator', ['-avd', device.avd], { 
      detached: true, 
      stdio: 'ignore' 
    }).unref();

    // Aguardar emulador ficar pronto
    console.log('   Aguardando emulador ficar pronto...');
    let attempts = 0;
    const maxAttempts = 60; // 2 minutos

    while (attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 2000));
      const devices = this.execCommand('adb devices');
      
      if (devices && devices.includes('device')) {
        console.log(`✅ ${device.name} pronto`);
        return true;
      }
      
      attempts++;
      if (attempts % 10 === 0) {
        console.log(`   Ainda aguardando... (${attempts}/${maxAttempts})`);
      }
    }

    console.error('❌ Timeout aguardando emulador');
    return false;
  }

  /**
   * Inicia o app no dispositivo
   */
  async startApp(platform) {
    console.log('📱 Iniciando app...');
    
    const command = platform === 'ios' ? 'expo start --ios' : 'expo start --android';
    
    // Iniciar Expo em background
    const expoProcess = spawn('expo', ['start', `--${platform}`], {
      cwd: PATHS.project,
      stdio: 'pipe'
    });

    // Aguardar app carregar
    console.log('   Aguardando app carregar...');
    await new Promise(resolve => setTimeout(resolve, 10000));

    console.log('✅ App iniciado');
    return expoProcess;
  }

  /**
   * Captura screenshot
   */
  async captureScreenshot(platform, deviceKey, screenshotName) {
    const device = DEVICES[platform][deviceKey];
    const outputDir = path.join(PATHS.screenshots, platform, device.folder);
    
    // Criar diretório se não existir
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const outputPath = path.join(outputDir, `${screenshotName}.png`);

    if (platform === 'ios') {
      // iOS Screenshot
      const result = this.execCommand(`xcrun simctl io booted screenshot "${outputPath}"`);
      return result !== null;
    } else {
      // Android Screenshot
      const result = this.execCommand(`adb shell screencap -p /sdcard/screenshot.png`);
      if (result === null) return false;
      
      const pullResult = this.execCommand(`adb pull /sdcard/screenshot.png "${outputPath}"`);
      return pullResult !== null;
    }
  }

  /**
   * Processo interativo de captura
   */
  async interactiveCapture(platform, deviceKey) {
    const device = DEVICES[platform][deviceKey];
    const screenshots = SCREENSHOTS[platform];

    console.log(`\n📸 CAPTURA INTERATIVA - ${device.name}\n`);
    console.log('Instruções:');
    console.log('1. Navegue para a tela desejada no app');
    console.log('2. Pressione ENTER para capturar');
    console.log('3. Digite "skip" para pular');
    console.log('4. Digite "quit" para sair\n');

    for (const screenshot of screenshots) {
      console.log(`\n🎯 ${screenshot.description}`);
      console.log(`   Arquivo: ${screenshot.name}.png`);
      
      const response = await this.question('   Pressione ENTER para capturar (ou "skip"/"quit"): ');
      
      if (response.toLowerCase() === 'quit') {
        console.log('🛑 Captura cancelada pelo usuário');
        break;
      }
      
      if (response.toLowerCase() === 'skip') {
        console.log('⏭️  Screenshot pulado');
        continue;
      }

      console.log('   📸 Capturando...');
      const success = await this.captureScreenshot(platform, deviceKey, screenshot.name);
      
      if (success) {
        console.log('   ✅ Screenshot capturado com sucesso');
      } else {
        console.log('   ❌ Falha na captura');
      }
    }
  }

  /**
   * Gera relatório de screenshots
   */
  generateReport(platform, deviceKey) {
    const device = DEVICES[platform][deviceKey];
    const screenshotDir = path.join(PATHS.screenshots, platform, device.folder);
    
    console.log(`\n📋 RELATÓRIO - ${device.name}\n`);
    
    if (!fs.existsSync(screenshotDir)) {
      console.log('❌ Nenhum screenshot encontrado');
      return;
    }

    const files = fs.readdirSync(screenshotDir)
      .filter(file => file.endsWith('.png'))
      .sort();

    if (files.length === 0) {
      console.log('❌ Nenhum screenshot encontrado');
      return;
    }

    files.forEach(file => {
      const filePath = path.join(screenshotDir, file);
      const stats = fs.statSync(filePath);
      const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
      console.log(`✅ ${file} (${sizeMB} MB)`);
    });

    console.log(`\n📊 Total: ${files.length} screenshots`);
  }

  /**
   * Cleanup
   */
  cleanup() {
    this.rl.close();
  }

  /**
   * Função principal
   */
  async run(platform, deviceKey) {
    console.log('📸 CAPTURADOR DE SCREENSHOTS - COZINHA PRO\n');

    // Validações
    if (!platform || !deviceKey) {
      console.log('Uso: node capture-screenshots.js [platform] [device]\n');
      console.log('Plataformas disponíveis:');
      console.log('  ios: iphone-14-pro-max, iphone-13-pro, ipad-pro-12.9');
      console.log('  android: pixel-7-pro, tablet-7, tablet-10\n');
      return;
    }

    if (!DEVICES[platform] || !DEVICES[platform][deviceKey]) {
      console.error(`❌ Dispositivo não encontrado: ${platform}/${deviceKey}`);
      return;
    }

    // Verificações
    if (!this.checkExpo()) return;

    if (platform === 'ios') {
      if (!this.checkiOSSimulators()) return;
    } else {
      if (!this.checkAndroidEmulators()) return;
    }

    // Iniciar dispositivo
    let deviceStarted;
    if (platform === 'ios') {
      deviceStarted = await this.startiOSSimulator(deviceKey);
    } else {
      deviceStarted = await this.startAndroidEmulator(deviceKey);
    }

    if (!deviceStarted) return;

    // Perguntar se deve iniciar o app
    const startApp = await this.question('\n🚀 Iniciar o app automaticamente? (y/n): ');
    
    let expoProcess;
    if (startApp.toLowerCase() === 'y') {
      expoProcess = await this.startApp(platform);
    }

    // Captura interativa
    await this.interactiveCapture(platform, deviceKey);

    // Relatório
    this.generateReport(platform, deviceKey);

    // Cleanup
    if (expoProcess) {
      console.log('\n🛑 Parando Expo...');
      expoProcess.kill();
    }

    console.log('\n✅ Captura finalizada!');
    this.cleanup();
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  const [,, platform, deviceKey] = process.argv;
  const capture = new ScreenshotCapture();
  
  capture.run(platform, deviceKey).catch(error => {
    console.error('❌ Erro na execução:', error);
    capture.cleanup();
    process.exit(1);
  });
}

module.exports = ScreenshotCapture;