import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text, Card, Title, Chip, useTheme as usePaperTheme, Surface, IconButton } from 'react-native-paper';
import { useTheme } from '../contexts/ThemeContext';

const ProductionCalendar = ({ productionItems, onItemPress }) => {
  const { theme } = useTheme();
  const paperTheme = usePaperTheme();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendarDays, setCalendarDays] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [itemsByDate, setItemsByDate] = useState({});

  // Gerar dias do calendário para o mês atual
  useEffect(() => {
    const days = generateCalendarDays(currentDate);
    setCalendarDays(days);
    
    // Seleciona a data atual por padrão
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    setSelectedDate(today.toISOString().split('T')[0]);
  }, [currentDate]);

  // Organizar itens por data quando mudar productionItems ou calendarDays
  useEffect(() => {
    if (productionItems && productionItems.length > 0) {
      const groupedItems = groupItemsByDate(productionItems);
      setItemsByDate(groupedItems);
    }
  }, [productionItems, calendarDays]);

  const generateCalendarDays = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    
    // Primeiro dia do mês
    const firstDay = new Date(year, month, 1);
    // Último dia do mês
    const lastDay = new Date(year, month + 1, 0);
    
    // Dias da semana (0 = Domingo, 1 = Segunda, etc)
    const firstDayOfWeek = firstDay.getDay();
    
    const days = [];
    
    // Adicionar dias do mês anterior para completar a primeira semana
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = 0; i < firstDayOfWeek; i++) {
      const day = prevMonthLastDay - firstDayOfWeek + i + 1;
      const date = new Date(year, month - 1, day);
      days.push({
        date: date,
        day: day,
        currentMonth: false,
        dateString: date.toISOString().split('T')[0]
      });
    }
    
    // Adicionar dias do mês atual
    for (let i = 1; i <= lastDay.getDate(); i++) {
      const date = new Date(year, month, i);
      days.push({
        date: date,
        day: i,
        currentMonth: true,
        dateString: date.toISOString().split('T')[0]
      });
    }
    
    // Adicionar dias do próximo mês para completar a última semana
    const lastDayOfWeek = lastDay.getDay();
    const daysToAdd = 6 - lastDayOfWeek;
    for (let i = 1; i <= daysToAdd; i++) {
      const date = new Date(year, month + 1, i);
      days.push({
        date: date,
        day: i,
        currentMonth: false,
        dateString: date.toISOString().split('T')[0]
      });
    }
    
    return days;
  };

  const groupItemsByDate = (items) => {
    const grouped = {};
    items.forEach(item => {
      if (!grouped[item.date]) {
        grouped[item.date] = [];
      }
      grouped[item.date].push(item);
    });
    return grouped;
  };

  const navigateMonth = (increment) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + increment);
    setCurrentDate(newDate);
  };

  const handleDayPress = (dayInfo) => {
    setSelectedDate(dayInfo.dateString);
  };

  const getDayStatusColor = (dateString) => {
    if (!itemsByDate[dateString]) return null;
    
    // Verificar o status dos itens para esta data
    const items = itemsByDate[dateString];
    if (items.some(item => item.status === 'completed')) {
      return theme.colors.success + '50';
    } else if (items.some(item => item.status === 'in_progress')) {
      return theme.colors.info + '50';
    } else {
      return theme.colors.warning + '50';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return theme.colors.warning;
      case 'in_progress':
        return theme.colors.info;
      case 'completed':
        return theme.colors.success;
      default:
        return theme.colors.text;
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'pending':
        return 'Pendente';
      case 'in_progress':
        return 'Em Produção';
      case 'completed':
        return 'Concluído';
      default:
        return status;
    }
  };

  const formatDate = (dateString) => {
    const [year, month, day] = dateString.split('-');
    return `${day}/${month}/${year}`;
  };

  const getMonthName = (date) => {
    const months = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];
    return `${months[date.getMonth()]} ${date.getFullYear()}`;
  };

  const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  return (
    <View style={styles.container}>
      <View style={styles.calendarHeader}>
        <IconButton 
          icon="chevron-left" 
          onPress={() => navigateMonth(-1)} 
          size={24} 
        />
        <Title style={styles.monthTitle}>{getMonthName(currentDate)}</Title>
        <IconButton 
          icon="chevron-right" 
          onPress={() => navigateMonth(1)} 
          size={24} 
        />
      </View>
      
      <View style={styles.weekdayHeader}>
        {weekDays.map((day, index) => (
          <Text key={index} style={styles.weekdayText}>{day}</Text>
        ))}
      </View>
      
      <View style={styles.calendar}>
        {calendarDays.map((dayInfo, index) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.dayContainer,
              dayInfo.currentMonth ? styles.currentMonth : styles.otherMonth,
              selectedDate === dayInfo.dateString && styles.selectedDay,
              !!getDayStatusColor(dayInfo.dateString) && {
                backgroundColor: getDayStatusColor(dayInfo.dateString)
              }
            ]}
            onPress={() => handleDayPress(dayInfo)}
          >
            <Text 
              style={[
                styles.dayText,
                !dayInfo.currentMonth && styles.otherMonthText,
                selectedDate === dayInfo.dateString && styles.selectedDayText
              ]}
            >
              {dayInfo.day}
            </Text>
            {itemsByDate[dayInfo.dateString] && (
              <View style={styles.dotContainer}>
                <View style={styles.dot}></View>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>
      
      <Title style={styles.dateTitle}>
        {selectedDate ? formatDate(selectedDate) : 'Selecione uma data'}
      </Title>
      
      <ScrollView style={styles.itemsContainer}>
        {selectedDate && itemsByDate[selectedDate] ? (
          itemsByDate[selectedDate].map((item, index) => (
            <Surface key={index} style={styles.itemCard}>
              <TouchableOpacity onPress={() => onItemPress(item)}>
                <View style={styles.itemHeader}>
                  <Text style={styles.itemTitle}>{item.name}</Text>
                  <Chip 
                    style={[styles.statusChip, { backgroundColor: getStatusColor(item.status) + '20' }]}
                    textStyle={{ color: getStatusColor(item.status) }}
                  >
                    {getStatusLabel(item.status)}
                  </Chip>
                </View>
                <View style={styles.itemDetails}>
                  <Text style={styles.itemQuantity}>Quantidade: {item.quantity}</Text>
                  <Text style={styles.itemClient}>Cliente: {item.client}</Text>
                </View>
              </TouchableOpacity>
            </Surface>
          ))
        ) : (
          <Text style={styles.emptyText}>
            Nenhum item de produção para esta data
          </Text>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  monthTitle: {
    fontSize: 18,
  },
  weekdayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  weekdayText: {
    width: 40,
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 12,
  },
  calendar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    paddingHorizontal: 4,
  },
  dayContainer: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    margin: 2,
    borderRadius: 20,
    position: 'relative',
  },
  currentMonth: {
    backgroundColor: '#f5f5f5',
  },
  otherMonth: {
    backgroundColor: '#f0f0f0',
  },
  selectedDay: {
    backgroundColor: '#FF6B6B',
  },
  dayText: {
    fontSize: 14,
    fontWeight: '500',
  },
  otherMonthText: {
    opacity: 0.4,
  },
  selectedDayText: {
    color: 'white',
    fontWeight: 'bold',
  },
  dotContainer: {
    position: 'absolute',
    bottom: 3,
    alignItems: 'center',
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FF6B6B',
  },
  dateTitle: {
    marginTop: 16,
    marginBottom: 8,
    marginLeft: 16,
    fontSize: 16,
  },
  itemsContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  itemCard: {
    padding: 12,
    marginBottom: 8,
    borderRadius: 8,
    elevation: 1,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  statusChip: {
    height: 24,
    paddingVertical: 0,
  },
  itemDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  itemQuantity: {
    fontSize: 14,
  },
  itemClient: {
    fontSize: 14,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 20,
    fontStyle: 'italic',
    opacity: 0.6,
  },
});

export default ProductionCalendar; 