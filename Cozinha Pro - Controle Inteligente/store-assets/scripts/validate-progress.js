const fs = require('fs');
const path = require('path');

// Cores para console (simples)
const colors = {
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

function log(color, text) {
  console.log(colors[color] + text + colors.reset);
}

// Configuração dos assets necessários
const REQUIRED_ASSETS = {
  icons: {
    ios: [
      'app-icon-1024.png',
      'app-icon-512.png',
      'app-icon-256.png'
    ],
    android: [
      'app-icon-512.png',
      'app-icon-256.png',
      'app-icon-128.png'
    ],
    marketing: [
      'logo-large.png',
      'logo-medium.png',
      'logo-small.png',
      'favicon-32.png',
      'favicon-16.png'
    ]
  },
  screenshots: {
    ios: {
      'iphone-6.7': 5, // iPhone 14 Pro Max
      'iphone-6.5': 5, // iPhone 13 Pro
      'ipad-12.9': 3   // iPad Pro 12.9"
    },
    android: {
      'phone': 8,      // Pixel 7 Pro
      'tablet-7': 3,   // 7" tablet
      'tablet-10': 3   // 10" tablet
    }
  },
  graphics: {
    android: [
      'feature-graphic.png',
      'promo-graphic.png'
    ],
    marketing: [
      'promotional-banner.png'
    ]
  }
};

function checkFileExists(filePath) {
  try {
    return fs.existsSync(filePath);
  } catch (error) {
    return false;
  }
}

function checkDirectoryExists(dirPath) {
  try {
    return fs.existsSync(dirPath) && fs.statSync(dirPath).isDirectory();
  } catch (error) {
    return false;
  }
}

function countFilesInDirectory(dirPath) {
  try {
    if (!checkDirectoryExists(dirPath)) return 0;
    const files = fs.readdirSync(dirPath);
    return files.filter(file => {
      const filePath = path.join(dirPath, file);
      return fs.statSync(filePath).isFile() && 
             (file.endsWith('.png') || file.endsWith('.jpg') || file.endsWith('.jpeg'));
    }).length;
  } catch (error) {
    return 0;
  }
}

function validateIcons() {
  log('blue', '\n📱 VALIDANDO ÍCONES...');
  
  let totalIcons = 0;
  let existingIcons = 0;
  
  Object.keys(REQUIRED_ASSETS.icons).forEach(platform => {
    log('yellow', `\n${platform.toUpperCase()}:`);
    
    REQUIRED_ASSETS.icons[platform].forEach(iconFile => {
      totalIcons++;
      const iconPath = path.join('icons', platform, iconFile);
      const exists = checkFileExists(iconPath);
      
      if (exists) {
        existingIcons++;
        log('green', `  ✅ ${iconFile}`);
      } else {
        log('red', `  ❌ ${iconFile}`);
      }
    });
  });
  
  const iconProgress = Math.round((existingIcons / totalIcons) * 100);
  log('blue', `\n📊 Progresso dos Ícones: ${existingIcons}/${totalIcons} (${iconProgress}%)`);
  
  return { total: totalIcons, existing: existingIcons, progress: iconProgress };
}

function validateScreenshots() {
  log('blue', '\n📸 VALIDANDO SCREENSHOTS...');
  
  let totalScreenshots = 0;
  let existingScreenshots = 0;
  
  Object.keys(REQUIRED_ASSETS.screenshots).forEach(platform => {
    log('yellow', `\n${platform.toUpperCase()}:`);
    
    Object.keys(REQUIRED_ASSETS.screenshots[platform]).forEach(device => {
      const requiredCount = REQUIRED_ASSETS.screenshots[platform][device];
      totalScreenshots += requiredCount;
      
      const screenshotDir = path.join('screenshots', platform, device);
      const actualCount = countFilesInDirectory(screenshotDir);
      existingScreenshots += Math.min(actualCount, requiredCount);
      
      if (actualCount >= requiredCount) {
        log('green', `  ✅ ${device}: ${actualCount}/${requiredCount} screenshots`);
      } else {
        log('red', `  ❌ ${device}: ${actualCount}/${requiredCount} screenshots`);
      }
    });
  });
  
  const screenshotProgress = Math.round((existingScreenshots / totalScreenshots) * 100);
  log('blue', `\n📊 Progresso dos Screenshots: ${existingScreenshots}/${totalScreenshots} (${screenshotProgress}%)`);
  
  return { total: totalScreenshots, existing: existingScreenshots, progress: screenshotProgress };
}

function validateGraphics() {
  log('blue', '\n🎨 VALIDANDO GRÁFICOS...');
  
  let totalGraphics = 0;
  let existingGraphics = 0;
  
  Object.keys(REQUIRED_ASSETS.graphics).forEach(category => {
    log('yellow', `\n${category.toUpperCase()}:`);
    
    REQUIRED_ASSETS.graphics[category].forEach(graphicFile => {
      totalGraphics++;
      const graphicPath = path.join('graphics', category, graphicFile);
      const exists = checkFileExists(graphicPath);
      
      if (exists) {
        existingGraphics++;
        log('green', `  ✅ ${graphicFile}`);
      } else {
        log('red', `  ❌ ${graphicFile}`);
      }
    });
  });
  
  const graphicsProgress = Math.round((existingGraphics / totalGraphics) * 100);
  log('blue', `\n📊 Progresso dos Gráficos: ${existingGraphics}/${totalGraphics} (${graphicsProgress}%)`);
  
  return { total: totalGraphics, existing: existingGraphics, progress: graphicsProgress };
}

function validateTemplates() {
  log('blue', '\n📄 VALIDANDO TEMPLATES...');
  
  const templates = [
    'icons/app-icon-template.svg',
    'graphics/google-play-feature-graphic.svg',
    'graphics/promotional-banner.svg'
  ];
  
  let existingTemplates = 0;
  
  templates.forEach(template => {
    const exists = checkFileExists(template);
    if (exists) {
      existingTemplates++;
      log('green', `  ✅ ${template}`);
    } else {
      log('red', `  ❌ ${template}`);
    }
  });
  
  const templateProgress = Math.round((existingTemplates / templates.length) * 100);
  log('blue', `\n📊 Progresso dos Templates: ${existingTemplates}/${templates.length} (${templateProgress}%)`);
  
  return { total: templates.length, existing: existingTemplates, progress: templateProgress };
}

function generateNextSteps(results) {
  log('blue', '\n🎯 PRÓXIMOS PASSOS RECOMENDADOS:');
  
  if (results.templates.progress < 100) {
    log('red', '  1. ❌ Criar templates SVG (CRÍTICO)');
    console.log('     Execute: node scripts/create-templates.js');
  } else {
    log('green', '  1. ✅ Templates SVG criados');
  }
  
  if (results.icons.progress < 100) {
    log('yellow', '  2. 🔄 Converter ícones SVG para PNG');
    console.log('     Execute: node scripts/generate-icons.js');
    console.log('     Ou use conversores online: https://convertio.co/svg-png/');
  } else {
    log('green', '  2. ✅ Ícones convertidos');
  }
  
  if (results.screenshots.progress < 100) {
    log('yellow', '  3. 🔄 Capturar screenshots');
    console.log('     Execute: node scripts/capture-screenshots.js');
    console.log('     Ou capture manualmente seguindo o guia');
  } else {
    log('green', '  3. ✅ Screenshots capturados');
  }
  
  if (results.graphics.progress < 100) {
    log('yellow', '  4. 🔄 Converter gráficos promocionais');
    console.log('     Converta os SVGs para PNG nos tamanhos corretos');
  } else {
    log('green', '  4. ✅ Gráficos promocionais criados');
  }
  
  const overallProgress = Math.round(
    (results.templates.existing + results.icons.existing + 
     results.screenshots.existing + results.graphics.existing) /
    (results.templates.total + results.icons.total + 
     results.screenshots.total + results.graphics.total) * 100
  );
  
  log('blue', `\n📈 PROGRESSO GERAL: ${overallProgress}%`);
  
  if (overallProgress === 100) {
    log('green', '\n🎉 PARABÉNS! Todos os assets estão prontos para submissão!');
    log('blue', '\n📋 Execute agora:');
    console.log('   node scripts/generate-report.js');
  } else if (overallProgress >= 80) {
    log('yellow', '\n🚀 Quase lá! Faltam poucos assets para finalizar.');
  } else if (overallProgress >= 50) {
    log('yellow', '\n⚡ Bom progresso! Continue seguindo os próximos passos.');
  } else {
    log('red', '\n🔥 Vamos começar! Siga o guia de implementação.');
  }
}

function main() {
  console.log('\n🔍 VALIDADOR DE PROGRESSO - ASSETS DAS LOJAS');
  console.log('================================================');
  
  const results = {
    templates: validateTemplates(),
    icons: validateIcons(),
    screenshots: validateScreenshots(),
    graphics: validateGraphics()
  };
  
  generateNextSteps(results);
  
  console.log('\n================================================');
  log('blue', 'Para mais detalhes, consulte: IMPLEMENTATION_GUIDE.md');
}

if (require.main === module) {
  main();
}

module.exports = {
  validateIcons,
  validateScreenshots,
  validateGraphics,
  validateTemplates
};