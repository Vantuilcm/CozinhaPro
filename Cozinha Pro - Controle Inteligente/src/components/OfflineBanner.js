import React from 'react';
import { StyleSheet } from 'react-native';
import { Banner, Text, IconButton } from 'react-native-paper';
import theme from '../theme';

/**
 * Componente que exibe um banner indicando o estado de conexão
 * @param {Object} props - Propriedades do componente
 * @param {boolean} props.isOnline - Se o dispositivo está online
 * @param {boolean} props.offlineMode - Se o modo offline está ativado
 * @param {boolean} props.isSyncing - Se está sincronizando
 * @param {number} props.pendingCount - Número de operações pendentes
 * @param {Function} props.onSync - Função para sincronizar
 * @param {Function} props.onToggleOfflineMode - Função para alternar o modo offline
 */
const OfflineBanner = ({ 
  isOnline, 
  offlineMode, 
  isSyncing, 
  pendingCount = 0,
  onSync,
  onToggleOfflineMode
}) => {
  // Determinar se o banner deve ser exibido
  const shouldShow = !isOnline || offlineMode || pendingCount > 0;
  
  if (!shouldShow) return null;
  
  // Determinar mensagem e cor com base no estado
  let message = '';
  let color = theme.colors.error;
  let icon = 'cloud-off-outline';
  
  if (!isOnline) {
    message = 'Sem conexão com a internet';
    color = theme.colors.error;
    icon = 'wifi-off';
  } else if (offlineMode) {
    message = 'Modo offline ativado';
    color = theme.colors.notification;
    icon = 'cloud-off-outline';
  } else if (pendingCount > 0) {
    message = `${pendingCount} ${pendingCount === 1 ? 'operação pendente' : 'operações pendentes'} para sincronizar`;
    color = theme.colors.warning;
    icon = 'sync-alert';
  }
  
  return (
    <Banner
      visible={shouldShow}
      icon={({ size }) => (
        <IconButton
          icon={icon}
          size={size}
          iconColor={color}
        />
      )}
      actions={[
        {
          label: offlineMode ? 'Desativar Modo Offline' : 'Sincronizar Agora',
          onPress: offlineMode ? onToggleOfflineMode : onSync,
          disabled: (!isOnline || isSyncing),
          loading: isSyncing
        }
      ]}
      style={[styles.banner, { borderColor: color }]}
    >
      <Text style={styles.message}>{message}</Text>
      {pendingCount > 0 && isOnline && !offlineMode && (
        <Text style={styles.subMessage}>
          Toque em "Sincronizar Agora" para enviar suas alterações
        </Text>
      )}
      {!isOnline && (
        <Text style={styles.subMessage}>
          Suas alterações serão sincronizadas automaticamente quando a conexão for restaurada
        </Text>
      )}
    </Banner>
  );
};

const styles = StyleSheet.create({
  banner: {
    marginBottom: 10,
    borderLeftWidth: 4,
  },
  message: {
    fontWeight: 'bold',
  },
  subMessage: {
    fontSize: 12,
    opacity: 0.7,
    marginTop: 4
  }
});

export default OfflineBanner; 