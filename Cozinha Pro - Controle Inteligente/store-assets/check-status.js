const fs = require('fs');
const path = require('path');

console.log('\n=== VALIDADOR DE ASSETS - COZINHA PRO ===\n');

// Verificar templates SVG
console.log('📄 TEMPLATES SVG:');
const templates = [
  'icons/app-icon-template.svg',
  'graphics/google-play-feature-graphic.svg',
  'graphics/promotional-banner.svg'
];

let templatesOk = 0;
templates.forEach(template => {
  if (fs.existsSync(template)) {
    console.log(`  ✅ ${template}`);
    templatesOk++;
  } else {
    console.log(`  ❌ ${template}`);
  }
});

// Verificar ícones PNG
console.log('\n📱 ÍCONES PNG:');
const iconDirs = ['icons/ios', 'icons/android', 'icons/marketing'];
let iconsOk = 0;
let totalIcons = 0;

iconDirs.forEach(dir => {
  console.log(`\n  ${dir.toUpperCase()}:`);
  if (fs.existsSync(dir)) {
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.png'));
    files.forEach(file => {
      console.log(`    ✅ ${file}`);
      iconsOk++;
    });
    totalIcons += files.length;
  } else {
    console.log(`    ❌ Diretório não existe`);
  }
});

// Verificar screenshots
console.log('\n📸 SCREENSHOTS:');
const screenshotDirs = [
  'screenshots/ios/iphone-6.7',
  'screenshots/ios/iphone-6.5', 
  'screenshots/ios/ipad-12.9',
  'screenshots/android/phone',
  'screenshots/android/tablet-7',
  'screenshots/android/tablet-10'
];

let screenshotsOk = 0;
let totalScreenshots = 0;

screenshotDirs.forEach(dir => {
  if (fs.existsSync(dir)) {
    const files = fs.readdirSync(dir).filter(f => 
      f.endsWith('.png') || f.endsWith('.jpg') || f.endsWith('.jpeg')
    );
    console.log(`  ✅ ${dir}: ${files.length} screenshots`);
    screenshotsOk += files.length;
  } else {
    console.log(`  ❌ ${dir}: 0 screenshots`);
  }
  totalScreenshots++;
});

// Verificar gráficos
console.log('\n🎨 GRÁFICOS PROMOCIONAIS:');
const graphicDirs = ['graphics/android', 'graphics/marketing'];
let graphicsOk = 0;
let totalGraphics = 0;

graphicDirs.forEach(dir => {
  console.log(`\n  ${dir.toUpperCase()}:`);
  if (fs.existsSync(dir)) {
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.png'));
    files.forEach(file => {
      console.log(`    ✅ ${file}`);
      graphicsOk++;
    });
    totalGraphics += files.length;
  } else {
    console.log(`    ❌ Diretório não existe`);
  }
});

// Resumo
console.log('\n=== RESUMO ===');
console.log(`📄 Templates SVG: ${templatesOk}/3`);
console.log(`📱 Ícones PNG: ${iconsOk}`);
console.log(`📸 Screenshots: ${screenshotsOk}`);
console.log(`🎨 Gráficos: ${graphicsOk}`);

// Próximos passos
console.log('\n🎯 PRÓXIMOS PASSOS:');

if (templatesOk === 3) {
  console.log('✅ 1. Templates SVG criados');
} else {
  console.log('❌ 1. Criar templates SVG (CRÍTICO)');
}

if (iconsOk > 0) {
  console.log(`✅ 2. Ícones convertidos (${iconsOk} encontrados)`);
} else {
  console.log('❌ 2. Converter ícones SVG para PNG');
  console.log('   Use: https://convertio.co/svg-png/');
  console.log('   Tamanhos: 1024x1024, 512x512, 256x256, 128x128');
}

if (screenshotsOk > 0) {
  console.log(`✅ 3. Screenshots capturados (${screenshotsOk} encontrados)`);
} else {
  console.log('❌ 3. Capturar screenshots do app');
  console.log('   Consulte: screenshot-guide.md');
}

if (graphicsOk > 0) {
  console.log(`✅ 4. Gráficos promocionais (${graphicsOk} encontrados)`);
} else {
  console.log('❌ 4. Converter gráficos promocionais');
  console.log('   Feature Graphic: 1024x500px');
  console.log('   Promotional Banner: 1200x630px');
}

const totalProgress = templatesOk + (iconsOk > 0 ? 1 : 0) + (screenshotsOk > 0 ? 1 : 0) + (graphicsOk > 0 ? 1 : 0);
console.log(`\n📈 PROGRESSO GERAL: ${Math.round((totalProgress / 4) * 100)}%`);

if (totalProgress === 4) {
  console.log('\n🎉 PARABÉNS! Todos os assets estão prontos!');
} else {
  console.log('\n📋 Consulte IMPLEMENTATION_GUIDE.md para instruções detalhadas.');
}

console.log('\n===========================================\n');