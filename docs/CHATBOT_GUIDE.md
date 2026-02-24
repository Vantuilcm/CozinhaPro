# 🤖 Guia do Sistema de Chatbot Inteligente

## Visão Geral

O Sistema de Chatbot Inteligente da Cozinha Pro é um assistente IA que permite aos usuários interagir naturalmente com as funcionalidades do aplicativo através de conversas em linguagem natural.

## 🚀 Funcionalidades Principais

### Detecção de Intenções
O chatbot reconhece automaticamente as seguintes intenções:

- **Saudações**: "olá", "oi", "bom dia"
- **Verificação de Estoque**: "verificar estoque", "produtos em falta"
- **Análise de Vendas**: "vendas hoje", "relatório de vendas"
- **Previsão de Demanda**: "previsão", "demanda futura"
- **Relatórios Financeiros**: "financeiro", "DRE", "lucro"
- **Análise de Preços**: "preços", "precificação"
- **Sugestões de Receitas**: "receita", "cardápio"
- **Cálculo de Custos**: "custo", "margem"
- **Métricas de Performance**: "performance", "indicadores"
- **Ajuda**: "ajuda", "como usar"

### Integração com Serviços
O chatbot se integra com todos os principais serviços do app:

- `demandPredictionService` - Previsões de demanda
- `analyticsService` - Análises e relatórios
- `estoqueService` - Gestão de estoque
- `financeiroService` - Relatórios financeiros
- `PrecificacaoService` - Análise de preços
- `firestoreService` - Persistência de dados

## 📱 Componentes de Interface

### ChatbotInterface
Componente principal que fornece a interface completa do chatbot:

```javascript
import ChatbotInterface from '../components/ChatbotInterface';

<ChatbotInterface
  navigation={navigation}
  onClose={() => setModalVisible(false)}
/>
```

**Props:**
- `navigation`: Objeto de navegação do React Navigation
- `onClose`: Função chamada ao fechar o chatbot

### ChatbotFloatingButton
Botão flutuante para acesso rápido ao chatbot:

```javascript
import ChatbotFloatingButton from '../components/ChatbotFloatingButton';

<ChatbotFloatingButton
  navigation={navigation}
  style={{ bottom: 100 }} // Opcional
/>
```

**Props:**
- `navigation`: Objeto de navegação
- `style`: Estilos customizados (opcional)

### ChatbotScreen
Tela dedicada para o chatbot:

```javascript
// Navegação para a tela do chatbot
navigation.navigate('ChatbotScreen');
```

## 🔧 Hook useChatbot

Hook personalizado para gerenciar o estado e funcionalidades do chatbot:

```javascript
import useChatbot from '../hooks/useChatbot';

const {
  isInitialized,
  isLoading,
  messages,
  suggestions,
  sendMessage,
  clearConversation,
  error
} = useChatbot();
```

### Propriedades Retornadas

#### Estado
- `isInitialized`: Boolean - Se o chatbot foi inicializado
- `isLoading`: Boolean - Se está processando uma mensagem
- `isTyping`: Boolean - Se está simulando digitação
- `messages`: Array - Histórico de mensagens
- `suggestions`: Array - Sugestões contextuais
- `error`: String - Mensagem de erro (se houver)

#### Ações
- `sendMessage(text)`: Enviar mensagem
- `clearConversation()`: Limpar conversa
- `getContextualSuggestions(context)`: Obter sugestões
- `rateResponse(messageId, rating)`: Avaliar resposta
- `getStats()`: Obter estatísticas de uso

#### Utilitários
- `hasMessages`: Boolean - Se há mensagens
- `lastMessage`: Object - Última mensagem
- `messageCount`: Number - Quantidade de mensagens

## 🛠️ Serviço chatbotService

### Inicialização
```javascript
import { chatbotService } from '../services/chatbotService';

const result = await chatbotService.initialize(userId);
if (result.success) {
  console.log('Chatbot inicializado com sucesso');
}
```

### Processamento de Mensagens
```javascript
const response = await chatbotService.processMessage('verificar estoque');
if (response.success) {
  console.log('Resposta:', response.response.content);
  console.log('Sugestões:', response.suggestions);
}
```

### Métodos Principais

#### `initialize(userId)`
Inicializa o chatbot para um usuário específico.

**Parâmetros:**
- `userId`: String - ID do usuário

**Retorna:**
```javascript
{
  success: boolean,
  error?: string
}
```

#### `processMessage(message, context?)`
Processa uma mensagem do usuário.

**Parâmetros:**
- `message`: String - Mensagem do usuário
- `context`: Object - Contexto da conversa (opcional)

**Retorna:**
```javascript
{
  success: boolean,
  response: {
    type: 'bot',
    content: string,
    actions?: Array,
    suggestions?: Array
  },
  suggestions: Array,
  context?: Object,
  error?: string
}
```

#### `detectIntent(message)`
Detecta a intenção de uma mensagem.

**Parâmetros:**
- `message`: String - Mensagem para análise

**Retorna:**
- String - Intenção detectada

#### `getQuickSuggestions()`
Obtém sugestões rápidas padrão.

**Retorna:**
- Array - Lista de sugestões

#### `clearHistory()`
Limpa o histórico de conversas.

#### `getConversationHistory()`
Obtém o histórico de conversas.

**Retorna:**
- Array - Mensagens do histórico

## 🎨 Personalização

### Temas
O chatbot utiliza o sistema de temas do app:

```javascript
const { theme } = useTheme();

// Cores utilizadas:
// theme.primary - Cor principal
// theme.background - Fundo
// theme.surface - Superfícies
// theme.text - Texto principal
// theme.textSecondary - Texto secundário
// theme.border - Bordas
// theme.accent - Cor de destaque
```

### Customização de Respostas
Para adicionar novas intenções ou modificar respostas:

1. **Adicionar nova intenção em `detectIntent()`:**
```javascript
if (message.includes('nova_funcionalidade')) {
  return 'nova_intent';
}
```

2. **Implementar resposta em `generateResponse()`:**
```javascript
case 'nova_intent':
  return {
    type: 'bot',
    content: 'Resposta para nova funcionalidade',
    suggestions: ['Sugestão 1', 'Sugestão 2']
  };
```

## 📊 Métricas e Analytics

### Coleta de Dados
O chatbot coleta automaticamente:
- Mensagens enviadas
- Intenções detectadas
- Tempo de resposta
- Avaliações dos usuários
- Erros e falhas

### Relatórios
```javascript
const stats = await chatbotService.getUsageStats();
console.log('Estatísticas:', stats);
```

## 🧪 Testes

### Executar Testes
```bash
npm test chatbotService.test.js
```

### Cobertura de Testes
Os testes cobrem:
- Inicialização do serviço
- Detecção de intenções
- Processamento de mensagens
- Integração com serviços
- Tratamento de erros
- Performance

## 🚀 Integração no App

### 1. Adicionar ao Navigator
```javascript
// Em seu navigator principal
import ChatbotScreen from '../screens/ChatbotScreen';

<Stack.Screen 
  name="ChatbotScreen" 
  component={ChatbotScreen}
  options={{ headerShown: false }}
/>
```

### 2. Adicionar Botão Flutuante
```javascript
// Em telas onde deseja o acesso rápido
import ChatbotFloatingButton from '../components/ChatbotFloatingButton';

return (
  <View style={styles.container}>
    {/* Seu conteúdo */}
    <ChatbotFloatingButton navigation={navigation} />
  </View>
);
```

### 3. Integração com Menu
```javascript
// Adicionar item no menu principal
{
  title: 'Assistente IA',
  icon: 'chatbubble-ellipses',
  onPress: () => navigation.navigate('ChatbotScreen')
}
```

## 🔒 Segurança e Privacidade

### Dados Armazenados
- Histórico de conversas (local)
- Preferências do usuário
- Métricas de uso (anonimizadas)

### Boas Práticas
- Não armazenar dados sensíveis
- Limitar histórico a 100 mensagens
- Validar todas as entradas
- Sanitizar respostas

## 🐛 Troubleshooting

### Problemas Comuns

1. **Chatbot não inicializa**
   - Verificar se o usuário está autenticado
   - Verificar conexão com Firestore

2. **Respostas lentas**
   - Verificar conexão de internet
   - Verificar performance dos serviços integrados

3. **Intenções não detectadas**
   - Adicionar mais palavras-chave
   - Melhorar algoritmo de detecção

### Debug
```javascript
// Habilitar logs detalhados
chatbotService.enableDebugMode = true;
```

## 🔄 Atualizações Futuras

### Roadmap
- [ ] Integração com APIs de NLP externas
- [ ] Suporte a comandos de voz
- [ ] Análise de sentimentos
- [ ] Respostas mais contextuais
- [ ] Integração com notificações push
- [ ] Dashboard de analytics
- [ ] Treinamento de modelo personalizado

### Contribuição
Para contribuir com melhorias:
1. Criar testes para novas funcionalidades
2. Documentar mudanças
3. Seguir padrões de código existentes
4. Testar integração com serviços existentes

---

**Desenvolvido para Cozinha Pro - Controle Inteligente**

*Para mais informações, consulte a documentação técnica ou entre em contato com a equipe de desenvolvimento.*