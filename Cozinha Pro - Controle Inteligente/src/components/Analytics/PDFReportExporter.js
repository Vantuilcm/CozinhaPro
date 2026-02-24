/**
 * Componente para exportação de relatórios em PDF
 * 
 * Este componente permite exportar análises e previsões em formato PDF,
 * com opções de personalização e formatação profissional.
 */

import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, ActivityIndicator, Alert } from 'react-native';
import { Button, Icon, Overlay } from 'react-native-elements';
import RNHTMLtoPDF from 'react-native-html-to-pdf';
import Share from 'react-native-share';
import { Checkbox } from 'react-native-paper';

// Componente para exportação de relatórios em PDF
const PDFReportExporter = ({ data, productName, reportType, chartImageUri }) => {
  const [isExporting, setIsExporting] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [options, setOptions] = useState({
    includeSummary: true,
    includeChart: true,
    includeRawData: false,
    includeRecommendations: true
  });

  // Gerar o conteúdo HTML do relatório
  const generateReportHTML = (imageUri) => {
    const currentDate = new Date().toLocaleDateString('pt-BR');
    
    // Título do relatório baseado no tipo
    let reportTitle = 'Relatório de Análise';
    switch (reportType) {
      case 'forecast':
        reportTitle = 'Previsão de Demanda';
        break;
      case 'trends':
        reportTitle = 'Análise de Tendências';
        break;
      case 'correlations':
        reportTitle = 'Correlações de Produtos';
        break;
      case 'anomalies':
        reportTitle = 'Detecção de Anomalias';
        break;
    }
    
    // Construir HTML do relatório
    let html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${reportTitle} - ${productName}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .logo { max-width: 150px; margin-bottom: 10px; }
          h1 { color: #0066CC; margin-bottom: 5px; }
          .date { color: #666; margin-bottom: 20px; }
          .section { margin-bottom: 30px; }
          h2 { color: #333; border-bottom: 1px solid #ddd; padding-bottom: 5px; }
          table { width: 100%; border-collapse: collapse; margin: 15px 0; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f2f2f2; }
          .chart-container { text-align: center; margin: 20px 0; }
          .chart { max-width: 100%; height: auto; }
          .footer { text-align: center; margin-top: 50px; font-size: 12px; color: #666; }
          .recommendations { background-color: #f9f9f9; padding: 15px; border-left: 4px solid #0066CC; }
        </style>
      </head>
      <body>
        <div class="header">
          <img src="data:image/png;base64,LOGO_BASE64_PLACEHOLDER" class="logo" />
          <h1>${reportTitle}: ${productName}</h1>
          <div class="date">Gerado em: ${currentDate}</div>
        </div>
    `;
    
    // Adicionar resumo se selecionado
    if (options.includeSummary) {
      html += `
        <div class="section">
          <h2>Resumo</h2>
          <p>Este relatório apresenta ${reportTitle.toLowerCase()} para ${productName}, 
          com base em dados históricos e análises estatísticas avançadas.</p>
          
          ${generateSummaryContent()}
        </div>
      `;
    }
    
    // Adicionar gráfico se selecionado e disponível
    if (options.includeChart && chartImageUri) {
      html += `
        <div class="section">
          <h2>Visualização</h2>
          <div class="chart-container">
            <img src="${chartImageUri}" class="chart" />
          </div>
        </div>
      `;
    }
    
    // Adicionar dados brutos se selecionado
    if (options.includeRawData && data && data.length > 0) {
      html += `
        <div class="section">
          <h2>Dados Detalhados</h2>
          <table>
            <thead>
              <tr>
                ${generateTableHeaders()}
              </tr>
            </thead>
            <tbody>
              ${generateTableRows()}
            </tbody>
          </table>
        </div>
      `;
    }
    
    // Adicionar recomendações se selecionado
    if (options.includeRecommendations) {
      html += `
        <div class="section">
          <h2>Recomendações</h2>
          <div class="recommendations">
            ${generateRecommendations()}
          </div>
        </div>
      `;
    }
    
    // Adicionar rodapé
    html += `
        <div class="footer">
          <p>© ${new Date().getFullYear()} Cozinha Pro - Controle Inteligente</p>
          <p>Este relatório foi gerado automaticamente pelo sistema de análise de dados.</p>
        </div>
      </body>
      </html>
    `;
    
    return html;
  };
  
  // Gerar conteúdo do resumo com base no tipo de relatório
  const generateSummaryContent = () => {
    if (!data || data.length === 0) return '<p>Dados insuficientes para análise.</p>';
    
    switch (reportType) {
      case 'forecast':
        // Calcular estatísticas para previsão
        const forecastData = data.filter(item => item.isForecast);
        const totalForecast = forecastData.reduce((sum, item) => sum + item.quantity, 0);
        const avgForecast = totalForecast / forecastData.length;
        const maxForecast = Math.max(...forecastData.map(item => item.quantity));
        
        return `
          <p>A previsão de demanda para os próximos ${forecastData.length} dias indica uma média diária de 
          <strong>${Math.round(avgForecast)} unidades</strong>, com pico de <strong>${maxForecast} unidades</strong>.</p>
          <p>Volume total previsto: <strong>${totalForecast} unidades</strong>.</p>
        `;
        
      case 'trends':
        // Calcular tendência
        const firstHalf = data.slice(0, Math.floor(data.length / 2));
        const secondHalf = data.slice(Math.floor(data.length / 2));
        const firstHalfAvg = firstHalf.reduce((sum, item) => sum + item.quantity, 0) / firstHalf.length;
        const secondHalfAvg = secondHalf.reduce((sum, item) => sum + item.quantity, 0) / secondHalf.length;
        const trend = ((secondHalfAvg - firstHalfAvg) / firstHalfAvg) * 100;
        
        return `
          <p>A análise de tendências mostra uma ${trend >= 0 ? 'alta' : 'queda'} de 
          <strong>${Math.abs(trend).toFixed(1)}%</strong> no período analisado.</p>
          <p>Volume médio: <strong>${Math.round((firstHalfAvg + secondHalfAvg) / 2)} unidades</strong>.</p>
        `;
        
      case 'correlations':
        // Mostrar principais correlações
        const topCorrelations = data.slice(0, 3);
        
        let correlationsHtml = '<p>Principais produtos correlacionados:</p><ul>';
        topCorrelations.forEach(item => {
          correlationsHtml += `<li><strong>${item.productName || 'Produto ' + item.productId}</strong> - 
          Correlação: ${(item.correlationScore * 100).toFixed(1)}%</li>`;
        });
        correlationsHtml += '</ul>';
        
        return correlationsHtml;
        
      default:
        return '<p>Análise detalhada disponível nas seções seguintes.</p>';
    }
  };
  
  // Gerar cabeçalhos da tabela com base no tipo de relatório
  const generateTableHeaders = () => {
    switch (reportType) {
      case 'forecast':
      case 'trends':
        return '<th>Data</th><th>Quantidade</th><th>Tipo</th>';
      case 'correlations':
        return '<th>Produto</th><th>Ocorrências</th><th>Correlação</th>';
      default:
        return '<th>Item</th><th>Valor</th>';
    }
  };
  
  // Gerar linhas da tabela com base no tipo de relatório
  const generateTableRows = () => {
    if (!data || data.length === 0) return '';
    
    let rows = '';
    
    switch (reportType) {
      case 'forecast':
      case 'trends':
        data.forEach(item => {
          const date = new Date(item.date).toLocaleDateString('pt-BR');
          const type = item.isForecast ? 'Previsão' : 'Histórico';
          rows += `<tr><td>${date}</td><td>${item.quantity}</td><td>${type}</td></tr>`;
        });
        break;
        
      case 'correlations':
        data.forEach(item => {
          const productName = item.productName || 'Produto ' + item.productId;
          const correlation = (item.correlationScore * 100).toFixed(1) + '%';
          rows += `<tr><td>${productName}</td><td>${item.occurrenceCount}</td><td>${correlation}</td></tr>`;
        });
        break;
        
      default:
        // Formato genérico para outros tipos de relatório
        Object.entries(data[0] || {}).forEach(([key, value]) => {
          rows += `<tr><td>${key}</td><td>${value}</td></tr>`;
        });
    }
    
    return rows;
  };
  
  // Gerar recomendações com base no tipo de relatório
  const generateRecommendations = () => {
    switch (reportType) {
      case 'forecast':
        return `
          <p><strong>Recomendações baseadas na previsão:</strong></p>
          <ul>
            <li>Ajuste o estoque para atender à demanda prevista.</li>
            <li>Planeje a produção considerando os picos identificados.</li>
            <li>Monitore diariamente as vendas reais vs. previstas para ajustes.</li>
          </ul>
        `;
        
      case 'trends':
        return `
          <p><strong>Recomendações baseadas nas tendências:</strong></p>
          <ul>
            <li>Avalie estratégias de marketing para produtos com tendência de queda.</li>
            <li>Aumente a produção de itens com tendência de alta.</li>
            <li>Considere fatores sazonais nas próximas análises.</li>
          </ul>
        `;
        
      case 'correlations':
        return `
          <p><strong>Recomendações baseadas nas correlações:</strong></p>
          <ul>
            <li>Crie promoções combinadas com os produtos correlacionados.</li>
            <li>Organize o layout para posicionar produtos correlacionados próximos.</li>
            <li>Considere pacotes promocionais com os itens mais correlacionados.</li>
          </ul>
        `;
        
      default:
        return `
          <p><strong>Recomendações gerais:</strong></p>
          <ul>
            <li>Continue monitorando os indicadores-chave regularmente.</li>
            <li>Compare os resultados com períodos anteriores para identificar padrões.</li>
            <li>Utilize estas análises para embasar decisões estratégicas.</li>
          </ul>
        `;
    }
  };
  
  // Exportar o relatório em PDF
  const exportToPDF = async () => {
    try {
      setIsExporting(true);
      setShowOptions(false);
      
      // Capturar imagem do gráfico se não foi fornecida
      let finalChartImageUri = chartImageUri;
      if (!finalChartImageUri && chartRef) {
        finalChartImageUri = await captureChartImage();
        if (!finalChartImageUri) {
          setIsExporting(false);
          return;
        }
      }
      
      // Gerar o HTML do relatório
      const html = await generateReportHTML(finalChartImageUri);
      
      // Configurar opções do PDF
      const options = {
        html,
        fileName: `${reportType}_${productName.replace(/\s+/g, '_')}_${new Date().getTime()}`,
        directory: 'Documents',
        width: 595, // A4 width in points
        height: 842, // A4 height in points
      };
      
      // Gerar o PDF
      const file = await RNHTMLtoPDF.convert(options);
      
      // Compartilhar o PDF
      await Share.open({
        url: `file://${file.filePath}`,
        type: 'application/pdf',
        title: 'Compartilhar Relatório',
      });
      
      Alert.alert(
        'Sucesso',
        'Relatório exportado com sucesso!',
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Erro ao exportar relatório:', error);
      Alert.alert(
        'Erro',
        'Não foi possível exportar o relatório. ' + error.message,
        [{ text: 'OK' }]
      );
    } finally {
      setIsExporting(false);
    }
  };
  
  // Renderizar opções de exportação
  const renderOptionsOverlay = () => (
    <Overlay
      isVisible={showOptions}
      onBackdropPress={() => setShowOptions(false)}
      overlayStyle={styles.overlay}
    >
      <Text style={styles.overlayTitle}>Opções de Exportação</Text>
      
      <View style={styles.optionItem}>
        <Checkbox
          status={options.includeSummary ? 'checked' : 'unchecked'}
          onPress={() => setOptions({...options, includeSummary: !options.includeSummary})}
        />
        <Text style={styles.optionText}>Incluir resumo</Text>
      </View>
      
      <View style={styles.optionItem}>
        <Checkbox
          status={options.includeChart ? 'checked' : 'unchecked'}
          onPress={() => setOptions({...options, includeChart: !options.includeChart})}
        />
        <Text style={styles.optionText}>Incluir gráfico</Text>
      </View>
      
      <View style={styles.optionItem}>
        <Checkbox
          status={options.includeRawData ? 'checked' : 'unchecked'}
          onPress={() => setOptions({...options, includeRawData: !options.includeRawData})}
        />
        <Text style={styles.optionText}>Incluir dados detalhados</Text>
      </View>
      
      <View style={styles.optionItem}>
        <Checkbox
          status={options.includeRecommendations ? 'checked' : 'unchecked'}
          onPress={() => setOptions({...options, includeRecommendations: !options.includeRecommendations})}
        />
        <Text style={styles.optionText}>Incluir recomendações</Text>
      </View>
      
      <View style={styles.overlayButtons}>
        <Button
          title="Cancelar"
          type="outline"
          containerStyle={styles.overlayButton}
          onPress={() => setShowOptions(false)}
        />
        <Button
          title="Exportar"
          containerStyle={styles.overlayButton}
          onPress={exportToPDF}
        />
      </View>
    </Overlay>
  );
  
  return (
    <View style={styles.container}>
      <Button
        title="Exportar PDF"
        icon={<Icon name="file-download" type="material" color="#fff" size={16} style={styles.buttonIcon} />}
        buttonStyle={styles.exportButton}
        disabled={isExporting}
        onPress={() => setShowOptions(true)}
      />
      
      {isExporting && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#0066CC" />
          <Text style={styles.loadingText}>Gerando relatório...</Text>
        </View>
      )}
      
      {renderOptionsOverlay()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
  },
  exportButton: {
    backgroundColor: '#0066CC',
    borderRadius: 5,
    paddingHorizontal: 15,
  },
  buttonIcon: {
    marginRight: 10,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#0066CC',
  },
  overlay: {
    width: '80%',
    padding: 20,
    borderRadius: 10,
  },
  overlayTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 5,
  },
  optionText: {
    fontSize: 16,
    marginLeft: 10,
  },
  overlayButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  overlayButton: {
    width: '48%',
  },
});

export default PDFReportExporter;