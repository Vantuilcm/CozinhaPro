import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, Title, Text, ProgressBar, Divider, DataTable } from 'react-native-paper';
import { AntDesign } from '@expo/vector-icons';
import theme from '../theme';

const FeedbackStatisticsCard = ({ statistics }) => {
  // Calcular porcentagens para o gráfico de avaliações
  const totalRatings = Object.values(statistics.byRating).reduce((sum, count) => sum + count, 0);
  
  const getRatingPercentage = (rating) => {
    return totalRatings > 0 ? (statistics.byRating[rating] / totalRatings) : 0;
  };
  
  const getRatingColor = (rating) => {
    switch (rating) {
      case 1: return '#FF5252';
      case 2: return '#FF9800';
      case 3: return '#FFC107';
      case 4: return '#8BC34A';
      case 5: return '#4CAF50';
      default: return theme.colors.primary;
    }
  };
  
  // Renderizar estrelas para a média de avaliação
  const renderAverageRatingStars = () => {
    const averageRating = statistics.averageRating;
    const fullStars = Math.floor(averageRating);
    const halfStar = averageRating - fullStars >= 0.5;
    
    const stars = [];
    
    for (let i = 1; i <= 5; i++) {
      if (i <= fullStars) {
        stars.push(
          <AntDesign key={i} name="star" size={20} color="#FFD700" style={{marginRight: 2}} />
        );
      } else if (i === fullStars + 1 && halfStar) {
        stars.push(
          <AntDesign key={i} name="staro" size={20} color="#FFD700" style={{marginRight: 2}} />
        );
      } else {
        stars.push(
          <AntDesign key={i} name="staro" size={20} color="#BDBDBD" style={{marginRight: 2}} />
        );
      }
    }
    
    return <View style={styles.starsContainer}>{stars}</View>;
  };
  
  return (
    <Card style={styles.card}>
      <Card.Content>
        <Title style={styles.title}>Estatísticas de Feedbacks</Title>
        
        <View style={styles.statsRowContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{statistics.totalCount}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.colors.warning }]}>
              {statistics.pendingCount}
            </Text>
            <Text style={styles.statLabel}>Pendentes</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.colors.success }]}>
              {statistics.repliedCount}
            </Text>
            <Text style={styles.statLabel}>Respondidos</Text>
          </View>
        </View>
        
        <View style={styles.averageContainer}>
          <View style={styles.ratingTextContainer}>
            <Text style={styles.averageLabel}>Média de Avaliação:</Text>
            <Text style={styles.averageValue}>
              {statistics.averageRating.toFixed(1)}
            </Text>
          </View>
          {renderAverageRatingStars()}
        </View>
        
        <Divider style={styles.divider} />
        
        <Text style={styles.sectionTitle}>Distribuição por Avaliação</Text>
        
        {[5, 4, 3, 2, 1].map(rating => (
          <View key={rating} style={styles.ratingProgressContainer}>
            <View style={styles.ratingLabelContainer}>
              <AntDesign name="star" size={14} color={getRatingColor(rating)} />
              <Text style={styles.ratingLabel}>{rating}</Text>
            </View>
            <View style={styles.progressBarContainer}>
              <ProgressBar
                progress={getRatingPercentage(rating)}
                color={getRatingColor(rating)}
                style={styles.progressBar}
              />
            </View>
            <Text style={styles.ratingCount}>
              {statistics.byRating[rating]}
            </Text>
          </View>
        ))}
        
        <Divider style={styles.divider} />
        
        <Text style={styles.sectionTitle}>Distribuição por Tipo</Text>
        
        <DataTable>
          <DataTable.Header>
            <DataTable.Title>Tipo</DataTable.Title>
            <DataTable.Title numeric>Quantidade</DataTable.Title>
            <DataTable.Title numeric>Porcentagem</DataTable.Title>
          </DataTable.Header>
          
          <DataTable.Row>
            <DataTable.Cell>Produto</DataTable.Cell>
            <DataTable.Cell numeric>{statistics.byType.product}</DataTable.Cell>
            <DataTable.Cell numeric>
              {statistics.totalCount > 0
                ? `${((statistics.byType.product / statistics.totalCount) * 100).toFixed(1)}%`
                : '0%'}
            </DataTable.Cell>
          </DataTable.Row>
          
          <DataTable.Row>
            <DataTable.Cell>Serviço</DataTable.Cell>
            <DataTable.Cell numeric>{statistics.byType.service}</DataTable.Cell>
            <DataTable.Cell numeric>
              {statistics.totalCount > 0
                ? `${((statistics.byType.service / statistics.totalCount) * 100).toFixed(1)}%`
                : '0%'}
            </DataTable.Cell>
          </DataTable.Row>
          
          <DataTable.Row>
            <DataTable.Cell>Geral</DataTable.Cell>
            <DataTable.Cell numeric>{statistics.byType.general}</DataTable.Cell>
            <DataTable.Cell numeric>
              {statistics.totalCount > 0
                ? `${((statistics.byType.general / statistics.totalCount) * 100).toFixed(1)}%`
                : '0%'}
            </DataTable.Cell>
          </DataTable.Row>
        </DataTable>
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    margin: 16,
    elevation: 2,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    color: theme.colors.primary,
  },
  statsRowContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  statLabel: {
    fontSize: 14,
    color: theme.colors.placeholder,
  },
  divider: {
    marginVertical: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
    color: theme.colors.text,
  },
  averageContainer: {
    flexDirection: 'column',
    alignItems: 'center',
    marginVertical: 8,
  },
  ratingTextContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  averageLabel: {
    fontSize: 16,
    marginRight: 8,
  },
  averageValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  starsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingProgressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  ratingLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 30,
  },
  ratingLabel: {
    marginLeft: 4,
    fontSize: 12,
  },
  progressBarContainer: {
    flex: 1,
    marginHorizontal: 12,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
  },
  ratingCount: {
    width: 30,
    textAlign: 'right',
    fontSize: 12,
    color: theme.colors.placeholder,
  }
});

export default FeedbackStatisticsCard; 