import SQLite from 'react-native-sqlite-storage';

// Configuração do SQLite
SQLite.DEBUG(true);
SQLite.enablePromise(true);

class DatabaseService {
  constructor() {
    this.database = null;
  }

  // Inicializar banco de dados
  async inicializar() {
    try {
      this.database = await SQLite.openDatabase({
        name: 'CozinhaPro.db',
        location: 'default',
        createFromLocation: '~CozinhaPro.db'
      });
      
      console.log('Banco de dados conectado com sucesso');
      await this.criarTabelas();
      return this.database;
    } catch (error) {
      console.error('Erro ao conectar com o banco de dados:', error);
      throw error;
    }
  }

  // Criar tabelas necessárias
  async criarTabelas() {
    try {
      // Tabela de Produtos
      await this.executarQuery(`
        CREATE TABLE IF NOT EXISTS produtos (
          id TEXT PRIMARY KEY,
          nome TEXT NOT NULL,
          categoria TEXT NOT NULL,
          unidadeMedida TEXT NOT NULL,
          codigoBarras TEXT,
          fornecedorPrincipal TEXT,
          precoAtual REAL NOT NULL DEFAULT 0,
          precoMinimo REAL DEFAULT 0,
          precoMaximo REAL DEFAULT 0,
          alertaVariacao REAL DEFAULT 10,
          ativo INTEGER DEFAULT 1,
          dataCadastro TEXT DEFAULT CURRENT_TIMESTAMP,
          dataUltimaAtualizacao TEXT DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Tabela de Histórico de Preços
      await this.executarQuery(`
        CREATE TABLE IF NOT EXISTS historico_precos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          produtoId TEXT NOT NULL,
          precoAnterior REAL NOT NULL,
          precoNovo REAL NOT NULL,
          fornecedorId TEXT,
          observacao TEXT,
          data TEXT DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (produtoId) REFERENCES produtos(id)
        )
      `);

      // Tabela de Fornecedores
      await this.executarQuery(`
        CREATE TABLE IF NOT EXISTS fornecedores (
          id TEXT PRIMARY KEY,
          nome TEXT NOT NULL,
          contato TEXT,
          email TEXT,
          telefone TEXT,
          endereco TEXT,
          observacoes TEXT,
          condicoesPagamento TEXT,
          prazoEntrega INTEGER DEFAULT 0,
          avaliacaoQualidade REAL DEFAULT 0,
          ativo INTEGER DEFAULT 1,
          dataCadastro TEXT DEFAULT CURRENT_TIMESTAMP,
          dataUltimaAtualizacao TEXT DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Tabela de Receitas (Fichas Técnicas)
      await this.executarQuery(`
        CREATE TABLE IF NOT EXISTS receitas (
          id TEXT PRIMARY KEY,
          nome TEXT NOT NULL,
          categoria TEXT NOT NULL,
          tempoPreparo INTEGER DEFAULT 0,
          rendimento INTEGER DEFAULT 1,
          custoTotal REAL DEFAULT 0,
          precoVenda REAL DEFAULT 0,
          margemLucro REAL DEFAULT 0,
          modoPreparo TEXT,
          observacoes TEXT,
          fotos TEXT,
          ativo INTEGER DEFAULT 1,
          dataCriacao TEXT DEFAULT CURRENT_TIMESTAMP,
          dataUltimaAtualizacao TEXT DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Tabela de Ingredientes das Receitas
      await this.executarQuery(`
        CREATE TABLE IF NOT EXISTS receita_ingredientes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          receitaId TEXT NOT NULL,
          produtoId TEXT NOT NULL,
          quantidade REAL NOT NULL,
          unidade TEXT NOT NULL,
          custo REAL DEFAULT 0,
          FOREIGN KEY (receitaId) REFERENCES receitas(id),
          FOREIGN KEY (produtoId) REFERENCES produtos(id)
        )
      `);

      // Criar índices para performance
      await this.executarQuery('CREATE INDEX IF NOT EXISTS idx_produtos_categoria ON produtos(categoria)');
      await this.executarQuery('CREATE INDEX IF NOT EXISTS idx_produtos_nome ON produtos(nome)');
      await this.executarQuery('CREATE INDEX IF NOT EXISTS idx_historico_produto ON historico_precos(produtoId)');
      await this.executarQuery('CREATE INDEX IF NOT EXISTS idx_historico_data ON historico_precos(data)');
      await this.executarQuery('CREATE INDEX IF NOT EXISTS idx_receitas_categoria ON receitas(categoria)');
      await this.executarQuery('CREATE INDEX IF NOT EXISTS idx_receita_ingredientes ON receita_ingredientes(receitaId)');

      console.log('Tabelas criadas com sucesso');
      
      // Inserir dados iniciais se necessário
      await this.inserirDadosIniciais();
    } catch (error) {
      console.error('Erro ao criar tabelas:', error);
      throw error;
    }
  }

  // Executar query SQL
  async executarQuery(sql, params = []) {
    try {
      if (!this.database) {
        await this.inicializar();
      }

      const [results] = await this.database.executeSql(sql, params);
      
      // Converter resultados para array
      const rows = [];
      for (let i = 0; i < results.rows.length; i++) {
        rows.push(results.rows.item(i));
      }
      
      return rows;
    } catch (error) {
      console.error('Erro ao executar query:', error);
      throw error;
    }
  }

  // Inserir dados iniciais
  async inserirDadosIniciais() {
    try {
      // Verificar se já existem dados
      const produtos = await this.executarQuery('SELECT COUNT(*) as count FROM produtos');
      
      if (produtos[0].count === 0) {
        // Inserir categorias padrão de produtos
        const categoriasIniciais = [
          { id: '1', nome: 'Carne Bovina', categoria: 'carnes', unidadeMedida: 'kg', precoAtual: 35.00 },
          { id: '2', nome: 'Frango', categoria: 'carnes', unidadeMedida: 'kg', precoAtual: 12.00 },
          { id: '3', nome: 'Tomate', categoria: 'vegetais', unidadeMedida: 'kg', precoAtual: 8.00 },
          { id: '4', nome: 'Cebola', categoria: 'vegetais', unidadeMedida: 'kg', precoAtual: 4.50 },
          { id: '5', nome: 'Sal', categoria: 'temperos', unidadeMedida: 'kg', precoAtual: 2.50 },
          { id: '6', nome: 'Óleo de Soja', categoria: 'óleos', unidadeMedida: 'litro', precoAtual: 6.00 }
        ];

        for (const produto of categoriasIniciais) {
          await this.executarQuery(
            'INSERT INTO produtos (id, nome, categoria, unidadeMedida, precoAtual, precoMinimo, precoMaximo) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [produto.id, produto.nome, produto.categoria, produto.unidadeMedida, produto.precoAtual, produto.precoAtual * 0.8, produto.precoAtual * 1.5]
          );
        }

        console.log('Dados iniciais inseridos com sucesso');
      }
    } catch (error) {
      console.error('Erro ao inserir dados iniciais:', error);
    }
  }

  // Fechar conexão
  async fechar() {
    try {
      if (this.database) {
        await this.database.close();
        console.log('Conexão com banco de dados fechada');
      }
    } catch (error) {
      console.error('Erro ao fechar banco de dados:', error);
    }
  }

  // Backup do banco de dados
  async criarBackup() {
    try {
      // Implementar lógica de backup
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupName = `CozinhaPro_backup_${timestamp}.db`;
      
      // Aqui você pode implementar a lógica específica de backup
      // Por exemplo, copiar o arquivo do banco ou exportar dados
      
      console.log(`Backup criado: ${backupName}`);
      return backupName;
    } catch (error) {
      console.error('Erro ao criar backup:', error);
      throw error;
    }
  }
}

// Instância singleton
const databaseService = new DatabaseService();
export default databaseService;