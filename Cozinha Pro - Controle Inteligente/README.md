# Cozinha Pro - Controle Inteligente

Aplicativo de gerenciamento completo para confeitarias e pequenos negócios de alimentos, com gestão de clientes, vendas, estoque, produção e muito mais.

## Funcionalidades

- Dashboard com métricas de negócio
- Gerenciamento de estoque
- Controle de pedidos
- Registro de vendas
- Gerenciamento de clientes
  - Sistema de fidelidade
  - Histórico de compras
  - Feedback de clientes
  - Segmentação de clientes
- Planejamento de produção
- Fluxo de caixa
- Cálculo de custos
- Gerenciamento de promoções
- Sistema de cache e otimização de performance
- Sincronização offline e operações pendentes
- Backup automático e restauração de dados

## Requisitos

- Node.js 14.x ou superior
- npm 6.x ou superior
- React Native CLI ou Expo
- Firebase (conta e projeto configurado)

## Instalação

1. Clone o repositório
```bash
git clone https://github.com/seu-username/cozinha-pro.git
cd cozinha-pro
```

2. Instale as dependências
```bash
npm install
```

3. Instale as bibliotecas necessárias
```bash
npm install @react-native-async-storage/async-storage
npm install @react-native-community/netinfo
npm install expo-file-system expo-sharing expo-document-picker
```

4. Configure o Firebase
Crie um arquivo `src/firebase/config.js` com suas credenciais Firebase:

```javascript
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "SUA_API_KEY",
  authDomain: "seu-projeto.firebaseapp.com",
  projectId: "seu-projeto",
  storageBucket: "seu-projeto.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

export { app, db, auth };
```

## Executando o Projeto

Para iniciar o projeto em modo de desenvolvimento:

```bash
npx react-native run-android
# ou
npx react-native run-ios
```

## Sistema de Cache

O aplicativo agora inclui um sistema de cache para melhorar a performance, reduzindo chamadas desnecessárias ao Firestore. O sistema de cache armazena dados frequentemente acessados localmente no dispositivo através do AsyncStorage, diminuindo o tempo de carregamento e permitindo o uso parcial do aplicativo mesmo sem conexão com a internet.

### Funcionalidades do Cache

- Armazenamento local de dados com tempo de expiração (TTL)
- Estatísticas de uso do cache (hits, misses, tamanho)
- Invalidação seletiva de itens do cache
- Tela dedicada para gerenciamento de cache
- Integração com todos os hooks de dados da aplicação

### Como Usar o Cache no Código

```javascript
import useCache from '../hooks/useCache';

const MyComponent = () => {
  const { withCache, clearCache } = useCache();
  
  const fetchDataWithCache = async () => {
    const { data, fromCache } = await withCache(
      'cache_key',
      async () => {
        // Esta função só será executada se o cache estiver expirado ou vazio
        const result = await fetchDataFromServer();
        return result;
      },
      { ttl: 300000 } // Define o tempo de vida (TTL) do cache em milissegundos (5 minutos)
    );
    
    // Use os dados
    console.log('Dados:', data);
    console.log('Carregado do cache:', fromCache);
  };
  
  return (
    // ...
  );
};
```

## Sistema de Sincronização Offline

O aplicativo possui um sistema de sincronização offline que permite continuar usando o app mesmo sem conexão com a internet. O sistema detecta automaticamente o estado da conexão e gerencia operações pendentes, sincronizando-as quando a conexão é restaurada.

### Funcionalidades da Sincronização Offline

- Detecção automática do estado de conexão
- Armazenamento local de operações realizadas offline
- Sincronização automática quando a conexão é restaurada
- Modo offline manual para economizar dados
- Interface visual indicando o estado da conexão
- Estatísticas de sincronização e operações pendentes

### Como Usar a Sincronização Offline no Código

```javascript
import useOfflineSync from '../hooks/useOfflineSync';

const MyComponent = () => {
  const { 
    isOnline,
    offlineMode,
    createDocument,
    updateDocument,
    deleteDocument,
    toggleOfflineMode,
    forceSync
  } = useOfflineSync();
  
  const handleAddItem = async (data) => {
    // Usar métodos de sincronização em vez dos métodos diretos do Firestore
    const result = await createDocument('collection_name', data);
    
    if (result.online) {
      console.log('Item adicionado online');
    } else {
      console.log('Item salvo offline e será sincronizado posteriormente');
    }
  };
  
  return (
    <View>
      {!isOnline && (
        <Text>Você está offline, mas pode continuar usando o aplicativo</Text>
      )}
      
      <Button onPress={() => handleAddItem(newData)}>
        Adicionar Item
      </Button>
      
      <Button onPress={toggleOfflineMode}>
        {offlineMode ? 'Desativar' : 'Ativar'} Modo Offline
      </Button>
      
      <Button onPress={forceSync} disabled={!isOnline || offlineMode}>
        Sincronizar Agora
      </Button>
    </View>
  );
};
```

## Sistema de Backup Automático

O aplicativo inclui um sistema robusto de backup automático que protege seus dados e permite a recuperação em caso de emergência. O sistema permite configurar backups programados em diferentes frequências e manter um histórico de backups para fácil recuperação.

### Funcionalidades do Sistema de Backup

- Backup automático com frequência configurável (diária, semanal ou mensal)
- Backup manual sob demanda
- Exportação de backups para armazenamento externo
- Histórico de backups com informações detalhadas
- Restauração simplificada a partir de arquivos de backup
- Interface completa para gerenciamento de backups

### Como Usar o Sistema de Backup no Código

```javascript
import useBackup from '../hooks/useBackup';

const MyComponent = () => {
  const { 
    isCreatingBackup,
    isRestoringBackup,
    backupHistory,
    autoBackupEnabled,
    autoBackupFrequency,
    lastBackupDate,
    isBackupDue,
    createBackup,
    restoreBackup,
    restoreFromHistory,
    toggleAutoBackup,
    setBackupFrequency
  } = useBackup();
  
  // Criar backup manual
  const handleCreateBackup = async () => {
    await createBackup(false); // false = backup manual
  };
  
  // Ativar backup automático com frequência semanal
  const activateAutoBackup = () => {
    toggleAutoBackup(true);
    setBackupFrequency('weekly');
  };
  
  // Restaurar a partir de um arquivo
  const handleRestore = async () => {
    await restoreBackup();
  };
  
  return (
    <View>
      <Text>Último backup: {lastBackupDate?.toLocaleDateString() || 'Nunca'}</Text>
      
      <Button 
        onPress={handleCreateBackup} 
        loading={isCreatingBackup}
      >
        Criar Backup
      </Button>
      
      <Button onPress={activateAutoBackup}>
        Ativar Backup Automático Semanal
      </Button>
      
      <Button 
        onPress={handleRestore}
        loading={isRestoringBackup}
      >
        Restaurar Backup
      </Button>
    </View>
  );
};
```

## Próximos Passos

- Otimização de performance
- Implementação de testes automatizados
- Implementação de monitoramento de erros
- Documentação completa

## Licença

Este projeto está licenciado sob a licença MIT - veja o arquivo [LICENSE](LICENSE) para mais detalhes. 