# Guia para Captura de Screenshots

## 📱 Configurações de Captura

### Dispositivos Recomendados

#### iOS (App Store)
- **iPhone 14 Pro Max** (1290x2796) - Prioridade máxima
- **iPhone 13 Pro** (1170x2532) - Alternativa
- **iPad Pro 12.9"** (2048x2732) - Para versão tablet

#### Android (Google Play)
- **Pixel 7 Pro** (1440x3120) - Redimensionar para 1080x1920
- **Samsung Galaxy S23** (1080x2340) - Redimensionar para 1080x1920
- **Tablet 10"** (1920x1200) - Para versão tablet

### Configurações do Simulador/Emulador

#### iOS Simulator
```bash
# Abrir simulador específico
xcrun simctl boot "iPhone 14 Pro Max"
open -a Simulator

# Configurações recomendadas:
# - Device > Appearance > Light (para screenshots principais)
# - Device > Appearance > Dark (para variações)
# - Window > Scale > 100% (para qualidade máxima)
```

#### Android Emulator
```bash
# Criar AVD recomendado
avdmanager create avd -n "Pixel_7_Pro_API_33" -k "system-images;android-33;google_apis;x86_64" -d "pixel_7_pro"

# Configurações:
# - Resolução: 1440x3120
# - Densidade: 560 dpi
# - API Level: 33 (Android 13)
```

## 🎯 Screenshots Obrigatórios (Ordem de Prioridade)

### 1. Tela de Login/Boas-vindas
**Arquivo**: `01-login-welcome.png`
**Objetivo**: Primeira impressão, mostrar marca e proposta de valor
**Elementos importantes**:
- Logo do Cozinha Pro
- Slogan: "Gestão Completa para Confeitarias"
- Botões de login/cadastro
- Design limpo e profissional

### 2. Dashboard Principal
**Arquivo**: `02-dashboard-main.png`
**Objetivo**: Mostrar visão geral e valor do app
**Elementos importantes**:
- Métricas principais (vendas do dia, estoque baixo, etc.)
- Gráficos de vendas
- Atalhos para funcionalidades principais
- Interface moderna e organizada

### 3. Gestão de Estoque
**Arquivo**: `03-inventory-management.png`
**Objetivo**: Demonstrar controle de estoque
**Elementos importantes**:
- Lista de produtos com quantidades
- Alertas de estoque baixo (ícones vermelhos)
- Botões de adicionar/editar
- Filtros e busca

### 4. Relatórios e Analytics
**Arquivo**: `04-reports-analytics.png`
**Objetivo**: Mostrar insights e relatórios
**Elementos importantes**:
- Gráficos de vendas (barras, pizza, linhas)
- KPIs importantes
- Período selecionável
- Dados realistas e positivos

### 5. Gestão de Clientes (CRM)
**Arquivo**: `05-customer-management.png`
**Objetivo**: Demonstrar CRM integrado
**Elementos importantes**:
- Lista de clientes com fotos
- Informações de contato
- Histórico de compras
- Sistema de fidelidade/pontos

### 6. Tela de Vendas/Pedidos
**Arquivo**: `06-sales-orders.png`
**Objetivo**: Mostrar processo de vendas
**Elementos importantes**:
- Lista de pedidos recentes
- Status dos pedidos (pendente, concluído, etc.)
- Valores e datas
- Botões de ação

### 7. Configurações/Perfil
**Arquivo**: `07-settings-profile.png`
**Objetivo**: Mostrar personalização e configurações
**Elementos importantes**:
- Perfil da empresa/usuário
- Opções de configuração
- Tema claro/escuro
- Configurações de notificação

## 🎨 Diretrizes de Design para Screenshots

### Dados de Exemplo (Realistas)

#### Dashboard
```
Vendas Hoje: R$ 1.247,50
Pedidos: 23
Clientes Ativos: 156
Produtos em Estoque: 89
Alertas: 3 produtos com estoque baixo
```

#### Produtos de Exemplo
```
1. Bolo de Chocolate - R$ 45,00 - Estoque: 12 unidades
2. Brigadeiro Gourmet - R$ 3,50 - Estoque: 2 unidades ⚠️
3. Torta de Morango - R$ 65,00 - Estoque: 8 unidades
4. Cupcake Red Velvet - R$ 8,00 - Estoque: 25 unidades
5. Brownie Premium - R$ 12,00 - Estoque: 1 unidade ⚠️
```

#### Clientes de Exemplo
```
1. Maria Silva - (11) 99999-1234 - Última compra: Hoje
2. João Santos - (11) 99999-5678 - Última compra: 2 dias atrás
3. Ana Costa - (11) 99999-9012 - Última compra: 1 semana atrás
4. Pedro Oliveira - (11) 99999-3456 - Última compra: 3 dias atrás
```

### Paleta de Cores
```
Primária: #6200EE (Roxo)
Secundária: #03DAC6 (Verde água)
Sucesso: #4CAF50 (Verde)
Alerta: #FF9800 (Laranja)
Erro: #F44336 (Vermelho)
Fundo: #FAFAFA (Cinza claro)
Texto: #212121 (Cinza escuro)
```

### Tipografia
- **iOS**: SF Pro Display
- **Android**: Roboto
- **Tamanhos**: 14sp (corpo), 16sp (subtítulos), 20sp (títulos)

## 📐 Especificações Técnicas

### Resolução e Qualidade
- **Formato**: PNG (sem compressão)
- **Qualidade**: Máxima (100%)
- **Espaço de cor**: sRGB
- **Profundidade**: 24-bit

### Dimensões Exatas

#### App Store (iOS)
```
iPhone 6.7": 1290x2796 pixels
iPhone 6.5": 1242x2688 pixels
iPhone 5.5": 1242x2208 pixels
iPad Pro 12.9": 2048x2732 pixels
```

#### Google Play (Android)
```
Phone: 1080x1920 pixels
7" Tablet: 1200x1920 pixels
10" Tablet: 1920x1200 pixels
```

## 🛠️ Ferramentas Recomendadas

### Captura
- **iOS**: Simulator built-in capture (Cmd+S)
- **Android**: Emulator built-in capture
- **Alternativa**: Fastlane Snapshot (automação)

### Edição
- **Figma**: Para composições e textos explicativos
- **Sketch**: Para designers Mac
- **Adobe XD**: Multiplataforma
- **Canva**: Templates prontos

### Otimização
- **TinyPNG**: Compressão sem perda
- **ImageOptim**: Otimização para Mac
- **Squoosh**: Ferramenta web do Google

## 📋 Checklist de Qualidade

### Antes da Captura
- [ ] Dispositivo/emulador configurado corretamente
- [ ] App com dados de exemplo realistas
- [ ] Tema e aparência definidos
- [ ] Orientação correta (portrait)
- [ ] Status bar limpo (bateria cheia, sinal forte)

### Durante a Captura
- [ ] Resolução exata conforme especificação
- [ ] Qualidade máxima (PNG)
- [ ] Elementos importantes visíveis
- [ ] Textos legíveis
- [ ] Cores corretas

### Após a Captura
- [ ] Arquivo nomeado corretamente
- [ ] Dimensões verificadas
- [ ] Qualidade visual aprovada
- [ ] Backup criado
- [ ] Versões para diferentes lojas

## 📱 Variações Necessárias

### Por Plataforma
- iOS: Design com elementos nativos (SF Symbols, etc.)
- Android: Design Material Design

### Por Tema
- Modo claro (principal)
- Modo escuro (alternativo)

### Por Idioma
- Português (Brasil) - Principal
- Inglês - Secundário

## 🚀 Automação (Avançado)

### Fastlane Snapshot (iOS)
```ruby
# Snapfile
devices([
  "iPhone 14 Pro Max",
  "iPhone 13 Pro",
  "iPad Pro (12.9-inch) (5th generation)"
])

scheme("CozinhaPro")
output_directory("./store-assets/screenshots/ios")
clear_previous_screenshots(true)
```

### Screengrab (Android)
```ruby
# Screengrabfile
app_package_name('com.cozinhapro.app')
use_tests_in_packages(['com.cozinhapro.screenshots'])
app_apk_path('app/build/outputs/apk/debug/app-debug.apk')
tests_apk_path('app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk')
```

---

**Próximos Passos:**
1. Configurar ambiente de desenvolvimento
2. Preparar dados de exemplo
3. Capturar screenshots seguindo este guia
4. Revisar qualidade e conformidade
5. Organizar arquivos por plataforma