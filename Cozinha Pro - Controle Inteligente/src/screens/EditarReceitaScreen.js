import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { Ionicons } from '@expo/vector-icons';

const EditarReceitaScreen = ({ navigation, route }) => {
  const { theme } = useTheme();
  const { receita } = route.params || {};
  
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    nome: receita?.nome || '',
    descricao: receita?.descricao || '',
    tempoPreparo: receita?.tempoPreparo || '',
    rendimento: receita?.rendimento || '',
    categoria: receita?.categoria || '',
    ingredientes: receita?.ingredientes || [],
    modoPreparo: receita?.modoPreparo || '',
  });

  const handleSave = async () => {
    if (!formData.nome.trim()) {
      Alert.alert('Erro', 'Nome da receita é obrigatório');
      return;
    }

    setLoading(true);
    try {
      // Aqui você implementaria a lógica para salvar a receita editada
      // Por exemplo, chamada para API ou atualização no contexto/estado global
      
      Alert.alert(
        'Sucesso',
        'Receita atualizada com sucesso!',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      Alert.alert('Erro', 'Falha ao atualizar receita');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
      backgroundColor: theme.colors.primary,
    },
    backButton: {
      marginRight: 16,
    },
    headerTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: theme.colors.onPrimary,
      flex: 1,
    },
    saveButton: {
      backgroundColor: theme.colors.secondary,
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 8,
    },
    saveButtonText: {
      color: theme.colors.onSecondary,
      fontWeight: 'bold',
    },
    content: {
      flex: 1,
      padding: 16,
    },
    inputGroup: {
      marginBottom: 16,
    },
    label: {
      fontSize: 16,
      fontWeight: 'bold',
      color: theme.colors.onBackground,
      marginBottom: 8,
    },
    input: {
      borderWidth: 1,
      borderColor: theme.colors.outline,
      borderRadius: 8,
      padding: 12,
      fontSize: 16,
      color: theme.colors.onBackground,
      backgroundColor: theme.colors.surface,
    },
    textArea: {
      height: 100,
      textAlignVertical: 'top',
    },
    loadingContainer: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={theme.colors.onPrimary}
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Editar Receita</Text>
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
          disabled={loading}
        >
          <Text style={styles.saveButtonText}>Salvar</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Nome da Receita *</Text>
          <TextInput
            style={styles.input}
            value={formData.nome}
            onChangeText={(value) => handleInputChange('nome', value)}
            placeholder="Digite o nome da receita"
            placeholderTextColor={theme.colors.onSurfaceVariant}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Descrição</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={formData.descricao}
            onChangeText={(value) => handleInputChange('descricao', value)}
            placeholder="Descrição da receita"
            placeholderTextColor={theme.colors.onSurfaceVariant}
            multiline
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Tempo de Preparo (minutos)</Text>
          <TextInput
            style={styles.input}
            value={formData.tempoPreparo}
            onChangeText={(value) => handleInputChange('tempoPreparo', value)}
            placeholder="Ex: 30"
            placeholderTextColor={theme.colors.onSurfaceVariant}
            keyboardType="numeric"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Rendimento</Text>
          <TextInput
            style={styles.input}
            value={formData.rendimento}
            onChangeText={(value) => handleInputChange('rendimento', value)}
            placeholder="Ex: 4 porções"
            placeholderTextColor={theme.colors.onSurfaceVariant}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Categoria</Text>
          <TextInput
            style={styles.input}
            value={formData.categoria}
            onChangeText={(value) => handleInputChange('categoria', value)}
            placeholder="Ex: Sobremesa, Prato Principal"
            placeholderTextColor={theme.colors.onSurfaceVariant}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Modo de Preparo</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={formData.modoPreparo}
            onChangeText={(value) => handleInputChange('modoPreparo', value)}
            placeholder="Descreva o passo a passo do preparo"
            placeholderTextColor={theme.colors.onSurfaceVariant}
            multiline
          />
        </View>
      </ScrollView>

      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      )}
    </View>
  );
};

export default EditarReceitaScreen;