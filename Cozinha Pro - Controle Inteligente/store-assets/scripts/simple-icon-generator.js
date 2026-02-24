// Script simplificado para gerar ícones
// Uso: node simple-icon-generator.js

const fs = require('fs');
const path = require('path');

console.log('🎨 GERADOR SIMPLIFICADO DE ÍCONES');
console.log('================================\n');

// Criar diretórios necessários
const dirs = [
  'icons/ios',
  'icons/android', 
  'icons/marketing'
];

dirs.forEach(dir => {
  const fullPath = path.join(__dirname, '..', dir);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
    console.log(`✅ Diretório criado: ${dir}`);
  } else {
    console.log(`📁 Diretório já existe: ${dir}`);
  }
});

// Verificar se o template SVG existe
const templatePath = path.join(__dirname, '..', 'icons', 'app-icon-template.svg');
if (fs.existsSync(templatePath)) {
  console.log('✅ Template SVG encontrado');
  
  // Ler conteúdo do SVG
  const svgContent = fs.readFileSync(templatePath, 'utf8');
  console.log(`📄 SVG tem ${svgContent.length} caracteres`);
  
  // Criar instruções para conversão manual
  const instructions = `
# INSTRUÇÕES PARA CONVERSÃO MANUAL

## Ferramentas Online Recomendadas:
1. **Convertio**: https://convertio.co/svg-png/
2. **CloudConvert**: https://cloudconvert.com/svg-to-png
3. **SVG2PNG**: https://svgtopng.com/

## Tamanhos Necessários:

### iOS App Store:
- 1024x1024px (app-icon-1024.png)
- 512x512px (app-icon-512.png)
- 256x256px (app-icon-256.png)

### Google Play Store:
- 512x512px (app-icon-512.png)
- 256x256px (app-icon-256.png)
- 128x128px (app-icon-128.png)

### Marketing:
- 512x512px (logo-large.png)
- 256x256px (logo-medium.png)
- 128x128px (logo-small.png)
- 32x32px (favicon-32.png)
- 16x16px (favicon-16.png)

## Processo:
1. Abra o arquivo: ${templatePath}
2. Copie o conteúdo SVG
3. Cole em uma das ferramentas online
4. Configure o tamanho desejado
5. Baixe como PNG
6. Salve no diretório apropriado

## Estrutura de Arquivos:
```
icons/
├── ios/
│   ├── app-icon-1024.png
│   ├── app-icon-512.png
│   └── app-icon-256.png
├── android/
│   ├── app-icon-512.png
│   ├── app-icon-256.png
│   └── app-icon-128.png
└── marketing/
    ├── logo-large.png
    ├── logo-medium.png
    ├── logo-small.png
    ├── favicon-32.png
    └── favicon-16.png
```
`;
  
  // Salvar instruções
  const instructionsPath = path.join(__dirname, '..', 'MANUAL_ICON_CONVERSION.md');
  fs.writeFileSync(instructionsPath, instructions);
  console.log(`📝 Instruções salvas em: MANUAL_ICON_CONVERSION.md`);
  
} else {
  console.log('❌ Template SVG não encontrado');
}

console.log('\n🎯 PRÓXIMOS PASSOS:');
console.log('1. Siga as instruções em MANUAL_ICON_CONVERSION.md');
console.log('2. Converta o SVG para PNG nos tamanhos necessários');
console.log('3. Organize os arquivos nos diretórios criados');
console.log('4. Execute o script de captura de screenshots');
console.log('\n✅ Estrutura de diretórios criada com sucesso!');