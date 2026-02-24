import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Surface, Text, ProgressBar, Chip, Title, useTheme } from 'react-native-paper';
import theme from '../theme';

/**
 * Componente que exibe um cartão de fidelidade com informações do programa
 */
const LoyaltyCard = ({ loyaltyInfo, customerName }) => {
  const { colors } = useTheme();

  if (!loyaltyInfo) return null;

  const { currentLevel, nextLevel, pointsToNextLevel, discount } = loyaltyInfo;
  
  // Calcular progresso para o próximo nível
  const calculateProgress = () => {
    if (!nextLevel) return 1; // Já está no nível máximo
    
    const currentPoints = currentLevel.minPoints;
    const nextPoints = nextLevel.minPoints;
    const totalPointsNeeded = nextPoints - currentPoints;
    const pointsAchieved = totalPointsNeeded - pointsToNextLevel;
    
    return Math.min(pointsAchieved / totalPointsNeeded, 1);
  };
  
  return (
    <Surface style={styles.card}>
      <View style={styles.header}>
        <View>
          <Text style={styles.programName}>Programa de Fidelidade</Text>
          <Title style={styles.cardName}>Cozinha Pro Club</Title>
        </View>
        <View style={styles.levelContainer}>
          <Chip 
            style={[styles.levelChip, { backgroundColor: currentLevel.color + '30' }]}
            textStyle={{ color: currentLevel.color, fontWeight: 'bold' }}
          >
            {currentLevel.name}
          </Chip>
        </View>
      </View>
      
      <View style={styles.nameContainer}>
        <Text style={styles.memberText}>MEMBRO</Text>
        <Text style={styles.memberName}>{customerName}</Text>
      </View>
      
      <View style={styles.infoContainer}>
        <Text style={styles.pointsText}>
          <Text style={styles.pointsValue}>{discount}%</Text> de desconto em compras
        </Text>
        
        {nextLevel && (
          <View style={styles.progressContainer}>
            <Text style={styles.progressText}>
              Faltam <Text style={styles.pointsHighlight}>{pointsToNextLevel} pontos</Text> para o nível {nextLevel.name}
            </Text>
            <ProgressBar 
              progress={calculateProgress()} 
              color={nextLevel.color} 
              style={styles.progressBar}
            />
          </View>
        )}
      </View>
    </Surface>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 12,
    elevation: 4,
    backgroundColor: theme.colors.primary,
    marginVertical: 8
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16
  },
  programName: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12
  },
  cardName: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold'
  },
  levelContainer: {
    alignItems: 'flex-end'
  },
  levelChip: {
    height: 28
  },
  nameContainer: {
    marginBottom: 16
  },
  memberText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
    marginBottom: 2
  },
  memberName: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold'
  },
  infoContainer: {
    marginTop: 8
  },
  pointsText: {
    color: 'white',
    fontSize: 16,
    marginBottom: 12
  },
  pointsValue: {
    fontWeight: 'bold',
    fontSize: 20
  },
  progressContainer: {
    marginTop: 8
  },
  progressText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 14,
    marginBottom: 6
  },
  pointsHighlight: {
    fontWeight: 'bold',
    color: 'white'
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)'
  }
});

export default LoyaltyCard; 