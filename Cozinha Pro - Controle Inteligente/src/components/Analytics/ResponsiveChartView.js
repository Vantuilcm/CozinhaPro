/**
 * Componente para visualização de gráficos responsivos
 * 
 * Este componente implementa gráficos otimizados para dispositivos móveis,
 * com suporte a gestos de zoom, rotação de tela e adaptação automática.
 */

import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Dimensions, ScrollView, TouchableOpacity, Text } from 'react-native';
import { LineChart, BarChart, PieChart } from 'react-native-chart-kit';
import { Card, Icon } from 'react-native-elements';
import { PanGestureHandler, PinchGestureHandler, State } from 'react-native-gesture-handler';
import Animated, { useAnimatedGestureHandler, useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const ResponsiveChartView = ({ 
  data, 
  type = 'line', 
  title, 
  subtitle,
  height = 220,
  showLegend = true,
  showDataLabels = false,
  showGrid = true,
  colors,
  onDataPointClick,
  style
}) => {
  // Estados para controle de dimensões e orientação
  const [dimensions, setDimensions] = useState({ width: screenWidth, height: screenHeight });
  const [chartWidth, setChartWidth] = useState(screenWidth - 40);
  const [isLandscape, setIsLandscape] = useState(false);
  
  // Referências para gestos
  const pinchRef = useRef();
  const panRef = useRef();
  
  // Valores animados para zoom e pan
  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);
  
  // Detectar mudanças de orientação
  useEffect(() => {
    const updateLayout = () => {
      const { width, height } = Dimensions.get('window');
      setDimensions({ width, height });
      setIsLandscape(width > height);
      
      // Ajustar largura do gráfico com base na orientação
      const newWidth = isLandscape ? width * 0.7 : width - 40;
      setChartWidth(newWidth);
    };
    
    // Atualizar layout inicial
    updateLayout();
    
    // Adicionar listener para mudanças de dimensão
    const subscription = Dimensions.addEventListener('change', updateLayout);
    
    // Limpar listener ao desmontar
    return () => {
      subscription.remove();
    };
  }, [isLandscape]);
  
  // Handler para gesto de pinça (zoom)
  const pinchHandler = useAnimatedGestureHandler({
    onStart: (_, ctx) => {
      ctx.scale = scale.value;
    },
    onActive: (event, ctx) => {
      // Limitar zoom entre 0.5x e 3x
      scale.value = Math.min(Math.max(ctx.scale * event.scale, 0.5), 3);
    },
    onEnd: () => {
      // Animação suave ao soltar
      if (scale.value < 0.7) {
        scale.value = withTiming(0.7, { duration: 200 });
      } else if (scale.value > 2.5) {
        scale.value = withTiming(2.5, { duration: 200 });
      }
    },
  });
  
  // Handler para gesto de pan (arrastar)
  const panHandler = useAnimatedGestureHandler({
    onStart: (_, ctx) => {
      ctx.translateX = translateX.value;
    },
    onActive: (event, ctx) => {
      // Limitar pan com base no zoom
      const maxTranslate = chartWidth * (scale.value - 1) / 2;
      translateX.value = Math.min(
        Math.max(ctx.translateX + event.translationX, -maxTranslate),
        maxTranslate
      );
    },
    onEnd: () => {
      // Animação suave ao soltar
      const maxTranslate = chartWidth * (scale.value - 1) / 2;
      if (Math.abs(translateX.value) > maxTranslate) {
        translateX.value = withTiming(
          translateX.value > 0 ? maxTranslate : -maxTranslate,
          { duration: 200 }
        );
      }
    },
  });
  
  // Estilo animado para o container do gráfico
  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { scale: scale.value },
        { translateX: translateX.value }
      ],
    };
  });
  
  // Configuração padrão para gráficos
  const chartConfig = {
    backgroundColor: '#ffffff',
    backgroundGradientFrom: '#ffffff',
    backgroundGradientTo: '#ffffff',
    decimalPlaces: 1,
    color: (opacity = 1) => `rgba(0, 102, 204, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: '5',
      strokeWidth: '1',
      stroke: '#ffa726',
    },
    propsForLabels: {
      fontSize: 10,
    },
    propsForBackgroundLines: {
      strokeWidth: showGrid ? 1 : 0,
      stroke: showGrid ? 'rgba(0, 0, 0, 0.1)' : 'transparent',
    },
  };
  
  // Função para renderizar o tipo de gráfico correto
  const renderChart = () => {
    const commonProps = {
      data,
      width: chartWidth,
      height,
      chartConfig,
      style: [styles.chart, style],
      fromZero: true,
      withInnerLines: showGrid,
      withOuterLines: showGrid,
      withVerticalLines: showGrid,
      withHorizontalLines: showGrid,
      withDots: true,
      withShadow: false,
      segments: 5,
      onDataPointClick,
    };
    
    switch (type.toLowerCase()) {
      case 'line':
        return <LineChart {...commonProps} bezier />;
      case 'bar':
        return <BarChart {...commonProps} showValuesOnTopOfBars={showDataLabels} />;
      case 'pie':
        return (
          <PieChart
            data={data.datasets ? data.datasets[0].data.map((value, index) => ({
              name: data.labels[index],
              value,
              color: colors ? colors[index % colors.length] : undefined,
              legendFontColor: '#7F7F7F',
              legendFontSize: 12,
            })) : data}
            width={chartWidth}
            height={height}
            chartConfig={chartConfig}
            accessor="value"
            backgroundColor="transparent"
            paddingLeft="15"
            absolute
          />
        );
      default:
        return <LineChart {...commonProps} bezier />;
    }
  };
  
  // Renderizar legenda personalizada
  const renderLegend = () => {
    if (!showLegend || !data || !data.datasets) return null;
    
    return (
      <View style={styles.legendContainer}>
        {data.datasets.map((dataset, index) => (
          <View key={index} style={styles.legendItem}>
            <View 
              style={[
                styles.legendColor, 
                { backgroundColor: dataset.color ? dataset.color(1) : colors ? colors[index % colors.length] : '#0066CC' }
              ]} 
            />
            <Text style={styles.legendText}>{dataset.label || `Série ${index + 1}`}</Text>
          </View>
        ))}
      </View>
    );
  };
  
  // Renderizar controles de zoom
  const renderZoomControls = () => {
    return (
      <View style={styles.zoomControls}>
        <TouchableOpacity 
          style={styles.zoomButton}
          onPress={() => {
            scale.value = withTiming(Math.min(scale.value + 0.2, 3), { duration: 200 });
          }}
        >
          <Icon name="zoom-in" type="material" size={20} color="#0066CC" />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.zoomButton}
          onPress={() => {
            scale.value = withTiming(Math.max(scale.value - 0.2, 0.5), { duration: 200 });
          }}
        >
          <Icon name="zoom-out" type="material" size={20} color="#0066CC" />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.zoomButton}
          onPress={() => {
            scale.value = withTiming(1, { duration: 200 });
            translateX.value = withTiming(0, { duration: 200 });
          }}
        >
          <Icon name="refresh" type="material" size={20} color="#0066CC" />
        </TouchableOpacity>
      </View>
    );
  };
  
  return (
    <Card containerStyle={styles.container}>
      {title && <Card.Title>{title}</Card.Title>}
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <PinchGestureHandler
          ref={pinchRef}
          onGestureEvent={pinchHandler}
          onHandlerStateChange={pinchHandler}
        >
          <Animated.View>
            <PanGestureHandler
              ref={panRef}
              onGestureEvent={panHandler}
              onHandlerStateChange={panHandler}
              simultaneousHandlers={pinchRef}
            >
              <Animated.View style={animatedStyle}>
                {renderChart()}
              </Animated.View>
            </PanGestureHandler>
          </Animated.View>
        </PinchGestureHandler>
      </ScrollView>
      
      {renderLegend()}
      {renderZoomControls()}
      
      <Text style={styles.gestureHint}>Dica: Use dois dedos para zoom ou arraste para navegar</Text>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 10,
    padding: 10,
    marginBottom: 15,
  },
  subtitle: {
    textAlign: 'center',
    fontSize: 14,
    color: '#666',
    marginTop: -5,
    marginBottom: 10,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  legendContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 15,
    marginBottom: 5,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 5,
  },
  legendText: {
    fontSize: 12,
    color: '#666',
  },
  zoomControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
  },
  zoomButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 5,
  },
  gestureHint: {
    textAlign: 'center',
    fontSize: 12,
    color: '#999',
    marginTop: 10,
    fontStyle: 'italic',
  },
});

export default ResponsiveChartView;