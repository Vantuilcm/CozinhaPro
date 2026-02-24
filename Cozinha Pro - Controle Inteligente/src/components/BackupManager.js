import React, { useState } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { 
  Card, 
  Title, 
  Text, 
  Button, 
  Divider, 
  List, 
  Switch, 
  RadioButton, 
  IconButton, 
  ActivityIndicator,
  Menu,
  Portal,
  Dialog
} from 'react-native-paper';
import useBackup from '../hooks/useBackup';
import theme from '../theme';

/**
 * Componente para gerenciar backup de dados
 */
const BackupManager = () => {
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
    deleteBackup,
    toggleAutoBackup,
    setBackupFrequency
  } = useBackup();
  
  // Estados para diálogos
  const [confirmDialogVisible, setConfirmDialogVisible] = useState(false);
  const [dialogAction, setDialogAction] = useState(null);
  const [selectedBackupId, setSelectedBackupId] = useState(null);
  const [menuVisible, setMenuVisible] = useState(false);
  const [menuBackupId, setMenuBackupId] = useState(null);
  
  // Formatar data para exibição
  const formatDate = (isoDate) => {
    if (!isoDate) return 'Nunca';
    const date = new Date(isoDate);
    return date.toLocaleString();
  };
  
  // Manipulador para criar backup
  const handleCreateBackup = async () => {
    await createBackup(false); // false = backup manual
  };
  
  // Manipulador para restaurar backup
  const handleRestoreBackup = async () => {
    await restoreBackup();
  };
  
  // Mostrar menu de opções para um backup
  const showBackupMenu = (backupId) => {
    setMenuBackupId(backupId);
    setMenuVisible(true);
  };
  
  // Esconder menu
  const hideMenu = () => {
    setMenuVisible(false);
  };
  
  // Mostrar diálogo de confirmação
  const showConfirmDialog = (action, backupId) => {
    setDialogAction(action);
    setSelectedBackupId(backupId);
    setConfirmDialogVisible(true);
    hideMenu();
  };
  
  // Esconder diálogo de confirmação
  const hideConfirmDialog = () => {
    setConfirmDialogVisible(false);
    setDialogAction(null);
    setSelectedBackupId(null);
  };
  
  // Executar ação após confirmação
  const handleConfirmAction = async () => {
    if (dialogAction === 'restore') {
      await restoreFromHistory(selectedBackupId);
    } else if (dialogAction === 'delete') {
      await deleteBackup(selectedBackupId);
    }
    
    hideConfirmDialog();
  };
  
  // Renderizar item de backup
  const renderBackupItem = ({ item }) => {
    const isSelectedForMenu = item.id === menuBackupId;
    
    return (
      <List.Item
        title={item.fileName}
        description={`Criado em: ${formatDate(item.timestamp)}\n${item.isAutomatic ? 'Backup automático' : 'Backup manual'}\n${item.documentsCount} documentos em ${item.collectionsCount} coleções`}
        left={props => <List.Icon {...props} icon={item.isAutomatic ? "backup-restore" : "content-save"} />}
        right={props => (
          <Menu
            visible={menuVisible && isSelectedForMenu}
            onDismiss={hideMenu}
            anchor={
              <IconButton
                {...props}
                icon="dots-vertical"
                onPress={() => showBackupMenu(item.id)}
              />
            }
          >
            <Menu.Item 
              title="Restaurar" 
              leadingIcon="backup-restore"
              onPress={() => showConfirmDialog('restore', item.id)} 
            />
            <Menu.Item 
              title="Excluir" 
              leadingIcon="delete"
              onPress={() => showConfirmDialog('delete', item.id)} 
            />
          </Menu>
        )}
      />
    );
  };
  
  return (
    <Card style={styles.container}>
      <Card.Content>
        <Title style={styles.title}>Gerenciamento de Backup</Title>
        
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Status</Text>
          <List.Item
            title="Backup Automático"
            description="Realizar backups programados regularmente"
            left={props => <List.Icon {...props} icon="backup-restore" />}
            right={props => (
              <Switch 
                value={autoBackupEnabled}
                onValueChange={toggleAutoBackup}
                color={theme.colors.primary}
                disabled={isCreatingBackup || isRestoringBackup}
              />
            )}
          />
          
          {autoBackupEnabled && (
            <View style={styles.radioGroup}>
              <Text>Frequência:</Text>
              <RadioButton.Group
                onValueChange={setBackupFrequency}
                value={autoBackupFrequency}
              >
                <View style={styles.radioOption}>
                  <RadioButton value="daily" color={theme.colors.primary} />
                  <Text>Diária</Text>
                </View>
                <View style={styles.radioOption}>
                  <RadioButton value="weekly" color={theme.colors.primary} />
                  <Text>Semanal</Text>
                </View>
                <View style={styles.radioOption}>
                  <RadioButton value="monthly" color={theme.colors.primary} />
                  <Text>Mensal</Text>
                </View>
              </RadioButton.Group>
            </View>
          )}
          
          <View style={styles.infoRow}>
            <Text>Último backup: {formatDate(lastBackupDate?.toISOString())}</Text>
            {isBackupDue && autoBackupEnabled && (
              <Text style={styles.warningText}>Backup pendente</Text>
            )}
          </View>
        </View>
        
        <Divider style={styles.divider} />
        
        <View style={styles.buttonRow}>
          <Button
            mode="contained"
            icon="backup-restore"
            onPress={handleCreateBackup}
            style={styles.button}
            loading={isCreatingBackup}
            disabled={isCreatingBackup || isRestoringBackup}
          >
            Criar Backup
          </Button>
          
          <Button
            mode="outlined"
            icon="upload"
            onPress={handleRestoreBackup}
            style={styles.button}
            loading={isRestoringBackup}
            disabled={isCreatingBackup || isRestoringBackup}
          >
            Restaurar Backup
          </Button>
        </View>
        
        <Divider style={styles.divider} />
        
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Histórico de Backups</Text>
          
          {backupHistory.length === 0 ? (
            <Text style={styles.emptyText}>Nenhum backup realizado ainda</Text>
          ) : (
            <FlatList
              data={backupHistory}
              keyExtractor={item => item.id}
              renderItem={renderBackupItem}
              ItemSeparatorComponent={() => <Divider />}
              style={styles.list}
            />
          )}
        </View>
      </Card.Content>
      
      {/* Diálogo de confirmação */}
      <Portal>
        <Dialog visible={confirmDialogVisible} onDismiss={hideConfirmDialog}>
          <Dialog.Title>Confirmar ação</Dialog.Title>
          <Dialog.Content>
            <Text>
              {dialogAction === 'restore' 
                ? 'Tem certeza que deseja restaurar este backup? Isso substituirá todos os dados atuais.'
                : 'Tem certeza que deseja excluir este backup? Esta ação não pode ser desfeita.'}
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={hideConfirmDialog}>Cancelar</Button>
            <Button onPress={handleConfirmAction}>Confirmar</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      {/* Indicador de carregamento */}
      {(isCreatingBackup || isRestoringBackup) && (
        <View style={styles.overlay}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.overlayText}>
            {isCreatingBackup ? 'Criando backup...' : 'Restaurando backup...'}
          </Text>
        </View>
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    margin: 16,
  },
  title: {
    fontSize: 18,
    marginBottom: 16,
    color: theme.colors.primary,
  },
  section: {
    marginVertical: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  divider: {
    marginVertical: 16,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 8,
  },
  button: {
    flex: 1,
    marginHorizontal: 4,
  },
  radioGroup: {
    marginVertical: 8,
    padding: 8,
    backgroundColor: theme.colors.background,
    borderRadius: 4,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 2,
  },
  infoRow: {
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  warningText: {
    color: theme.colors.error,
    fontWeight: 'bold',
  },
  list: {
    maxHeight: 300,
  },
  emptyText: {
    textAlign: 'center',
    marginVertical: 20,
    fontStyle: 'italic',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 4,
  },
  overlayText: {
    color: 'white',
    marginTop: 16,
    fontWeight: 'bold',
  }
});

export default BackupManager; 