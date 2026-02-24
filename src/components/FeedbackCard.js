import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, Title, Paragraph, Text, Chip, Button, IconButton, Divider } from 'react-native-paper';
import theme from '../theme';

const FeedbackCard = ({ 
  feedback, 
  onReply, 
  onDelete, 
  formatDateTime, 
  getTypeColor, 
  getTypeText, 
  renderRatingStars 
}) => {
  return (
    <Card style={styles.card}>
      <Card.Content>
        <View style={styles.header}>
          <View>
            <Title style={styles.customerName}>{feedback.customerName}</Title>
            {renderRatingStars(feedback.rating)}
          </View>
          <View style={styles.typeContainer}>
            <Chip 
              mode="outlined" 
              style={[styles.typeChip, { borderColor: getTypeColor(feedback.type) }]}
              textStyle={{ color: getTypeColor(feedback.type) }}
            >
              {getTypeText(feedback.type)}
            </Chip>
            {feedback.productName && (
              <Text style={styles.productName}>{feedback.productName}</Text>
            )}
          </View>
        </View>
        
        <Text style={styles.date}>{formatDateTime(feedback.createdAt)}</Text>
        
        <Paragraph style={styles.comment}>{feedback.comment}</Paragraph>
        
        {feedback.reply && (
          <View style={styles.replyContainer}>
            <Divider style={styles.divider} />
            <Text style={styles.replyLabel}>Resposta:</Text>
            <Paragraph style={styles.replyText}>{feedback.reply}</Paragraph>
            {feedback.repliedAt && (
              <Text style={styles.replyDate}>
                Respondido em {formatDateTime(feedback.repliedAt)}
              </Text>
            )}
          </View>
        )}
      </Card.Content>
      
      <Card.Actions style={styles.actions}>
        {feedback.status === 'pending' ? (
          <Button 
            mode="contained" 
            onPress={() => onReply(feedback)}
            style={styles.replyButton}
          >
            Responder
          </Button>
        ) : (
          <Button 
            mode="outlined" 
            onPress={() => onReply(feedback)}
            style={styles.editButton}
          >
            Editar Resposta
          </Button>
        )}
        <IconButton
          icon="delete-outline"
          color={theme.colors.error}
          size={20}
          onPress={() => onDelete(feedback)}
        />
      </Card.Actions>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginVertical: 8,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  customerName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  typeContainer: {
    alignItems: 'flex-end',
  },
  typeChip: {
    height: 28,
  },
  productName: {
    fontSize: 12,
    color: theme.colors.placeholder,
    marginTop: 4,
  },
  date: {
    fontSize: 12,
    color: theme.colors.placeholder,
    marginTop: 4,
    marginBottom: 8,
  },
  comment: {
    fontSize: 16,
    marginVertical: 8,
  },
  divider: {
    marginVertical: 12,
  },
  replyContainer: {
    marginTop: 8,
  },
  replyLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginBottom: 4,
  },
  replyText: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  replyDate: {
    fontSize: 12,
    color: theme.colors.placeholder,
    marginTop: 4,
    textAlign: 'right',
  },
  actions: {
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  replyButton: {
    flex: 1,
    marginRight: 8,
  },
  editButton: {
    flex: 1,
    marginRight: 8,
    borderColor: theme.colors.primary,
  },
});

export default FeedbackCard; 