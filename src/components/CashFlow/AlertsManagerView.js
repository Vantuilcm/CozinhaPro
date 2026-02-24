import React, { useState } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { Card, Title, Paragraph, IconButton, Text, Button, Chip } from 'react-native-paper';
import { useCashFlow } from '../../hooks/useCashFlow';
import { useTheme } from '../../contexts/ThemeContext';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const AlertsManagerView = ({ alerts = [] }) => {
  const { theme } = useTheme();
  const { checkFinancialAlerts } = useCashFlow();
  const [refreshing, setRefreshing] = useState(false);
  
  // Ordenar alertas por data (mais recentes primeiro)
  const sortedAlerts = [...alerts].sort((a, b) => 
    new Date(b.created) - new Date(a.created)
  );
  
  // Verificar alertas manualmente
  const handleCheckAlerts = async () => {
    setRefreshing(true);
    await checkFinancialAlerts();
    setRefreshing(false);
  };
  
  // Renderizar ícone de alerta com base no tipo
  const renderAlertIcon = (type) => {
    switch (type) {
      case 'danger':
        return <MaterialCommunityIcons name="alert-circle" size={32} color="#F44336" />;
      case 'warning':
        return <MaterialCommunityIcons name="alert" size={32} color="#FF9800" />;
      case 'info':
        return <MaterialCommunityIcons name="information" size={32} color="#2196F3" />;
      default:
        return <MaterialCommunityIcons name="bell" size={32} color="#9E9E9E" />;
    }
  };
  
  // Renderizar item de alerta
  const renderAlertItem = ({ item }) => (
    <Card style={styles.alertCard}>
      <Card.Content style={styles.alertCardContent}>
        <View style={styles.alertIconContainer}>
          {renderAlertIcon(item.type)}
        </View>
        <View style={styles.alertInfo}>
          <Text style={styles.alertTitle}>{item.title}</Text>
          <Text style={styles.alertDescription}>{item.description}</Text>
          <Text style={styles.alertDate}>
            {new Date(item.created).toLocaleString('pt-BR', { 
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </Text>
        </View>
      </Card.Content>
    </Card>
  );
  
  // Chip que mostra o nível de alerta
  const getAlertLevelChip = () => {
    const dangerCount = alerts.filter(alert => alert.type === 'danger').length;
    const warningCount = alerts.filter(alert => alert.type === 'warning').length;
    const infoCount = alerts.filter(alert => alert.type === 'info').length;
    
    if (dangerCount > 0) {
      return (
        <Chip 
          icon="alert-circle" 
          style={[styles.statusChip, { backgroundColor: 'rgba(244, 67, 54, 0.1)' }]}
          textStyle={{ color: '#F44336' }}
        >
          Alertas Críticos: {dangerCount}
        </Chip>
      );
    } else if (warningCount > 0) {
      return (
        <Chip 
          icon="alert" 
          style={[styles.statusChip, { backgroundColor: 'rgba(255, 152, 0, 0.1)' }]}
          textStyle={{ color: '#FF9800' }}
        >
          Alertas: {warningCount}
        </Chip>
      );
    } else if (infoCount > 0) {
      return (
        <Chip 
          icon="information" 
          style={[styles.statusChip, { backgroundColor: 'rgba(33, 150, 243, 0.1)' }]}
          textStyle={{ color: '#2196F3' }}
        >
          Informações: {infoCount}
        </Chip>
      );
    } else {
      return (
        <Chip 
          icon="check-circle" 
          style={[styles.statusChip, { backgroundColor: 'rgba(76, 175, 80, 0.1)' }]}
          textStyle={{ color: '#4CAF50' }}
        >
          Tudo em ordem
        </Chip>
      );
    }
  };

  return (
    <View style={styles.container}>
      <Card style={styles.summaryCard}>
        <Card.Content>
          <View style={styles.headerRow}>
            <Title style={styles.title}>Alertas Financeiros</Title>
            {getAlertLevelChip()}
          </View>
          
          <Paragraph style={styles.description}>
            Monitore a saúde financeira do seu negócio através dos alertas automáticos gerados com base nas suas transações e orçamentos.
          </Paragraph>
          
          <Button 
            mode="contained" 
            icon="refresh" 
            onPress={handleCheckAlerts}
            loading={refreshing}
            style={styles.refreshButton}
          >
            Verificar Alertas
          </Button>
        </Card.Content>
      </Card>
      
      {sortedAlerts.length > 0 ? (
        <FlatList
          data={sortedAlerts}
          renderItem={renderAlertItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="check-circle-outline" size={64} color={theme.colors.primary} />
          <Text style={styles.emptyText}>Nenhum alerta financeiro</Text>
          <Text style={styles.emptyDescription}>
            Seu fluxo de caixa está saudável! Não há alertas financeiros para exibir no momento.
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  summaryCard: {
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
  },
  statusChip: {
    height: 30,
  },
  description: {
    marginBottom: 16,
  },
  refreshButton: {
    marginTop: 8,
  },
  listContent: {
    paddingBottom: 16,
  },
  alertCard: {
    marginBottom: 8,
  },
  alertCardContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
  },
  alertIconContainer: {
    marginRight: 16,
    paddingTop: 4,
  },
  alertInfo: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  alertDescription: {
    fontSize: 14,
    marginBottom: 8,
  },
  alertDate: {
    fontSize: 12,
    opacity: 0.7,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    textAlign: 'center',
    opacity: 0.7,
    maxWidth: '80%',
  },
});

export default AlertsManagerView; 