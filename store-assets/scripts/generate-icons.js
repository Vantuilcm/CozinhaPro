#!/usr/bin/env node

/**
 * Script para gerar ícones em diferentes tamanhos
 * Converte o template SVG para PNG nos tamanhos necessários
 * 
 * Uso: node generate-icons.js
 * 
 * Dependências:
 * - sharp (npm install sharp)
 * - svg2png ou similar
 */

const fs = require('fs');
const path = require('path');

// Configurações dos ícones necessários
const ICON_SIZES = {
  // iOS App Store
  ios: {
    'app-icon-1024': { width: 1024, height: 1024, format: 'png' },
    'app-icon-512': { width: 512, height: 512, format: 'png' },
    'app-icon-256': { width: 256, height: 256, format: 'png' },
    'app-icon-128': { width: 128, height: 128, format: 'png' },
    'app-icon-64': { width: 64, height: 64, format: 'png' },
    'app-icon-32': { width: 32, height: 32, format: 'png' },
    'app-icon-16': { width: 16, height: 16, format: 'png' }
  },
  
  // Google Play Store
  android: {
    'app-icon-512': { width: 512, height: 512, format: 'png' },
    'app-icon-256': { width: 256, height: 256, format: 'png' },
    'app-icon-128': { width: 128, height: 128, format: 'png' },
    'app-icon-96': { width: 96, height: 96, format: 'png' },
    'app-icon-72': { width: 72, height: 72, format: 'png' },
    'app-icon-48': { width: 48, height: 48, format: 'png' },
    'app-icon-36': { width: 36, height: 36, format: 'png' }
  },
  
  // Marketing e Web
  marketing: {
    'logo-large': { width: 512, height: 512, format: 'png' },
    'logo-medium': { width: 256, height: 256, format: 'png' },
    'logo-small': { width: 128, height: 128, format: 'png' },
    'favicon-32': { width: 32, height: 32, format: 'png' },
    'favicon-16': { width: 16, height: 16, format: 'png' }
  }
};

// Caminhos dos arquivos
const PATHS = {
  template: path.join(__dirname, '..', 'icons', 'app-icon-template.svg'),
  output: {
    ios: path.join(__dirname, '..', 'icons', 'ios'),
    android: path.join(__dirname, '..', 'icons', 'android'),
    marketing: path.join(__dirname, '..', 'icons', 'marketing')
  }
};

/**
 * Verifica se as dependências estão instaladas
 */
function checkDependencies() {
  try {
    require('sharp');
    console.log('✅ Sharp encontrado');
    return true;
  } catch (error) {
    console.error('❌ Sharp não encontrado. Instale com: npm install sharp');
    return false;
  }
}

/**
 * Cria diretórios se não existirem
 */
function createDirectories() {
  Object.values(PATHS.output).forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`📁 Diretório criado: ${dir}`);
    }
  });
}

/**
 * Converte SVG para PNG usando Sharp
 */
async function convertSvgToPng(svgPath, outputPath, width, height) {
  try {
    const sharp = require('sharp');
    
    await sharp(svgPath)
      .resize(width, height)
      .png({
        quality: 100,
        compressionLevel: 0,
        adaptiveFiltering: false
      })
      .toFile(outputPath);
    
    return true;
  } catch (error) {
    console.error(`❌ Erro ao converter ${outputPath}:`, error.message);
    return false;
  }
}

/**
 * Gera ícones para uma plataforma específica
 */
async function generateIconsForPlatform(platform, sizes) {
  console.log(`\n🎨 Gerando ícones para ${platform.toUpperCase()}...`);
  
  const outputDir = PATHS.output[platform];
  let successCount = 0;
  let totalCount = Object.keys(sizes).length;
  
  for (const [name, config] of Object.entries(sizes)) {
    const outputPath = path.join(outputDir, `${name}.${config.format}`);
    
    console.log(`   Gerando ${name} (${config.width}x${config.height})...`);
    
    const success = await convertSvgToPng(
      PATHS.template,
      outputPath,
      config.width,
      config.height
    );
    
    if (success) {
      successCount++;
      console.log(`   ✅ ${name}.${config.format}`);
    } else {
      console.log(`   ❌ Falha ao gerar ${name}.${config.format}`);
    }
  }
  
  console.log(`\n📊 ${platform.toUpperCase()}: ${successCount}/${totalCount} ícones gerados com sucesso`);
  return successCount === totalCount;
}

/**
 * Valida o template SVG
 */
function validateTemplate() {
  if (!fs.existsSync(PATHS.template)) {
    console.error(`❌ Template SVG não encontrado: ${PATHS.template}`);
    return false;
  }
  
  const svgContent = fs.readFileSync(PATHS.template, 'utf8');
  
  if (!svgContent.includes('<svg')) {
    console.error('❌ Arquivo template não é um SVG válido');
    return false;
  }
  
  console.log('✅ Template SVG validado');
  return true;
}

/**
 * Gera relatório de arquivos criados
 */
function generateReport() {
  console.log('\n📋 RELATÓRIO DE ÍCONES GERADOS\n');
  
  Object.entries(PATHS.output).forEach(([platform, dir]) => {
    console.log(`${platform.toUpperCase()}:`);
    
    if (fs.existsSync(dir)) {
      const files = fs.readdirSync(dir)
        .filter(file => file.endsWith('.png'))
        .sort();
      
      if (files.length > 0) {
        files.forEach(file => {
          const filePath = path.join(dir, file);
          const stats = fs.statSync(filePath);
          const sizeKB = (stats.size / 1024).toFixed(1);
          console.log(`   ✅ ${file} (${sizeKB} KB)`);
        });
      } else {
        console.log('   ❌ Nenhum ícone encontrado');
      }
    } else {
      console.log('   ❌ Diretório não existe');
    }
    
    console.log('');
  });
}

/**
 * Função principal
 */
async function main() {
  console.log('🚀 GERADOR DE ÍCONES - COZINHA PRO\n');
  
  // Verificações iniciais
  if (!checkDependencies()) {
    process.exit(1);
  }
  
  if (!validateTemplate()) {
    process.exit(1);
  }
  
  // Criar diretórios
  createDirectories();
  
  // Gerar ícones para cada plataforma
  const results = {};
  
  for (const [platform, sizes] of Object.entries(ICON_SIZES)) {
    results[platform] = await generateIconsForPlatform(platform, sizes);
  }
  
  // Relatório final
  generateReport();
  
  // Resumo
  console.log('\n🎯 RESUMO FINAL:');
  Object.entries(results).forEach(([platform, success]) => {
    const status = success ? '✅' : '❌';
    console.log(`   ${status} ${platform.toUpperCase()}: ${success ? 'Completo' : 'Com erros'}`);
  });
  
  const allSuccess = Object.values(results).every(Boolean);
  
  if (allSuccess) {
    console.log('\n🎉 Todos os ícones foram gerados com sucesso!');
    console.log('\n📝 Próximos passos:');
    console.log('   1. Revisar os ícones gerados');
    console.log('   2. Testar em diferentes tamanhos');
    console.log('   3. Otimizar se necessário');
    console.log('   4. Atualizar o checklist de assets');
  } else {
    console.log('\n⚠️  Alguns ícones falharam. Verifique os erros acima.');
    process.exit(1);
  }
}

/**
 * Tratamento de erros não capturados
 */
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Erro não tratado:', reason);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Exceção não capturada:', error);
  process.exit(1);
});

// Executar se chamado diretamente
if (require.main === module) {
  main().catch(error => {
    console.error('❌ Erro na execução:', error);
    process.exit(1);
  });
}

module.exports = {
  generateIconsForPlatform,
  ICON_SIZES,
  PATHS
};