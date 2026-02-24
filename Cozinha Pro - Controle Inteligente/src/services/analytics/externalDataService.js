/**
 * Serviço de Integração com Dados Externos
 * 
 * Este serviço implementa funcionalidades para integração com APIs externas
 * que fornecem dados de clima, feriados e eventos locais para melhorar
 * a precisão das previsões de demanda.
 */

import { collection, addDoc, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../../config/firebase';

// Constantes para configuração das APIs
const WEATHER_CACHE_DURATION = 3 * 60 * 60 * 1000; // 3 horas em milissegundos
const HOLIDAY_CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 horas em milissegundos
const EVENT_CACHE_DURATION = 12 * 60 * 60 * 1000; // 12 horas em milissegundos

// Cache para dados externos
const externalDataCache = {
  weather: new Map(),
  holidays: new Map(),
  events: new Map()
};

/**
 * Obtém dados climáticos para uma localização específica
 * @param {string} location - Localização (cidade/estado)
 * @param {Date} date - Data para previsão do tempo
 * @param {boolean} useCache - Se deve usar o cache (padrão: true)
 * @returns {Promise<Object>} - Dados climáticos
 */
export const getWeatherData = async (location, date, useCache = true) => {
  try {
    const dateStr = date.toISOString().split('T')[0];
    const cacheKey = `${location}_${dateStr}`;
    
    // Verificar cache primeiro se habilitado
    if (useCache && externalDataCache.weather.has(cacheKey)) {
      const cachedData = externalDataCache.weather.get(cacheKey);
      if (Date.now() - cachedData.timestamp < WEATHER_CACHE_DURATION) {
        console.log('Usando dados climáticos em cache para', cacheKey);
        return cachedData.data;
      } else {
        // Cache expirado, remover
        externalDataCache.weather.delete(cacheKey);
      }
    }
    
    // Implementação da chamada à API de clima
    // Exemplo usando uma API fictícia de clima
    // Na implementação real, seria substituído pela API escolhida (OpenWeatherMap, WeatherAPI, etc.)
    
    // Simulação de chamada à API
    console.log(`Buscando dados climáticos para ${location} em ${dateStr}`);
    
    // Dados simulados para demonstração
    const weatherData = {
      temperature: {
        min: Math.round(15 + Math.random() * 10),
        max: Math.round(25 + Math.random() * 10),
        avg: Math.round(20 + Math.random() * 10)
      },
      precipitation: Math.random() > 0.7 ? Math.random() * 20 : 0,
      humidity: Math.round(60 + Math.random() * 30),
      condition: ['ensolarado', 'parcialmente nublado', 'nublado', 'chuvoso'][Math.floor(Math.random() * 4)]
    };
    
    // Armazenar no cache se habilitado
    if (useCache) {
      externalDataCache.weather.set(cacheKey, {
        data: weatherData,
        timestamp: Date.now()
      });
    }
    
    // Salvar no banco de dados para análises futuras
    await addDoc(collection(db, 'externalData'), {
      type: 'weather',
      location,
      date: new Date(dateStr),
      data: weatherData,
      createdAt: new Date()
    });
    
    return weatherData;
  } catch (error) {
    console.error('Erro ao obter dados climáticos:', error);
    throw new Error('Falha ao recuperar dados climáticos');
  }
};

/**
 * Obtém informações sobre feriados para uma data específica
 * @param {string} country - País (padrão: 'BR')
 * @param {string} state - Estado (opcional)
 * @param {Date} date - Data para verificar feriados
 * @param {boolean} useCache - Se deve usar o cache (padrão: true)
 * @returns {Promise<Object>} - Informações sobre feriados
 */
export const getHolidayData = async (country = 'BR', state = null, date, useCache = true) => {
  try {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const cacheKey = `${country}_${state || 'all'}_${year}_${month}_${day}`;
    
    // Verificar cache primeiro se habilitado
    if (useCache && externalDataCache.holidays.has(cacheKey)) {
      const cachedData = externalDataCache.holidays.get(cacheKey);
      if (Date.now() - cachedData.timestamp < HOLIDAY_CACHE_DURATION) {
        console.log('Usando dados de feriados em cache para', cacheKey);
        return cachedData.data;
      } else {
        // Cache expirado, remover
        externalDataCache.holidays.delete(cacheKey);
      }
    }
    
    // Implementação da chamada à API de feriados
    // Exemplo usando uma API fictícia de feriados
    // Na implementação real, seria substituído pela API escolhida (CalendarificAPI, HolidayAPI, etc.)
    
    // Simulação de chamada à API
    console.log(`Buscando dados de feriados para ${country}/${state || 'all'} em ${year}-${month}-${day}`);
    
    // Lista de feriados nacionais brasileiros (simplificada)
    const brHolidays = [
      { month: 1, day: 1, name: 'Confraternização Universal' },
      { month: 4, day: 21, name: 'Tiradentes' },
      { month: 5, day: 1, name: 'Dia do Trabalho' },
      { month: 9, day: 7, name: 'Independência do Brasil' },
      { month: 10, day: 12, name: 'Nossa Senhora Aparecida' },
      { month: 11, day: 2, name: 'Finados' },
      { month: 11, day: 15, name: 'Proclamação da República' },
      { month: 12, day: 25, name: 'Natal' }
    ];
    
    // Verificar se a data é um feriado
    const isHoliday = brHolidays.some(h => h.month === month && h.day === day);
    const holidayInfo = brHolidays.find(h => h.month === month && h.day === day);
    
    const holidayData = {
      isHoliday,
      name: holidayInfo ? holidayInfo.name : null,
      type: holidayInfo ? 'national' : null
    };
    
    // Armazenar no cache se habilitado
    if (useCache) {
      externalDataCache.holidays.set(cacheKey, {
        data: holidayData,
        timestamp: Date.now()
      });
    }
    
    return holidayData;
  } catch (error) {
    console.error('Erro ao obter dados de feriados:', error);
    throw new Error('Falha ao recuperar dados de feriados');
  }
};

/**
 * Obtém informações sobre eventos locais para uma data e localização específicas
 * @param {string} location - Localização (cidade/estado)
 * @param {Date} date - Data para verificar eventos
 * @param {number} radius - Raio em km para buscar eventos (padrão: 10)
 * @param {boolean} useCache - Se deve usar o cache (padrão: true)
 * @returns {Promise<Array>} - Lista de eventos locais
 */
export const getLocalEvents = async (location, date, radius = 10, useCache = true) => {
  try {
    const dateStr = date.toISOString().split('T')[0];
    const cacheKey = `${location}_${dateStr}_${radius}`;
    
    // Verificar cache primeiro se habilitado
    if (useCache && externalDataCache.events.has(cacheKey)) {
      const cachedData = externalDataCache.events.get(cacheKey);
      if (Date.now() - cachedData.timestamp < EVENT_CACHE_DURATION) {
        console.log('Usando dados de eventos em cache para', cacheKey);
        return cachedData.data;
      } else {
        // Cache expirado, remover
        externalDataCache.events.delete(cacheKey);
      }
    }
    
    // Implementação da chamada à API de eventos
    // Exemplo usando uma API fictícia de eventos
    // Na implementação real, seria substituído pela API escolhida (Eventbrite, Ticketmaster, etc.)
    
    // Simulação de chamada à API
    console.log(`Buscando eventos locais para ${location} em ${dateStr} (raio: ${radius}km)`);
    
    // Dados simulados para demonstração
    const eventCount = Math.floor(Math.random() * 5); // 0 a 4 eventos
    const events = [];
    
    for (let i = 0; i < eventCount; i++) {
      events.push({
        name: `Evento ${i + 1} em ${location}`,
        type: ['festival', 'show', 'feira', 'congresso', 'esportivo'][Math.floor(Math.random() * 5)],
        expectedAttendance: Math.floor(Math.random() * 1000) + 100,
        distance: Math.floor(Math.random() * radius)
      });
    }
    
    // Armazenar no cache se habilitado
    if (useCache) {
      externalDataCache.events.set(cacheKey, {
        data: events,
        timestamp: Date.now()
      });
    }
    
    return events;
  } catch (error) {
    console.error('Erro ao obter dados de eventos locais:', error);
    throw new Error('Falha ao recuperar dados de eventos locais');
  }
};

/**
 * Calcula o impacto estimado de fatores externos na demanda
 * @param {Object} weatherData - Dados climáticos
 * @param {Object} holidayData - Dados de feriados
 * @param {Array} eventsData - Dados de eventos locais
 * @param {string} productCategory - Categoria do produto
 * @returns {Object} - Fatores de ajuste para a previsão
 */
export const calculateExternalFactorsImpact = (weatherData, holidayData, eventsData, productCategory) => {
  let demandMultiplier = 1.0;
  const impacts = [];
  
  // Impacto do clima
  if (weatherData) {
    // Diferentes categorias de produtos são afetadas de maneiras diferentes pelo clima
    switch (productCategory) {
      case 'bebidas_frias':
        // Bebidas frias vendem mais em dias quentes
        if (weatherData.temperature.max > 30) {
          demandMultiplier *= 1.3;
          impacts.push({ factor: 'clima_quente', multiplier: 1.3 });
        } else if (weatherData.temperature.max > 25) {
          demandMultiplier *= 1.15;
          impacts.push({ factor: 'clima_morno', multiplier: 1.15 });
        } else if (weatherData.temperature.max < 15) {
          demandMultiplier *= 0.7;
          impacts.push({ factor: 'clima_frio', multiplier: 0.7 });
        }
        break;
        
      case 'sopas':
        // Sopas vendem mais em dias frios
        if (weatherData.temperature.max < 15) {
          demandMultiplier *= 1.4;
          impacts.push({ factor: 'clima_frio', multiplier: 1.4 });
        } else if (weatherData.temperature.max < 20) {
          demandMultiplier *= 1.2;
          impacts.push({ factor: 'clima_ameno', multiplier: 1.2 });
        } else if (weatherData.temperature.max > 30) {
          demandMultiplier *= 0.6;
          impacts.push({ factor: 'clima_quente', multiplier: 0.6 });
        }
        break;
        
      case 'sobremesas':
        // Sobremesas são menos afetadas pelo clima, mas dias chuvosos podem aumentar consumo
        if (weatherData.condition === 'chuvoso' && weatherData.precipitation > 5) {
          demandMultiplier *= 1.1;
          impacts.push({ factor: 'dia_chuvoso', multiplier: 1.1 });
        }
        break;
        
      default:
        // Impacto padrão para outras categorias
        if (weatherData.condition === 'chuvoso' && weatherData.precipitation > 10) {
          demandMultiplier *= 0.9;
          impacts.push({ factor: 'chuva_forte', multiplier: 0.9 });
        }
    }
  }
  
  // Impacto de feriados
  if (holidayData && holidayData.isHoliday) {
    // Feriados geralmente aumentam a demanda em restaurantes
    demandMultiplier *= 1.25;
    impacts.push({ factor: `feriado_${holidayData.name}`, multiplier: 1.25 });
  }
  
  // Impacto de eventos locais
  if (eventsData && eventsData.length > 0) {
    // Calcular impacto cumulativo de eventos
    let eventImpact = 0;
    
    eventsData.forEach(event => {
      // Eventos maiores têm mais impacto
      const attendance = event.expectedAttendance;
      // Eventos mais próximos têm mais impacto
      const distance = event.distance;
      
      // Fórmula simplificada para calcular impacto
      const singleEventImpact = (attendance / 1000) * (1 - (distance / 20));
      eventImpact += Math.max(0, singleEventImpact);
    });
    
    // Limitar o impacto máximo de eventos
    const eventMultiplier = Math.min(1.5, 1 + (eventImpact * 0.1));
    demandMultiplier *= eventMultiplier;
    impacts.push({ factor: 'eventos_locais', multiplier: eventMultiplier });
  }
  
  return {
    demandMultiplier,
    impacts
  };
};

/**
 * Integra dados externos com previsões de demanda
 * @param {Array} forecasts - Previsões de demanda originais
 * @param {string} location - Localização do estabelecimento
 * @param {string} productCategory - Categoria do produto
 * @returns {Promise<Array>} - Previsões ajustadas com fatores externos
 */
export const integrateExternalDataWithForecasts = async (forecasts, location, productCategory) => {
  if (!forecasts || forecasts.length === 0) {
    throw new Error('Previsões não fornecidas para integração com dados externos');
  }
  
  const adjustedForecasts = [];
  
  // Processar cada previsão
  for (const forecast of forecasts) {
    const forecastDate = new Date(forecast.date);
    
    // Obter dados externos para a data da previsão
    const weatherData = await getWeatherData(location, forecastDate);
    const holidayData = await getHolidayData('BR', null, forecastDate);
    const eventsData = await getLocalEvents(location, forecastDate);
    
    // Calcular impacto dos fatores externos
    const { demandMultiplier, impacts } = calculateExternalFactorsImpact(
      weatherData,
      holidayData,
      eventsData,
      productCategory
    );
    
    // Ajustar previsão com base nos fatores externos
    const adjustedQuantity = Math.round(forecast.quantity * demandMultiplier);
    
    // Ajustar intervalos de confiança
    const adjustedConfidenceInterval = {
      lower: Math.round(forecast.confidenceInterval.lower * demandMultiplier),
      upper: Math.round(forecast.confidenceInterval.upper * demandMultiplier)
    };
    
    // Adicionar previsão ajustada
    adjustedForecasts.push({
      ...forecast,
      quantity: adjustedQuantity,
      confidenceInterval: adjustedConfidenceInterval,
      externalFactors: {
        weather: weatherData,
        holiday: holidayData,
        events: eventsData,
        impacts,
        demandMultiplier
      }
    });
  }
  
  return adjustedForecasts;
};