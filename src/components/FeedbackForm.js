import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Card, Title, TextInput, Button, Text, Chip, SegmentedButtons } from 'react-native-paper';
import { AntDesign } from '@expo/vector-icons';
import theme from '../theme';

const FeedbackForm = ({ 
  customer = null, 
  products = [],
  onSubmit, 
  onCancel,
  isLoading = false
}) => {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [type, setType] = useState('general');
  const [productId, setProductId] = useState(null);
  const [productName, setProductName] = useState('');
  const [showProductSelect, setShowProductSelect] = useState(false);
  
  // Se já tivermos um cliente selecionado
  useEffect(() => {
    if (type === 'product') {
      setShowProductSelect(true);
    } else {
      setShowProductSelect(false);
      setProductId(null);
      setProductName('');
    }
  }, [type]);
  
  // Renderizar estrelas selecionáveis
  const renderSelectableStars = () => {
    const stars = [];
    
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <AntDesign 
          key={i}
          name={i <= rating ? "star" : "staro"} 
          size={32} 
          color={i <= rating ? "#FFD700" : "#BDBDBD"} 
          style={styles.star}
          onPress={() => setRating(i)}
        />
      );
    }
    
    return <View style={styles.starsContainer}>{stars}</View>;
  };
  
  // Opções de tipo de feedback
  const feedbackTypes = [
    { value: 'general', label: 'Geral' },
    { value: 'product', label: 'Produto' },
    { value: 'service', label: 'Serviço' }
  ];
  
  // Enviar feedback
  const handleSubmit = () => {
    if (comment.trim() === '') {
      return;
    }
    
    const feedbackData = {
      customerId: customer?.id || '',
      customerName: customer?.name || '',
      rating,
      comment,
      type,
      productId: type === 'product' ? productId : null,
      productName: type === 'product' ? productName : null
    };
    
    onSubmit(feedbackData);
  };
  
  // Selecionar um produto da lista
  const selectProduct = (id, name) => {
    setProductId(id);
    setProductName(name);
  };
  
  return (
    <Card style={styles.card}>
      <Card.Content>
        <Title style={styles.title}>Enviar Avaliação</Title>
        
        {customer ? (
          <Text style={styles.customerInfo}>
            Cliente: {customer.name}
          </Text>
        ) : null}
        
        <View style={styles.ratingContainer}>
          <Text style={styles.label}>Sua avaliação:</Text>
          {renderSelectableStars()}
        </View>
        
        <View style={styles.typeContainer}>
          <Text style={styles.label}>Tipo de avaliação:</Text>
          <SegmentedButtons
            value={type}
            onValueChange={setType}
            buttons={feedbackTypes}
            style={styles.segmentedButtons}
          />
        </View>
        
        {showProductSelect && (
          <View style={styles.productContainer}>
            <Text style={styles.label}>Produto:</Text>
            <TextInput
              mode="outlined"
              placeholder="Nome do produto"
              value={productName}
              onChangeText={setProductName}
              style={styles.input}
            />
            
            {products.length > 0 && (
              <ScrollView horizontal style={styles.productsScroll}>
                {products.map(product => (
                  <Chip
                    key={product.id}
                    mode="outlined"
                    selected={productId === product.id}
                    onPress={() => selectProduct(product.id, product.name)}
                    style={styles.productChip}
                  >
                    {product.name}
                  </Chip>
                ))}
              </ScrollView>
            )}
          </View>
        )}
        
        <TextInput
          mode="outlined"
          placeholder="Escreva seu comentário aqui..."
          value={comment}
          onChangeText={setComment}
          multiline
          numberOfLines={4}
          style={styles.commentInput}
        />
        
        <View style={styles.buttonsContainer}>
          <Button 
            mode="outlined" 
            onPress={onCancel}
            style={styles.button}
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button 
            mode="contained" 
            onPress={handleSubmit}
            style={styles.button}
            loading={isLoading}
            disabled={isLoading || comment.trim() === ''}
          >
            Enviar
          </Button>
        </View>
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    margin: 16,
    elevation: 3,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    color: theme.colors.primary,
  },
  customerInfo: {
    marginBottom: 16,
    fontSize: 16,
    fontWeight: '500',
  },
  label: {
    fontSize: 16,
    marginBottom: 8,
    color: theme.colors.text,
  },
  ratingContainer: {
    marginBottom: 16,
  },
  starsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 8,
  },
  star: {
    marginHorizontal: 8,
  },
  segmentedButtons: {
    marginBottom: 8,
  },
  typeContainer: {
    marginBottom: 16,
  },
  productContainer: {
    marginBottom: 16,
  },
  input: {
    marginBottom: 8,
  },
  productsScroll: {
    maxHeight: 40,
  },
  productChip: {
    margin: 4,
  },
  commentInput: {
    marginBottom: 16,
  },
  buttonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  button: {
    width: '48%',
  },
});

export default FeedbackForm; 