# Guia de Preparação para Submissão às Lojas

## ✅ Itens Implementados

### Segurança
- [x] Configuração Firebase com variáveis de ambiente
- [x] Arquivo .env criado
- [x] .gitignore atualizado
- [x] Credenciais removidas do código

### Configuração de Build
- [x] app.json configurado para produção
- [x] eas.json criado
- [x] Scripts de build adicionados
- [x] Configurações iOS/Android

### Documentação Legal
- [x] Política de Privacidade
- [x] Termos de Uso
- [x] Conformidade LGPD

### Qualidade de Código
- [x] Jest configurado
- [x] Estrutura de testes
- [x] Scripts de lint

## 🔧 Próximos Passos Obrigatórios

### 1. Configurar Credenciais Firebase (CRÍTICO)
```bash
# Edite o arquivo .env com suas credenciais reais:
FIREBASE_API_KEY=sua_api_key_real
FIREBASE_AUTH_DOMAIN=seu_projeto.firebaseapp.com
FIREBASE_PROJECT_ID=seu_projeto_id
# ... etc
```

### 2. Instalar EAS CLI
```bash
npm install -g @expo/eas-cli
eas login
eas build:configure
```

### 3. Configurar Contas de Desenvolvedor

#### Apple Developer Account
- Criar conta em developer.apple.com
- Pagar taxa anual ($99)
- Configurar App Store Connect
- Gerar certificados e provisioning profiles

#### Google Play Console
- Criar conta em play.google.com/console
- Pagar taxa única ($25)
- Configurar app no console
- Gerar keystore para assinatura

### 4. Assets Obrigatórios

#### Ícones
- [x] icon.png (1024x1024)
- [x] adaptive-icon.png (Android)
- [x] favicon.png (Web)

#### Screenshots Necessários
- [ ] iPhone 6.7" (1290x2796)
- [ ] iPhone 6.5" (1242x2688)
- [ ] iPhone 5.5" (1242x2208)
- [ ] iPad Pro 12.9" (2048x2732)
- [ ] Android Phone (1080x1920)
- [ ] Android Tablet (1200x1920)

#### Splash Screen
- [x] splash.png configurado

### 5. Metadados da Loja

#### App Store (iOS)
```
Nome: Cozinha Pro - Controle Inteligente
Subtítulo: Gestão Completa para Confeitarias
Descrição: Aplicativo completo para gestão de confeitarias...
Palavras-chave: confeitaria, gestão, estoque, vendas
Categoria: Business
Classificação: 4+
```

#### Google Play Store
```
Título: Cozinha Pro - Controle Inteligente
Descrição curta: Gestão completa para confeitarias
Descrição completa: [Mesma do iOS]
Categoria: Business
Classificação de conteúdo: Livre
```

### 6. Testes Obrigatórios

#### Testes Funcionais
- [ ] Login/logout
- [ ] CRUD de produtos
- [ ] Geração de relatórios
- [ ] Backup/restore
- [ ] Modo offline

#### Testes de Dispositivo
- [ ] iPhone (diferentes modelos)
- [ ] Android (diferentes fabricantes)
- [ ] Tablets
- [ ] Diferentes versões do OS

#### Testes de Performance
- [ ] Tempo de carregamento < 3s
- [ ] Uso de memória otimizado
- [ ] Bateria não drena excessivamente
- [ ] Funciona offline

### 7. Compliance e Segurança

#### LGPD/GDPR
- [x] Política de privacidade
- [ ] Consentimento de cookies
- [ ] Opção de exclusão de dados
- [ ] Portabilidade de dados

#### Segurança
- [x] Dados criptografados
- [x] Autenticação segura
- [ ] Teste de penetração
- [ ] Auditoria de segurança

### 8. Build de Produção

#### Android
```bash
# Build AAB para Play Store
eas build --platform android --profile production

# Verificar assinatura
keytool -printcert -jarfile app.aab
```

#### iOS
```bash
# Build IPA para App Store
eas build --platform ios --profile production

# Upload para App Store Connect
eas submit --platform ios
```

### 9. Submissão

#### Checklist Final
- [ ] App testado em dispositivos reais
- [ ] Screenshots em todas as resoluções
- [ ] Descrições traduzidas (se aplicável)
- [ ] Política de privacidade acessível
- [ ] Termos de uso acessíveis
- [ ] Suporte técnico configurado
- [ ] Preço definido (se pago)
- [ ] Disponibilidade por país

#### Processo de Revisão
- **iOS:** 1-7 dias
- **Android:** 1-3 dias
- Possíveis rejeições e correções

### 10. Pós-Lançamento

#### Monitoramento
- [ ] Analytics configurado
- [ ] Crash reporting
- [ ] Reviews e ratings
- [ ] Performance metrics

#### Atualizações
- [ ] Plano de atualizações
- [ ] Correção de bugs
- [ ] Novos recursos
- [ ] Compatibilidade com novas versões do OS

## 📋 Comandos Úteis

```bash
# Instalar dependências
npm install

# Executar testes
npm run test:coverage

# Build de desenvolvimento
eas build --profile development

# Build de produção
eas build --profile production

# Submeter para lojas
eas submit

# Verificar configuração
eas build:configure
```

## 🚨 Avisos Importantes

1. **Nunca commite credenciais** no repositório
2. **Teste em dispositivos reais** antes da submissão
3. **Mantenha backups** dos keystores e certificados
4. **Monitore reviews** após o lançamento
5. **Prepare suporte** para usuários

## 📞 Suporte

Para dúvidas sobre este guia:
- Email: dev@cozinhapro.com
- Documentação: [Link para docs]
- Issues: [Link para GitHub issues]

---

**Estimativa Total:** 3-5 semanas para conclusão completa