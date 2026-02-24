# Documentação Técnica - Cozinha Pro: Controle Inteligente

## Visão Geral da Arquitetura

O Cozinha Pro é uma aplicação React Native desenvolvida com Expo, utilizando Firebase como backend. A arquitetura do projeto segue o padrão de hooks personalizados para gerenciamento de estado e lógica de negócios, com componentes React para a interface do usuário.

## Estrutura do Projeto

```
/src
  /components - Componentes reutilizáveis da UI
  /contexts - Contextos React para estado global
  /hooks - Hooks personalizados para lógica de negócios
  /navigation - Configuração de navegação
  /screens - Telas da aplicação
  /services - Serviços para comunicação com APIs e Firebase
  /utils - Utilitários e funções auxiliares
```

## Hooks Principais

### useInventoryHistory

Gerencia o histórico de movimentações de inventário, permitindo rastrear entradas, saídas e ajustes de estoque.

**Funcionalidades principais:**
- Busca de movimentações com filtros por tipo e data
- Registro de novas movimentações
- Cálculo de estatísticas de movimentação

**Exemplo de uso:**
```javascript
const { movements, loading, registerMovement, filterByType, getMovementStats } = useInventoryHistory();
```

### useNotificationManager

Gerencia notificações do sistema, permitindo criar, marcar como lidas e excluir notificações.

**Funcionalidades principais:**
- Busca de notificações do usuário atual
- Criação de novas notificações
- Filtragem por tipo e prioridade
- Gerenciamento de notificações lidas/não lidas

**Exemplo de uso:**
```javascript
const { notifications, unreadCount, createNotification, markAsRead } = useNotificationManager();
```

### useInventory

Gerencia os dados do inventário, permitindo adicionar, atualizar e remover itens.

**Funcionalidades principais:**
- Busca de itens do inventário
- Adição, atualização e remoção de itens
- Verificação de estoque baixo
- Geração de relatórios

**Exemplo de uso:**
```javascript
const { inventoryItems, loading, addInventoryItem, updateItemQuantity } = useInventory();
```

### useOrders

Gerencia pedidos, permitindo criar, atualizar e acompanhar o status de pedidos.

**Funcionalidades principais:**
- Busca de pedidos com filtros
- Criação e atualização de pedidos
- Gerenciamento de status de pedido e pagamento

**Exemplo de uso:**
```javascript
const { orders, loading, addOrder, updateOrderStatus } = useOrders();
```

## Componentes Principais

### InventoryHistoryComponent

Exibe o histórico de movimentações de inventário com filtros e detalhes.

**Props:**
- `productId` (opcional): ID do produto para filtrar movimentações
- `limit`: Limite de movimentações a exibir
- `onViewAllPress`: Função para ver todas as movimentações
- `hideViewAll`: Ocultar botão "Ver todos"

## Serviços

### inventoryMovementService

Serviço para gerenciar movimentações de inventário no Firestore.

**Métodos principais:**
- `registerMovement`: Registra uma nova movimentação
- `getProductMovements`: Busca movimentações de um produto específico
- `getAllMovements`: Busca todas as movimentações com filtros

## Testes

O projeto utiliza Jest e React Testing Library para testes unitários e de integração. Os testes estão organizados em pastas `__tests__` dentro de cada diretório principal.

### Executando Testes

```bash
# Executar todos os testes
npm test

# Executar testes com watch mode
npm run test:watch

# Executar testes com cobertura
npm run test:coverage
```

## Fluxos Principais

### Fluxo de Movimentação de Inventário

1. Usuário acessa a tela de Inventário
2. Seleciona um produto e escolhe registrar entrada/saída/ajuste
3. O hook `useInventoryHistory` chama o método `registerMovement`
4. O serviço `inventoryMovementService` registra a movimentação no Firestore
5. A quantidade do produto é atualizada no inventário
6. Se a quantidade ficar abaixo do mínimo, uma notificação é criada

### Fluxo de Notificações

1. Eventos do sistema (estoque baixo, novos pedidos) geram notificações
2. O hook `useNotificationManager` gerencia o estado das notificações
3. Componentes como `NotificationCenter` exibem as notificações ao usuário
4. Usuário pode marcar como lidas ou excluir notificações

## Boas Práticas de Desenvolvimento

1. **Hooks Personalizados**: Encapsular lógica de negócios em hooks reutilizáveis
2. **Componentes Desacoplados**: Criar componentes independentes e reutilizáveis
3. **Testes Automatizados**: Manter cobertura de testes para funcionalidades críticas
4. **Tratamento de Erros**: Implementar tratamento adequado de erros e feedback ao usuário
5. **Otimização de Performance**: Utilizar técnicas como memoização e carregamento sob demanda

## Próximos Passos de Desenvolvimento

1. Implementar testes automatizados para todos os hooks e componentes
2. Adicionar sistema de logs para rastreamento de ações
3. Melhorar a documentação técnica e do usuário
4. Implementar integrações externas (APIs de fornecedores, sistemas de pagamento)
5. Otimizar performance para grandes volumes de dados