import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { 
  Card, 
  Title, 
  Paragraph, 
  Text, 
  Chip, 
  Button, 
  Dialog, 
  Portal, 
  TextInput, 
  IconButton,
  Surface,
  ProgressBar,
  List,
  Divider
} from 'react-native-paper';
import theme from '../theme';

const CustomerSegmentManager = ({
  segments = [],
  customer = null,
  customerSegments = [],
  statistics = null,
  onCreateSegment,
  onUpdateSegment,
  onDeleteSegment,
  onAddCustomerToSegment,
  onRemoveCustomerFromSegment,
  loading = false
}) => {
  const [createDialogVisible, setCreateDialogVisible] = useState(false);
  const [editDialogVisible, setEditDialogVisible] = useState(false);
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [currentSegment, setCurrentSegment] = useState(null);
  
  const [newSegment, setNewSegment] = useState({
    name: '',
    description: '',
    color: '#3498db',
    criteria: ''
  });
  
  // Abrir diálogo de edição
  const openEditDialog = (segment) => {
    setCurrentSegment(segment);
    setEditDialogVisible(true);
  };
  
  // Salvar segmento editado
  const handleSaveEdit = () => {
    if (currentSegment && currentSegment.name) {
      onUpdateSegment(currentSegment.id, currentSegment);
      setEditDialogVisible(false);
      setCurrentSegment(null);
    }
  };
  
  // Abrir diálogo de exclusão
  const openDeleteDialog = (segment) => {
    setCurrentSegment(segment);
    setDeleteDialogVisible(true);
  };
  
  // Confirmar exclusão
  const handleDelete = () => {
    if (currentSegment) {
      onDeleteSegment(currentSegment.id);
      setDeleteDialogVisible(false);
      setCurrentSegment(null);
    }
  };
  
  // Criar novo segmento
  const handleCreate = () => {
    if (newSegment.name) {
      onCreateSegment(newSegment);
      setNewSegment({
        name: '',
        description: '',
        color: '#3498db',
        criteria: ''
      });
      setCreateDialogVisible(false);
    }
  };
  
  // Adicionar cliente a um segmento
  const addToSegment = (segmentId) => {
    if (customer) {
      onAddCustomerToSegment(customer.id, segmentId);
    }
  };
  
  // Remover cliente de um segmento
  const removeFromSegment = (segmentId) => {
    if (customer) {
      onRemoveCustomerFromSegment(customer.id, segmentId);
    }
  };
  
  // Gerar cores predefinidas para seleção
  const predefinedColors = [
    '#3498db', // Azul
    '#2ecc71', // Verde
    '#e74c3c', // Vermelho
    '#f39c12', // Laranja
    '#9b59b6', // Roxo
    '#1abc9c', // Turquesa
    '#34495e', // Azul escuro
    '#e67e22', // Laranja escuro
    '#27ae60', // Verde escuro
    '#c0392b'  // Vermelho escuro
  ];
  
  // Renderizar painel de estatísticas
  const renderStatistics = () => {
    if (!statistics) return null;
    
    return (
      <Card style={styles.statisticsCard}>
        <Card.Content>
          <Title style={styles.cardTitle}>Estatísticas de Segmentação</Title>
          
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{statistics.totalSegments}</Text>
              <Text style={styles.statLabel}>Total de Segmentos</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{statistics.customersWithSegments}</Text>
              <Text style={styles.statLabel}>Clientes Segmentados</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{statistics.customersWithoutSegments}</Text>
              <Text style={styles.statLabel}>Não Segmentados</Text>
            </View>
          </View>
          
          <Title style={[styles.cardTitle, { marginTop: 16 }]}>Distribuição de Segmentos</Title>
          
          {statistics.segmentDistribution.map((segment) => (
            <View key={segment.id} style={styles.segmentItem}>
              <View style={styles.segmentHeader}>
                <View style={styles.segmentNameContainer}>
                  <View 
                    style={[styles.colorDot, { backgroundColor: segment.color || '#CCC' }]} 
                  />
                  <Text style={styles.segmentName}>{segment.name}</Text>
                </View>
                <Text style={styles.segmentPercentage}>{segment.percentage}% ({segment.customerCount})</Text>
              </View>
              <ProgressBar
                progress={segment.percentage / 100}
                color={segment.color || theme.colors.primary}
                style={styles.segmentProgress}
              />
            </View>
          ))}
        </Card.Content>
      </Card>
    );
  };
  
  // Renderizar lista de segmentos para seleção
  const renderSegmentList = () => {
    return (
      <Card style={styles.segmentsCard}>
        <Card.Content>
          <Title style={styles.cardTitle}>
            {customer ? `Segmentos de ${customer.name}` : 'Segmentos Disponíveis'}
          </Title>
          
          {segments.length === 0 ? (
            <Paragraph style={styles.emptyText}>
              Nenhum segmento disponível. Crie segmentos para melhorar a organização dos clientes.
            </Paragraph>
          ) : (
            <>
              <List.Section>
                {segments.map((segment) => {
                  const isCustomerInSegment = customerSegments.some(s => s.id === segment.id);
                  
                  return (
                    <Surface key={segment.id} style={styles.segmentSurface}>
                      <View style={styles.segmentContainer}>
                        <View style={styles.segmentInfo}>
                          <View style={styles.segmentTitleRow}>
                            <View 
                              style={[styles.colorDot, { backgroundColor: segment.color || '#CCC' }]} 
                            />
                            <Text style={styles.segmentTitle}>{segment.name}</Text>
                          </View>
                          {segment.description ? (
                            <Text style={styles.segmentDescription}>{segment.description}</Text>
                          ) : null}
                          {segment.criteria ? (
                            <Chip 
                              style={styles.criteriaChip}
                              icon="filter-variant"
                              textStyle={{ fontSize: 12 }}
                            >
                              {segment.criteria}
                            </Chip>
                          ) : null}
                        </View>
                        
                        <View style={styles.segmentActions}>
                          {customer ? (
                            isCustomerInSegment ? (
                              <Button 
                                mode="outlined" 
                                icon="account-remove" 
                                onPress={() => removeFromSegment(segment.id)}
                                style={styles.segmentButton}
                                labelStyle={{ fontSize: 12 }}
                                compact
                              >
                                Remover
                              </Button>
                            ) : (
                              <Button 
                                mode="contained" 
                                icon="account-plus" 
                                onPress={() => addToSegment(segment.id)}
                                style={styles.segmentButton}
                                labelStyle={{ fontSize: 12 }}
                                compact
                              >
                                Adicionar
                              </Button>
                            )
                          ) : (
                            <View style={styles.managementActions}>
                              <IconButton
                                icon="pencil"
                                size={20}
                                onPress={() => openEditDialog(segment)}
                              />
                              <IconButton
                                icon="delete"
                                size={20}
                                onPress={() => openDeleteDialog(segment)}
                              />
                            </View>
                          )}
                        </View>
                      </View>
                    </Surface>
                  );
                })}
              </List.Section>
            </>
          )}
          
          {!customer && (
            <Button 
              mode="contained" 
              icon="plus" 
              onPress={() => setCreateDialogVisible(true)}
              style={styles.createButton}
            >
              Novo Segmento
            </Button>
          )}
        </Card.Content>
      </Card>
    );
  };
  
  return (
    <View style={styles.container}>
      <ScrollView>
        {customer ? (
          // No modo de cliente, mostrar apenas lista de segmentos
          renderSegmentList()
        ) : (
          // No modo geral, mostrar estatísticas e lista
          <>
            {renderStatistics()}
            {renderSegmentList()}
          </>
        )}
      </ScrollView>
      
      {/* Diálogo para criar segmento */}
      <Portal>
        <Dialog visible={createDialogVisible} onDismiss={() => setCreateDialogVisible(false)}>
          <Dialog.Title>Criar Novo Segmento</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Nome do Segmento *"
              value={newSegment.name}
              onChangeText={(text) => setNewSegment({...newSegment, name: text})}
              style={styles.input}
              mode="outlined"
            />
            <TextInput
              label="Descrição"
              value={newSegment.description}
              onChangeText={(text) => setNewSegment({...newSegment, description: text})}
              style={styles.input}
              mode="outlined"
            />
            <TextInput
              label="Critérios"
              value={newSegment.criteria}
              onChangeText={(text) => setNewSegment({...newSegment, criteria: text})}
              style={styles.input}
              mode="outlined"
            />
            
            <Text style={styles.colorLabel}>Escolha uma cor:</Text>
            <View style={styles.colorRow}>
              {predefinedColors.map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[
                    styles.colorOption,
                    { backgroundColor: color },
                    newSegment.color === color && styles.selectedColor
                  ]}
                  onPress={() => setNewSegment({...newSegment, color})}
                />
              ))}
            </View>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setCreateDialogVisible(false)}>Cancelar</Button>
            <Button onPress={handleCreate} disabled={!newSegment.name}>Criar</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      {/* Diálogo para editar segmento */}
      <Portal>
        <Dialog visible={editDialogVisible} onDismiss={() => setEditDialogVisible(false)}>
          <Dialog.Title>Editar Segmento</Dialog.Title>
          <Dialog.Content>
            {currentSegment && (
              <>
                <TextInput
                  label="Nome do Segmento *"
                  value={currentSegment.name}
                  onChangeText={(text) => setCurrentSegment({...currentSegment, name: text})}
                  style={styles.input}
                  mode="outlined"
                />
                <TextInput
                  label="Descrição"
                  value={currentSegment.description}
                  onChangeText={(text) => setCurrentSegment({...currentSegment, description: text})}
                  style={styles.input}
                  mode="outlined"
                />
                <TextInput
                  label="Critérios"
                  value={currentSegment.criteria}
                  onChangeText={(text) => setCurrentSegment({...currentSegment, criteria: text})}
                  style={styles.input}
                  mode="outlined"
                />
                
                <Text style={styles.colorLabel}>Escolha uma cor:</Text>
                <View style={styles.colorRow}>
                  {predefinedColors.map((color) => (
                    <TouchableOpacity
                      key={color}
                      style={[
                        styles.colorOption,
                        { backgroundColor: color },
                        currentSegment.color === color && styles.selectedColor
                      ]}
                      onPress={() => setCurrentSegment({...currentSegment, color})}
                    />
                  ))}
                </View>
              </>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setEditDialogVisible(false)}>Cancelar</Button>
            <Button 
              onPress={handleSaveEdit} 
              disabled={!currentSegment || !currentSegment.name}
            >
              Salvar
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      {/* Diálogo para excluir segmento */}
      <Portal>
        <Dialog visible={deleteDialogVisible} onDismiss={() => setDeleteDialogVisible(false)}>
          <Dialog.Title>Excluir Segmento</Dialog.Title>
          <Dialog.Content>
            {currentSegment && (
              <Paragraph>
                Tem certeza que deseja excluir o segmento "{currentSegment.name}"? 
                Esta ação removerá o segmento de todos os clientes associados e não pode ser desfeita.
              </Paragraph>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeleteDialogVisible(false)}>Cancelar</Button>
            <Button onPress={handleDelete} color={theme.colors.error}>Excluir</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  statisticsCard: {
    margin: 16,
    marginBottom: 8
  },
  segmentsCard: {
    margin: 16
  },
  cardTitle: {
    fontSize: 18,
    marginBottom: 16,
    color: theme.colors.primary
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 8
  },
  statItem: {
    alignItems: 'center'
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.primary
  },
  statLabel: {
    fontSize: 12,
    color: theme.colors.placeholder
  },
  segmentItem: {
    marginBottom: 12
  },
  segmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4
  },
  segmentNameContainer: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  segmentName: {
    fontSize: 14,
    fontWeight: 'bold'
  },
  segmentPercentage: {
    fontSize: 12,
    color: theme.colors.placeholder
  },
  segmentProgress: {
    height: 6,
    borderRadius: 3
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8
  },
  emptyText: {
    textAlign: 'center',
    fontStyle: 'italic',
    color: theme.colors.placeholder,
    marginVertical: 16
  },
  segmentSurface: {
    marginBottom: 12,
    borderRadius: 8,
    elevation: 1
  },
  segmentContainer: {
    flexDirection: 'row',
    padding: 12,
    justifyContent: 'space-between'
  },
  segmentInfo: {
    flex: 1
  },
  segmentTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4
  },
  segmentTitle: {
    fontSize: 16,
    fontWeight: 'bold'
  },
  segmentDescription: {
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: 8
  },
  criteriaChip: {
    alignSelf: 'flex-start'
  },
  segmentActions: {
    justifyContent: 'center'
  },
  segmentButton: {
    marginLeft: 8
  },
  managementActions: {
    flexDirection: 'row'
  },
  createButton: {
    marginTop: 16
  },
  input: {
    marginBottom: 12
  },
  colorLabel: {
    fontSize: 16,
    marginTop: 8,
    marginBottom: 8
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12
  },
  colorOption: {
    width: 30,
    height: 30,
    borderRadius: 15,
    margin: 4
  },
  selectedColor: {
    borderWidth: 3,
    borderColor: '#000'
  }
});

export default CustomerSegmentManager; 