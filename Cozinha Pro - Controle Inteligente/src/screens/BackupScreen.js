import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text, Card, Title, Paragraph } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import BackupManager from '../components/BackupManager';
import theme from '../theme';

/**
 * Tela para gerenciamento de backups
 */
const BackupScreen = () => {
  const navigation = useNavigation();
  
  // Configurar a navegação
  useEffect(() => {
    navigation.setOptions({
      title: 'Backup e Restauração'
    });
  }, [navigation]);
  
  return (
    <ScrollView style={styles.container}>
      <BackupManager />
      
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.title}>Sobre Backups</Title>
          
          <Paragraph style={styles.paragraph}>
            Os backups são essenciais para garantir a segurança dos seus dados. 
            Recomendamos realizar backups regularmente e antes de operações importantes 
            como atualizações de sistema ou grandes mudanças nos dados.
          </Paragraph>
          
          <Text style={styles.sectionTitle}>O que é salvo nos backups?</Text>
          <Paragraph style={styles.paragraph}>
            Os backups incluem todos os seus dados importantes:
          </Paragraph>
          
          <View style={styles.bulletList}>
            <Text style={styles.bullet}>• Clientes e suas informações</Text>
            <Text style={styles.bullet}>• Produtos e estoque</Text>
            <Text style={styles.bullet}>• Pedidos e vendas</Text>
            <Text style={styles.bullet}>• Segmentação de clientes</Text>
            <Text style={styles.bullet}>• Feedback de clientes</Text>
          </View>
          
          <Text style={styles.sectionTitle}>Como usar?</Text>
          <Paragraph style={styles.paragraph}>
            <Text style={styles.bold}>Backup Automático:</Text> Ative para realizar backups periódicos sem intervenção manual. 
            Configure a frequência desejada e deixe o sistema cuidar dos seus dados.
          </Paragraph>
          
          <Paragraph style={styles.paragraph}>
            <Text style={styles.bold}>Backup Manual:</Text> Use o botão "Criar Backup" para gerar um backup imediatamente. 
            O arquivo será compartilhado para você salvar em um local seguro.
          </Paragraph>
          
          <Paragraph style={styles.paragraph}>
            <Text style={styles.bold}>Restaurar Backup:</Text> Quando precisar recuperar dados, use o botão "Restaurar Backup" 
            e selecione um arquivo de backup previamente salvo. Você também pode restaurar 
            diretamente do histórico de backups.
          </Paragraph>
          
          <Text style={styles.warningTitle}>Importante</Text>
          <Paragraph style={styles.warningText}>
            Restaurar um backup substituirá todos os dados atuais. 
            Use essa função com cuidado para evitar perda de dados recentes.
          </Paragraph>
        </Card.Content>
      </Card>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  card: {
    margin: 16,
    marginTop: 0,
  },
  title: {
    fontSize: 18,
    marginBottom: 16,
    color: theme.colors.primary,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  paragraph: {
    marginBottom: 8,
  },
  bulletList: {
    marginLeft: 8,
    marginBottom: 16,
  },
  bullet: {
    marginBottom: 4,
  },
  bold: {
    fontWeight: 'bold',
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
    color: theme.colors.error,
  },
  warningText: {
    color: theme.colors.error,
  },
});

export default BackupScreen; 