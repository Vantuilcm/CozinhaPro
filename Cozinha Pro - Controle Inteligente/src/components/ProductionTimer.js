import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text, Button, IconButton, Surface, Divider, ProgressBar, Chip, Title, useTheme as usePaperTheme } from 'react-native-paper';
import { useTheme } from '../contexts/ThemeContext';

const ProductionTimer = ({ recipe, onTimerComplete, onSaveTimeLog }) => {
  const { theme } = useTheme();
  const paperTheme = usePaperTheme();
  
  const [activeStep, setActiveStep] = useState(null);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [expectedTime, setExpectedTime] = useState(0);
  const [stepLogs, setStepLogs] = useState([]);
  const [totalTimeElapsed, setTotalTimeElapsed] = useState(0);
  const [timerInterval, setTimerInterval] = useState(null);
  const [completedSteps, setCompletedSteps] = useState([]);

  // Inicializar o timer quando uma etapa é selecionada
  useEffect(() => {
    if (activeStep) {
      const expectedMinutes = parseInt(activeStep.time) || 0;
      setExpectedTime(expectedMinutes * 60); // Converter para segundos
      setTimeElapsed(0);
    } else {
      setExpectedTime(0);
      setTimeElapsed(0);
    }
  }, [activeStep]);

  // Limpar o intervalo quando o componente for desmontado
  useEffect(() => {
    return () => {
      if (timerInterval) {
        clearInterval(timerInterval);
      }
    };
  }, [timerInterval]);

  const startTimer = () => {
    if (!activeStep) return;
    
    setTimerRunning(true);
    const interval = setInterval(() => {
      setTimeElapsed(prev => prev + 1);
      setTotalTimeElapsed(prev => prev + 1);
    }, 1000);
    
    setTimerInterval(interval);
  };

  const pauseTimer = () => {
    if (timerInterval) {
      clearInterval(timerInterval);
      setTimerInterval(null);
    }
    setTimerRunning(false);
  };

  const resetTimer = () => {
    pauseTimer();
    setTimeElapsed(0);
  };

  const selectStep = (step, index) => {
    // Se há uma etapa ativa, salvar o log antes de mudar
    if (activeStep && timeElapsed > 0) {
      saveStepLog();
    }
    
    pauseTimer();
    setActiveStep({ ...step, index });
    setTimeElapsed(0);
  };

  const saveStepLog = () => {
    if (!activeStep) return;
    
    const log = {
      stepIndex: activeStep.index,
      stepDescription: activeStep.description,
      expectedTime: expectedTime,
      actualTime: timeElapsed,
      timestamp: new Date().toISOString()
    };
    
    const updatedLogs = [...stepLogs, log];
    setStepLogs(updatedLogs);
    
    // Marcar etapa como concluída
    if (!completedSteps.includes(activeStep.index)) {
      setCompletedSteps([...completedSteps, activeStep.index]);
    }
    
    // Se fornecido, chamar o callback com os logs atualizados
    if (onSaveTimeLog) {
      onSaveTimeLog(updatedLogs);
    }
    
    // Resetar o timer e a etapa ativa
    resetTimer();
    setActiveStep(null);
  };

  const completeProduction = () => {
    // Salvar o último log se houver etapa ativa
    if (activeStep && timeElapsed > 0) {
      saveStepLog();
    }
    
    pauseTimer();
    
    // Se fornecido, chamar o callback de conclusão
    if (onTimerComplete) {
      onTimerComplete({
        logs: stepLogs,
        totalTime: totalTimeElapsed,
        completedAt: new Date().toISOString()
      });
    }
  };

  const formatTime = (seconds) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    return `${hrs > 0 ? `${hrs}h ` : ''}${mins}m ${secs}s`;
  };

  const calculateProgress = () => {
    if (expectedTime <= 0) return 0;
    const progress = timeElapsed / expectedTime;
    return Math.min(progress, 1); // Não deixar ultrapassar 100%
  };

  const getTimeStatusColor = () => {
    if (!expectedTime) return theme.colors.primary;
    
    const ratio = timeElapsed / expectedTime;
    if (ratio <= 0.8) return theme.colors.success;
    if (ratio <= 1.0) return theme.colors.warning;
    return theme.colors.error;
  };

  if (!recipe || !recipe.steps || recipe.steps.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>
          Esta receita não possui etapas de preparação definidas.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.timerContainer}>
        <Surface style={styles.timerCard}>
          <View style={styles.timerHeader}>
            <Title style={styles.timerTitle}>
              {activeStep 
                ? `Etapa ${activeStep.index + 1}: ${activeStep.description.substring(0, 30)}${activeStep.description.length > 30 ? '...' : ''}`
                : 'Selecione uma etapa para iniciar'
              }
            </Title>
          </View>
          
          {activeStep && (
            <>
              <View style={styles.timeDisplay}>
                <Text style={[styles.timeText, { color: getTimeStatusColor() }]}>
                  {formatTime(timeElapsed)}
                </Text>
                <Text style={styles.expectedTimeText}>
                  {expectedTime > 0 ? `/ ${formatTime(expectedTime)}` : ''}
                </Text>
              </View>
              
              <ProgressBar 
                progress={calculateProgress()} 
                color={getTimeStatusColor()} 
                style={styles.progressBar} 
              />
              
              <View style={styles.buttonRow}>
                {!timerRunning ? (
                  <Button 
                    mode="contained" 
                    icon="play" 
                    onPress={startTimer}
                    style={[styles.button, styles.playButton]}
                  >
                    Iniciar
                  </Button>
                ) : (
                  <Button 
                    mode="contained" 
                    icon="pause" 
                    onPress={pauseTimer}
                    style={[styles.button, styles.pauseButton]}
                  >
                    Pausar
                  </Button>
                )}
                
                <Button 
                  mode="outlined" 
                  icon="restart" 
                  onPress={resetTimer}
                  style={styles.button}
                >
                  Reiniciar
                </Button>
                
                <Button 
                  mode="outlined" 
                  icon="check" 
                  onPress={saveStepLog}
                  style={styles.button}
                  disabled={!activeStep || timeElapsed === 0}
                >
                  Concluir Etapa
                </Button>
              </View>
            </>
          )}
          
          <View style={styles.totalTimeContainer}>
            <Text style={styles.totalTimeLabel}>Tempo Total:</Text>
            <Text style={styles.totalTimeValue}>{formatTime(totalTimeElapsed)}</Text>
          </View>
        </Surface>
      </View>
      
      <Divider style={styles.divider} />
      
      <Title style={styles.stepsTitle}>Etapas da Receita</Title>
      
      <ScrollView style={styles.stepsContainer}>
        {recipe.steps.map((step, index) => (
          <TouchableOpacity 
            key={index}
            onPress={() => selectStep(step, index)}
            disabled={completedSteps.includes(index)}
          >
            <Surface 
              style={[
                styles.stepCard,
                completedSteps.includes(index) && styles.completedStep,
                activeStep && activeStep.index === index && styles.activeStep
              ]}
            >
              <View style={styles.stepHeader}>
                <Text style={styles.stepNumber}>Etapa {index + 1}</Text>
                {step.time && (
                  <Chip 
                    style={styles.timeChip}
                    icon="clock-outline"
                  >
                    {step.time} min
                  </Chip>
                )}
              </View>
              
              <Text style={styles.stepDescription}>{step.description}</Text>
              
              {completedSteps.includes(index) && (
                <IconButton
                  icon="check-circle"
                  color={theme.colors.success}
                  size={24}
                  style={styles.completedIcon}
                />
              )}
            </Surface>
          </TouchableOpacity>
        ))}
      </ScrollView>
      
      <Button 
        mode="contained" 
        icon="check-all" 
        onPress={completeProduction}
        style={styles.completeButton}
        disabled={completedSteps.length < recipe.steps.length}
      >
        Finalizar Produção
      </Button>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  timerContainer: {
    marginBottom: 16,
  },
  timerCard: {
    padding: 16,
    borderRadius: 8,
    elevation: 2,
  },
  timerHeader: {
    marginBottom: 8,
  },
  timerTitle: {
    fontSize: 16,
  },
  timeDisplay: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    marginVertical: 16,
  },
  timeText: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  expectedTimeText: {
    fontSize: 16,
    opacity: 0.7,
    marginLeft: 4,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    marginBottom: 16,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  button: {
    flex: 1,
    marginHorizontal: 4,
  },
  playButton: {
    backgroundColor: '#4CAF50',
  },
  pauseButton: {
    backgroundColor: '#FF9800',
  },
  totalTimeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  totalTimeLabel: {
    fontSize: 14,
    opacity: 0.7,
  },
  totalTimeValue: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  divider: {
    marginVertical: 16,
  },
  stepsTitle: {
    fontSize: 18,
    marginBottom: 12,
  },
  stepsContainer: {
    flex: 1,
    marginBottom: 16,
  },
  stepCard: {
    padding: 12,
    marginBottom: 8,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#CCCCCC',
    position: 'relative',
  },
  completedStep: {
    opacity: 0.6,
    borderLeftColor: '#4CAF50',
  },
  activeStep: {
    borderLeftColor: '#FF6B6B',
  },
  stepHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  stepNumber: {
    fontWeight: 'bold',
  },
  timeChip: {
    height: 26,
  },
  stepDescription: {
    lineHeight: 20,
  },
  completedIcon: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  completeButton: {
    marginTop: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    textAlign: 'center',
    opacity: 0.7,
  },
});

export default ProductionTimer; 