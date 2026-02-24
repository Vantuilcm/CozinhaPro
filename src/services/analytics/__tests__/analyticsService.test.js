/**
 * Testes para o serviço de Análise de Dados e Previsão de Demanda
 */

import analyticsService from '../analyticsService';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../../../config/firebase';

// Mock do Firebase Firestore
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  getDocs: jest.fn(),
  orderBy: jest.fn()
}));

jest.mock('../../../config/firebase', () => ({
  db: {}
}));

describe('Serviço de Análise de Dados', () => {
  // Dados de teste
  const mockHistoricalData = [
    { date: new Date('2023-01-01'), quantity: 10, revenue: 1000 },
    { date: new Date('2023-01-02'), quantity: 12, revenue: 1200 },
    { date: new Date('2023-01-03'), quantity: 8, revenue: 800 },
    { date: new Date('2023-01-04'), quantity: 15, revenue: 1500 },
    { date: new Date('2023-01-05'), quantity: 11, revenue: 1100 },
    { date: new Date('2023-01-06'), quantity: 9, revenue: 900 },
    { date: new Date('2023-01-07'), quantity: 14, revenue: 1400 },
    { date: new Date('2023-01-08'), quantity: 13, revenue: 1300 },
    { date: new Date('2023-01-09'), quantity: 10, revenue: 1000 },
    { date: new Date('2023-01-10'), quantity: 12, revenue: 1200 },
    { date: new Date('2023-01-11'), quantity: 16, revenue: 1600 },
    { date: new Date('2023-01-12'), quantity: 14, revenue: 1400 },
    { date: new Date('2023-01-13'), quantity: 11, revenue: 1100 },
    { date: new Date('2023-01-14'), quantity: 13, revenue: 1300 },
    { date: new Date('2023-01-15'), quantity: 15, revenue: 1500 },
    { date: new Date('2023-01-16'), quantity: 17, revenue: 1700 },
    { date: new Date('2023-01-17'), quantity: 14, revenue: 1400 },
    { date: new Date('2023-01-18'), quantity: 12, revenue: 1200 },
    { date: new Date('2023-01-19'), quantity: 16, revenue: 1600 },
    { date: new Date('2023-01-20'), quantity: 18, revenue: 1800 },
  ];

  const mockQuerySnapshot = {
    forEach: jest.fn(callback => {
      mockHistoricalData.forEach((item, index) => {
        callback({
          id: `doc${index}`,
          data: () => ({
            date: {
              toDate: () => item.date
            },
            products: [
              { id: 'product1', quantity: item.quantity, price: item.revenue / item.quantity }
            ]
          })
        });
      });
    })
  };

  beforeEach(() => {
    // Limpar todos os mocks antes de cada teste
    jest.clearAllMocks();
    
    // Configurar mocks para retornar dados de teste
    collection.mockReturnValue('salesRef');
    query.mockReturnValue('query');
    getDocs.mockResolvedValue(mockQuerySnapshot);
  });

  describe('getProductHistoricalData', () => {
    it('deve buscar dados históricos corretamente', async () => {
      const result = await analyticsService.getProductHistoricalData('product1', 30);
      
      expect(collection).toHaveBeenCalledWith(db, 'sales');
      expect(query).toHaveBeenCalled();
      expect(getDocs).toHaveBeenCalledWith('query');
      expect(result.length).toBe(mockHistoricalData.length);
      expect(result[0]).toHaveProperty('date');
      expect(result[0]).toHaveProperty('quantity');
      expect(result[0]).toHaveProperty('revenue');
    });

    it('deve lidar com erros ao buscar dados', async () => {
      getDocs.mockRejectedValue(new Error('Erro de teste'));
      
      await expect(analyticsService.getProductHistoricalData('product1', 30))
        .rejects.toThrow('Falha ao recuperar dados históricos de vendas');
    });
  });

  describe('movingAverageForecasting', () => {
    it('deve gerar previsões usando média móvel', () => {
      const forecastDays = 7;
      const result = analyticsService.movingAverageForecasting(mockHistoricalData, 7, forecastDays);
      
      expect(result).toHaveLength(forecastDays);
      expect(result[0]).toHaveProperty('date');
      expect(result[0]).toHaveProperty('quantity');
      expect(result[0]).toHaveProperty('isForecasted', true);
      expect(result[0]).toHaveProperty('confidenceInterval');
      expect(result[0].confidenceInterval).toHaveProperty('lower');
      expect(result[0].confidenceInterval).toHaveProperty('upper');
    });

    it('deve lançar erro quando não há dados suficientes', () => {
      const insufficientData = mockHistoricalData.slice(0, 5);
      
      expect(() => analyticsService.movingAverageForecasting(insufficientData, 7, 7))
        .toThrow('Dados históricos insuficientes para previsão confiável');
    });
  });

  describe('seasonalForecastingARIMA', () => {
    it('deve gerar previsões usando modelo sazonal', () => {
      const forecastDays = 7;
      const result = analyticsService.seasonalForecastingARIMA(mockHistoricalData, forecastDays);
      
      expect(result).toHaveLength(forecastDays);
      expect(result[0]).toHaveProperty('date');
      expect(result[0]).toHaveProperty('quantity');
      expect(result[0]).toHaveProperty('isForecasted', true);
      expect(result[0]).toHaveProperty('confidenceInterval');
    });

    it('deve lançar erro quando não há dados suficientes', () => {
      const insufficientData = mockHistoricalData.slice(0, 10);
      
      expect(() => analyticsService.seasonalForecastingARIMA(insufficientData, 7))
        .toThrow('Dados históricos insuficientes para previsão sazonal');
    });
  });

  describe('analyzeProductCorrelations', () => {
    it('deve analisar correlações entre produtos', async () => {
      // Configurar mock para retornar dados com múltiplos produtos
      mockQuerySnapshot.forEach.mockImplementation(callback => {
        callback({
          data: () => ({
            date: { toDate: () => new Date() },
            products: [
              { id: 'product1', name: 'Produto 1', quantity: 1, price: 100 },
              { id: 'product2', name: 'Produto 2', quantity: 1, price: 200 },
              { id: 'product3', name: 'Produto 3', quantity: 1, price: 150 }
            ]
          })
        });
      });

      const result = await analyticsService.analyzeProductCorrelations('product1', 30);
      
      expect(collection).toHaveBeenCalledWith(db, 'sales');
      expect(query).toHaveBeenCalled();
      expect(getDocs).toHaveBeenCalledWith('query');
      expect(result.length).toBeGreaterThan(0);
      expect(result[0]).toHaveProperty('id');
      expect(result[0]).toHaveProperty('name');
      expect(result[0]).toHaveProperty('count');
      expect(result[0]).toHaveProperty('correlation');
    });

    it('deve lidar com erros ao analisar correlações', async () => {
      getDocs.mockRejectedValue(new Error('Erro de teste'));
      
      await expect(analyticsService.analyzeProductCorrelations('product1', 30))
        .rejects.toThrow('Falha ao analisar correlações entre produtos');
    });
  });

  describe('analyzeSalesTrends', () => {
    it('deve analisar tendências de vendas para um produto específico', async () => {
      const result = await analyticsService.analyzeSalesTrends('product1', 180, 'week');
      
      expect(collection).toHaveBeenCalledWith(db, 'sales');
      expect(query).toHaveBeenCalled();
      expect(getDocs).toHaveBeenCalledWith('query');
      expect(result).toBeInstanceOf(Array);
      // Verificar se os dados estão agrupados por semana
      if (result.length > 0) {
        expect(result[0]).toHaveProperty('interval');
        expect(result[0]).toHaveProperty('date');
        expect(result[0]).toHaveProperty('quantity');
        expect(result[0]).toHaveProperty('revenue');
      }
    });

    it('deve analisar tendências de vendas para todos os produtos', async () => {
      const result = await analyticsService.analyzeSalesTrends(null, 180, 'month');
      
      expect(collection).toHaveBeenCalledWith(db, 'sales');
      expect(query).toHaveBeenCalled();
      expect(getDocs).toHaveBeenCalledWith('query');
      expect(result).toBeInstanceOf(Array);
      // Verificar se os dados estão agrupados por mês
      if (result.length > 0) {
        expect(result[0]).toHaveProperty('interval');
        expect(result[0].interval).toMatch(/^\d{4}-\d{2}$/); // Formato YYYY-MM
      }
    });

    it('deve lidar com erros ao analisar tendências', async () => {
      getDocs.mockRejectedValue(new Error('Erro de teste'));
      
      await expect(analyticsService.analyzeSalesTrends('product1', 180, 'week'))
        .rejects.toThrow('Falha ao analisar tendências de vendas');
    });
  });
});