import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Card, Title, Paragraph, Button, TextInput, Text, DataTable, FAB, Dialog, Portal, IconButton, Chip, Searchbar, SegmentedButtons, Divider, Switch, Menu, Badge, Avatar, ProgressBar, RadioButton } from 'react-native-paper';
import theme from '../theme';

const PromotionsScreen = () => {
  // State for promotions
  const [promotions, setPromotions] = useState([
    { 
      id: '1', 
      name: 'Desconto de Inauguração', 
      description: 'Desconto de 15% em todos os produtos', 
      discount: 15, 
      type: 'percentage', 
      startDate: '2023-07-01', 
      endDate: '2023-07-31', 
      active: true, 
      products: ['Todos'], 
      code: 'INAUG15',
      redemptions: 42,
      views: 120,
      revenue: 3800,
      isSeasonalCampaign: false,
      notificationSent: true,
      usageLimit: 100,
      minimumOrderValue: 0,
      customerSegments: ['Todos']
    },
    { 
      id: '2', 
      name: 'Compre 3, Pague 2', 
      description: 'Na compra de 3 cupcakes, o mais barato é grátis', 
      discount: 100, 
      type: 'buyXgetY', 
      startDate: '2023-07-15', 
      endDate: '2023-08-15', 
      active: true, 
      products: ['Cupcakes'], 
      code: 'CUPCAKE3X2',
      redemptions: 28,
      views: 95,
      revenue: 2100,
      isSeasonalCampaign: false,
      notificationSent: true,
      usageLimit: 0,
      minimumOrderValue: 0,
      customerSegments: ['Todos']
    },
    { 
      id: '3', 
      name: 'Desconto para Empresas', 
      description: 'Desconto de 10% para pedidos corporativos', 
      discount: 10, 
      type: 'percentage', 
      startDate: '2023-07-01', 
      endDate: '2023-12-31', 
      active: true, 
      products: ['Todos'], 
      code: 'CORP10',
      redemptions: 15,
      views: 35,
      revenue: 4500,
      isSeasonalCampaign: false,
      notificationSent: false,
      usageLimit: 0,
      minimumOrderValue: 200,
      customerSegments: ['Corporativo']
    },
    { 
      id: '4', 
      name: 'Frete Grátis', 
      description: 'Frete grátis para compras acima de R$ 100', 
      discount: 0, 
      type: 'freeShipping', 
      startDate: '2023-07-10', 
      endDate: '2023-07-20', 
      active: false, 
      products: ['Todos'], 
      code: 'FRETEGRATIS',
      redemptions: 53,
      views: 180,
      revenue: 6500,
      isSeasonalCampaign: false,
      notificationSent: true,
      usageLimit: 200,
      minimumOrderValue: 100,
      customerSegments: ['Todos']
    },
    { 
      id: '5', 
      name: 'Desconto de Aniversário', 
      description: 'R$ 20 de desconto no bolo de aniversário', 
      discount: 20, 
      type: 'fixed', 
      startDate: '2023-08-01', 
      endDate: '2023-12-31', 
      active: true, 
      products: ['Bolos'], 
      code: 'ANIVER20',
      redemptions: 8,
      views: 40,
      revenue: 1200,
      isSeasonalCampaign: false,
      notificationSent: false,
      usageLimit: 1,
      minimumOrderValue: 0,
      customerSegments: ['Aniversariantes']
    },
    { 
      id: '6', 
      name: 'Promoção de Natal', 
      description: 'Desconto de 15% em todos os produtos festivos', 
      discount: 15, 
      type: 'percentage', 
      startDate: '2023-12-01', 
      endDate: '2023-12-25', 
      active: true, 
      products: ['Panetones', 'Bolos Festivos', 'Doces Natalinos'], 
      code: 'NATAL2023',
      redemptions: 0,
      views: 0,
      revenue: 0,
      isSeasonalCampaign: true,
      notificationSent: false,
      usageLimit: 0,
      minimumOrderValue: 0,
      customerSegments: ['Todos']
    },
    { 
      id: '7', 
      name: 'Páscoa Especial', 
      description: 'Na compra de 2 ovos de páscoa, ganhe 20% de desconto', 
      discount: 20, 
      type: 'percentage', 
      startDate: '2024-03-15', 
      endDate: '2024-03-31', 
      active: false, 
      products: ['Ovos de Páscoa', 'Chocolates'], 
      code: 'PASCOA2024',
      redemptions: 0,
      views: 0,
      revenue: 0,
      isSeasonalCampaign: true,
      notificationSent: false,
      usageLimit: 0,
      minimumOrderValue: 0,
      customerSegments: ['Todos']
    },
  ]);
  
  // State for new promotion
  const [newPromotion, setNewPromotion] = useState({
    name: '',
    description: '',
    discount: '',
    type: 'percentage',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    active: true,
    products: [],
    code: '',
    redemptions: 0,
    views: 0,
    revenue: 0,
    isSeasonalCampaign: false,
    notificationSent: false,
    usageLimit: 0,
    minimumOrderValue: 0,
    customerSegments: ['Todos']
  });
  
  // Dialog visibility
  const [dialogVisible, setDialogVisible] = useState(false);
  const [editDialogVisible, setEditDialogVisible] = useState(false);
  const [currentPromotion, setCurrentPromotion] = useState(null);
  
  // Filter state
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [campaignFilter, setCampaignFilter] = useState('all');
  
  // Coupon system state
  const [couponDialogVisible, setCouponDialogVisible] = useState(false);
  const [generatedCoupons, setGeneratedCoupons] = useState([]);
  const [couponSettings, setCouponSettings] = useState({
    prefix: 'PROMO',
    quantity: '10',
    length: '6',
    usageLimit: '1',
    expiryDate: '',
    discountType: 'percentage',
    discountValue: '10',
    minimumOrderValue: '0'
  });
  
  // Effectiveness metrics state
  const [showMetrics, setShowMetrics] = useState(false);
  const [metricsPromotion, setMetricsPromotion] = useState(null);
  const [metricsDialogVisible, setMetricsDialogVisible] = useState(false);
  
  // Seasonal campaign state
  const [seasonalCampaignDialogVisible, setSeasonalCampaignDialogVisible] = useState(false);
  const [seasonalCampaign, setSeasonalCampaign] = useState({
    name: '',
    season: 'summer',
    startDate: '',
    endDate: '',
    promotions: []
  });
  const [availableSeasons] = useState([
    { label: 'Verão', value: 'summer' },
    { label: 'Outono', value: 'autumn' },
    { label: 'Inverno', value: 'winter' },
    { label: 'Primavera', value: 'spring' },
    { label: 'Natal', value: 'christmas' },
    { label: 'Páscoa', value: 'easter' },
    { label: 'Dia dos Namorados', value: 'valentines' },
    { label: 'Dia das Mães', value: 'mothersday' },
    { label: 'Dia dos Pais', value: 'fathersday' },
    { label: 'Black Friday', value: 'blackfriday' }
  ]);
  
  // Notification system state
  const [notificationDialogVisible, setNotificationDialogVisible] = useState(false);
  const [notificationSettings, setNotificationSettings] = useState({
    title: '',
    message: '',
    promotionId: '',
    scheduledDate: new Date().toISOString().split('T')[0],
    customerSegments: ['Todos']
  });
  const [notifications, setNotifications] = useState([
    { 
      id: '1', 
      title: 'Desconto de Inauguração', 
      message: 'Aproveite 15% de desconto em todos os produtos para celebrar nossa inauguração!',
      promotionId: '1',
      sentDate: '2023-07-01',
      status: 'sent',
      recipients: 120
    },
    { 
      id: '2', 
      title: 'Promoção Especial de Cupcakes', 
      message: 'Compre 3 cupcakes e pague apenas 2! Use o cupom CUPCAKE3X2',
      promotionId: '2',
      sentDate: '2023-07-15',
      status: 'sent',
      recipients: 95
    },
    { 
      id: '3', 
      title: 'Frete Grátis por Tempo Limitado', 
      message: 'Frete grátis para compras acima de R$100. Aproveite!',
      promotionId: '4',
      sentDate: '2023-07-10',
      status: 'sent',
      recipients: 180
    }
  ]);
  
  // Add new promotion
  const addPromotion = () => {
    if (newPromotion.name && newPromotion.discount && newPromotion.startDate && newPromotion.endDate && newPromotion.code) {
      setPromotions([...promotions, { ...newPromotion, id: Date.now().toString(), discount: parseFloat(newPromotion.discount) }]);
      setNewPromotion({
        name: '',
        description: '',
        discount: '',
        type: 'percentage',
        startDate: new Date().toISOString().split('T')[0],
        endDate: '',
        active: true,
        products: [],
        code: '',
        redemptions: 0,
        views: 0,
        revenue: 0,
        isSeasonalCampaign: false,
        notificationSent: false,
        usageLimit: 0,
        minimumOrderValue: 0,
        customerSegments: ['Todos']
      });
      setDialogVisible(false);
    }
  };
  
  // Edit promotion
  const startEditPromotion = (promotion) => {
    setCurrentPromotion(promotion);
    setEditDialogVisible(true);
  };
  
  const saveEditPromotion = () => {
    if (currentPromotion) {
      setPromotions(promotions.map(promotion => 
        promotion.id === currentPromotion.id ? currentPromotion : promotion
      ));
      setEditDialogVisible(false);
      setCurrentPromotion(null);
    }
  };
  
  // Remove promotion
  const removePromotion = (id) => {
    setPromotions(promotions.filter(promotion => promotion.id !== id));
  };
  
  // Toggle promotion active status
  const togglePromotionStatus = (id) => {
    setPromotions(promotions.map(promotion => 
      promotion.id === id ? { ...promotion, active: !promotion.active } : promotion
    ));
  };
  
  // Generate random coupon code
  const generateCouponCode = (prefix, length) => {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = prefix ? prefix + '-' : '';
    for (let i = 0; i < length; i++) {
      result += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return result;
  };
  
  // Generate multiple coupon codes
  const generateCoupons = () => {
    const quantity = parseInt(couponSettings.quantity) || 1;
    const length = parseInt(couponSettings.length) || 6;
    const prefix = couponSettings.prefix || '';
    const usageLimit = parseInt(couponSettings.usageLimit) || 1;
    const discountValue = parseFloat(couponSettings.discountValue) || 0;
    const minimumOrderValue = parseFloat(couponSettings.minimumOrderValue) || 0;
    
    const newCoupons = [];
    
    for (let i = 0; i < quantity; i++) {
      const code = generateCouponCode(prefix, length);
      
      // Check if code already exists in promotions
      const codeExists = promotions.some(promo => promo.code === code) || 
                         newCoupons.some(coupon => coupon.code === code);
      
      if (!codeExists) {
        newCoupons.push({
          id: Date.now().toString() + i,
          name: `Cupom ${code}`,
          description: `Cupom de ${couponSettings.discountType === 'percentage' ? 
                        discountValue + '%' : 'R$' + discountValue.toFixed(2)} de desconto`,
          discount: discountValue,
          type: couponSettings.discountType,
          startDate: new Date().toISOString().split('T')[0],
          endDate: couponSettings.expiryDate || new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString().split('T')[0],
          active: true,
          products: ['Todos'],
          code: code,
          redemptions: 0,
          views: 0,
          revenue: 0,
          isSeasonalCampaign: false,
          notificationSent: false,
          usageLimit: usageLimit,
          minimumOrderValue: minimumOrderValue,
          customerSegments: ['Todos']
        });
      } else {
        // If duplicate, try to generate one more
        i--;
      }
    }
    
    setGeneratedCoupons(newCoupons);
  };
  
  // Save generated coupons to promotions
  const saveGeneratedCoupons = () => {
    setPromotions([...promotions, ...generatedCoupons]);
    setGeneratedCoupons([]);
    setCouponDialogVisible(false);
  };
  
  // Toggle notification status for a promotion
  const toggleNotificationStatus = (id) => {
    setPromotions(promotions.map(promotion => 
      promotion.id === id ? { ...promotion, notificationSent: !promotion.notificationSent } : promotion
    ));
  };
  
  // Create notification for a promotion
  const createNotificationForPromotion = (promotion) => {
    setNotificationSettings({
      title: promotion.name,
      message: `Aproveite nossa promoção: ${promotion.description}. Use o código ${promotion.code}!`,
      promotionId: promotion.id,
      scheduledDate: new Date().toISOString().split('T')[0],
      customerSegments: promotion.customerSegments || ['Todos']
    });
    setNotificationDialogVisible(true);
  };
  
  // Send notification
  const sendNotification = () => {
    // In a real app, this would integrate with a push notification service
    const newNotification = {
      id: Date.now().toString(),
      title: notificationSettings.title,
      message: notificationSettings.message,
      promotionId: notificationSettings.promotionId,
      sentDate: notificationSettings.scheduledDate,
      status: 'sent',
      recipients: Math.floor(Math.random() * 100) + 50 // Simulated number of recipients
    };
    
    setNotifications([...notifications, newNotification]);
    
    // Mark promotion as having notifications sent
    setPromotions(promotions.map(promotion => 
      promotion.id === notificationSettings.promotionId ? { ...promotion, notificationSent: true } : promotion
    ));
    
    setNotificationDialogVisible(false);
  };
  
  // Show metrics for a promotion
  const showPromotionMetrics = (promotion) => {
    setMetricsPromotion(promotion);
    setMetricsDialogVisible(true);
  };
  
  // Calculate conversion rate
  const calculateConversionRate = (promotion) => {
    if (!promotion.views || promotion.views === 0) return 0;
    return (promotion.redemptions / promotion.views) * 100;
  };
  
  // Calculate average revenue per redemption
  const calculateAverageRevenue = (promotion) => {
    if (!promotion.redemptions || promotion.redemptions === 0) return 0;
    return promotion.revenue / promotion.redemptions;
  };
  
  // Filter promotions
  const getFilteredPromotions = () => {
    let filtered = [...promotions];
    
    // Apply status filter
    if (statusFilter === 'active') {
      filtered = filtered.filter(promotion => promotion.active);
    } else if (statusFilter === 'inactive') {
      filtered = filtered.filter(promotion => !promotion.active);
    }
    
    // Apply type filter
    if (typeFilter !== 'all') {
      filtered = filtered.filter(promotion => promotion.type === typeFilter);
    }
    
    // Apply campaign filter
    if (campaignFilter === 'seasonal') {
      filtered = filtered.filter(promotion => promotion.isSeasonalCampaign);
    } else if (campaignFilter === 'regular') {
      filtered = filtered.filter(promotion => !promotion.isSeasonalCampaign);
    }
    
    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(promotion => 
        promotion.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        promotion.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        promotion.code.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    // Sort by start date (newest first)
    return filtered.sort((a, b) => new Date(b.startDate) - new Date(a.startDate));
  };
  
  // Get promotion type label
  const getPromotionTypeLabel = (type) => {
    switch (type) {
      case 'percentage':
        return 'Porcentagem';
      case 'fixed':
        return 'Valor Fixo';
      case 'buyXgetY':
        return 'Compre X Leve Y';
      case 'freeShipping':
        return 'Frete Grátis';
      default:
        return type;
    }
  };
  
  // Format discount based on type
  const formatDiscount = (promotion) => {
    switch (promotion.type) {
      case 'percentage':
        return `${promotion.discount}%`;
      case 'fixed':
        return `R$ ${promotion.discount.toFixed(2)}`;
      case 'buyXgetY':
        return 'Especial';
      case 'freeShipping':
        return 'Frete Grátis';
      default:
        return `${promotion.discount}`;
    }
  };
  
  // Format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR');
  };
  
  // Check if promotion is expired
  const isExpired = (promotion) => {
    const today = new Date();
    const endDate = new Date(promotion.endDate);
    return endDate < today;
  };
  
  return (
    <View style={styles.container}>
      <View style={styles.filterContainer}>
        <Searchbar
          placeholder="Buscar promoção por nome ou código"
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchBar}
        />
      </View>
      
      <View style={styles.filterButtonsContainer}>
        <SegmentedButtons
          value={statusFilter}
          onValueChange={setStatusFilter}
          buttons={[
            { value: 'all', label: 'Todas' },
            { value: 'active', label: 'Ativas' },
            { value: 'inactive', label: 'Inativas' }
          ]}
          style={styles.segmentedButtons}
        />
        
        <View style={styles.chipContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Chip 
              selected={typeFilter === 'all'} 
              onPress={() => setTypeFilter('all')}
              style={styles.filterChip}
            >
              Todos tipos
            </Chip>
            <Chip 
              selected={typeFilter === 'percentage'} 
              onPress={() => setTypeFilter('percentage')}
              style={styles.filterChip}
            >
              Porcentagem
            </Chip>
            <Chip 
              selected={typeFilter === 'fixed'} 
              onPress={() => setTypeFilter('fixed')}
              style={styles.filterChip}
            >
              Valor Fixo
            </Chip>
            <Chip 
              selected={typeFilter === 'buyXgetY'} 
              onPress={() => setTypeFilter('buyXgetY')}
              style={styles.filterChip}
            >
              Compre X Leve Y
            </Chip>
            <Chip 
              selected={typeFilter === 'freeShipping'} 
              onPress={() => setTypeFilter('freeShipping')}
              style={styles.filterChip}
            >
              Frete Grátis
            </Chip>
          </ScrollView>
        </View>
        
        <View style={styles.chipContainer}>
          <Chip 
            selected={campaignFilter === 'all'} 
            onPress={() => setCampaignFilter('all')}
            style={styles.filterChip}
          >
            Todas campanhas
          </Chip>
          <Chip 
            selected={campaignFilter === 'seasonal'} 
            onPress={() => setCampaignFilter('seasonal')}
            style={styles.filterChip}
          >
            Sazonais
          </Chip>
          <Chip 
            selected={campaignFilter === 'regular'} 
            onPress={() => setCampaignFilter('regular')}
            style={styles.filterChip}
          >
            Regulares
          </Chip>
        </View>
      </View>
      
      <ScrollView>
        <Card style={styles.summaryCard}>
          <Card.Content>
            <Title style={styles.cardTitle}>Resumo de Promoções</Title>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>{promotions.filter(p => p.active).length}</Text>
                <Text style={styles.summaryLabel}>Ativas</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>{promotions.filter(p => !p.active).length}</Text>
                <Text style={styles.summaryLabel}>Inativas</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>
                  {promotions.filter(p => isExpired(p) && p.active).length}
                </Text>
                <Text style={styles.summaryLabel}>Expirando</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>
                  {promotions.reduce((total, p) => total + p.redemptions, 0)}
                </Text>
                <Text style={styles.summaryLabel}>Resgates</Text>
              </View>
            </View>
            
            <Button 
              mode="outlined" 
              onPress={() => setShowMetrics(!showMetrics)}
              style={styles.metricsToggleButton}
              icon={showMetrics ? "chevron-up" : "chart-bar"}
            >
              {showMetrics ? "Ocultar Métricas" : "Mostrar Métricas"}
            </Button>
            
            {showMetrics && (
              <View style={styles.metricsContainer}>
                <Divider style={styles.divider} />
                <Title style={styles.metricsTitle}>Métricas de Efetividade</Title>
                
                <View style={styles.metricRow}>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricValue}>
                      {(promotions.filter(p => p.views > 0).reduce((sum, p) => sum + (p.redemptions / p.views) * 100, 0) / 
                      promotions.filter(p => p.views > 0).length || 0).toFixed(1)}%
                    </Text>
                    <Text style={styles.metricLabel}>Taxa de Conversão</Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricValue}>
                      {formatCurrency(promotions.reduce((sum, p) => sum + p.revenue, 0))}
                    </Text>
                    <Text style={styles.metricLabel}>Receita Total</Text>
                  </View>
                </View>
                
                <View style={styles.metricRow}>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricValue}>
                      {formatCurrency(promotions.reduce((sum, p) => sum + p.revenue, 0) / 
                      promotions.reduce((sum, p) => sum + p.redemptions, 0) || 0)}
                    </Text>
                    <Text style={styles.metricLabel}>Ticket Médio</Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricValue}>
                      {promotions.filter(p => p.notificationSent).length}
                    </Text>
                    <Text style={styles.metricLabel}>Notificações</Text>
                  </View>
                </View>
              </View>
            )}
          </Card.Content>
        </Card>
        
        {getFilteredPromotions().length === 0 ? (
          <Card style={styles.card}>
            <Card.Content>
              <Paragraph style={styles.emptyText}>Nenhuma promoção encontrada</Paragraph>
            </Card.Content>
          </Card>
        ) : (
          getFilteredPromotions().map(promotion => (
            <Card 
              key={promotion.id} 
              style={[styles.promotionCard, isExpired(promotion) && promotion.active ? styles.expiringCard : null]}
            >
              <Card.Content>
                <View style={styles.promotionHeader}>
                  <View>
                    <Title style={styles.promotionTitle}>{promotion.name}</Title>
                    <Text style={styles.promotionCode}>Código: {promotion.code}</Text>
                  </View>
                  <Switch
                    value={promotion.active}
                    onValueChange={() => togglePromotionStatus(promotion.id)}
                    color={theme.colors.primary}
                  />
                </View>
                
                <Divider style={styles.divider} />
                
                <Paragraph style={styles.promotionDescription}>{promotion.description}</Paragraph>
                
                <View style={styles.promotionDetails}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Tipo:</Text>
                    <Text style={styles.detailValue}>{getPromotionTypeLabel(promotion.type)}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Desconto:</Text>
                    <Text style={styles.detailValue}>{formatDiscount(promotion)}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Validade:</Text>
                    <Text style={styles.detailValue}>
                      {formatDate(promotion.startDate)} a {formatDate(promotion.endDate)}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Produtos:</Text>
                    <Text style={styles.detailValue}>{promotion.products.join(', ')}</Text>
                  </View>
                </View>
                
                <View style={styles.actionButtons}>
                  <IconButton
                    icon="pencil"
                    size={20}
                    onPress={() => startEditPromotion(promotion)}
                  />
                  <IconButton
                    icon="delete"
                    size={20}
                    onPress={() => removePromotion(promotion.id)}
                  />
                </View>
              </Card.Content>
            </Card>
          ))
        )}
      </ScrollView>
      
      {/* Add Promotion Dialog */}
      <Portal>
        <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)}>
          <Dialog.Title>Adicionar Nova Promoção</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Nome da Promoção"
              value={newPromotion.name}
              onChangeText={(text) => setNewPromotion({...newPromotion, name: text})}
              style={styles.input}
              mode="outlined"
            />
            <TextInput
              label="Descrição"
              value={newPromotion.description}
              onChangeText={(text) => setNewPromotion({...newPromotion, description: text})}
              style={styles.input}
              mode="outlined"
              multiline
            />
            <TextInput
              label="Código Promocional"
              value={newPromotion.code}
              onChangeText={(text) => setNewPromotion({...newPromotion, code: text})}
              style={styles.input}
              mode="outlined"
            />
            <View style={styles.row}>
              <TextInput
                label="Desconto"
                value={newPromotion.discount}
                onChangeText={(text) => setNewPromotion({...newPromotion, discount: text})}
                style={[styles.input, styles.halfInput]}
                keyboardType="numeric"
                mode="outlined"
              />
              <TextInput
                label="Tipo"
                value={newPromotion.type}
                onChangeText={(text) => setNewPromotion({...newPromotion, type: text})}
                style={[styles.input, styles.halfInput]}
                mode="outlined"
              />
            </View>
            <View style={styles.row}>
              <TextInput
                label="Data Início"
                value={newPromotion.startDate}
                onChangeText={(text) => setNewPromotion({...newPromotion, startDate: text})}
                style={[styles.input, styles.halfInput]}
                mode="outlined"
              />
              <TextInput
                label="Data Fim"
                value={newPromotion.endDate}
                onChangeText={(text) => setNewPromotion({...newPromotion, endDate: text})}
                style={[styles.input, styles.halfInput]}
                mode="outlined"
              />
            </View>
            <TextInput
              label="Produtos (separados por vírgula)"
              value={newPromotion.products.join(', ')}
              onChangeText={(text) => setNewPromotion({...newPromotion, products: text.split(',').map(p => p.trim())})}
              style={styles.input}
              mode="outlined"
            />
            <View style={styles.switchRow}>
              <Text>Ativo</Text>
              <Switch
                value={newPromotion.active}
                onValueChange={(value) => setNewPromotion({...newPromotion, active: value})}
                color={theme.colors.primary}
              />
            </View>
            
            <View style={styles.switchRow}>
              <Text>Campanha Sazonal</Text>
              <Switch
                value={newPromotion.isSeasonalCampaign}
                onValueChange={(value) => setNewPromotion({...newPromotion, isSeasonalCampaign: value})}
                color={theme.colors.primary}
              />
            </View>
            
            <View style={styles.row}>
              <TextInput
                label="Limite de Uso"
                value={String(newPromotion.usageLimit)}
                onChangeText={(text) => setNewPromotion({...newPromotion, usageLimit: parseInt(text) || 0})}
                style={[styles.input, styles.halfInput]}
                keyboardType="numeric"
                mode="outlined"
              />
              <TextInput
                label="Valor Mínimo do Pedido"
                value={String(newPromotion.minimumOrderValue)}
                onChangeText={(text) => setNewPromotion({...newPromotion, minimumOrderValue: parseFloat(text) || 0})}
                style={[styles.input, styles.halfInput]}
                keyboardType="numeric"
                mode="outlined"
              />
            </View>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)}>Cancelar</Button>
            <Button onPress={addPromotion}>Adicionar</Button>
          </Dialog.Actions>
        </Dialog>
        
        {/* Coupon Generator Dialog */}
        <Dialog visible={couponDialogVisible} onDismiss={() => setCouponDialogVisible(false)}>
          <Dialog.Title>Gerador de Cupons</Dialog.Title>
          <Dialog.Content>
            <View style={styles.row}>
              <TextInput
                label="Prefixo"
                value={couponSettings.prefix}
                onChangeText={(text) => setCouponSettings({...couponSettings, prefix: text})}
                style={[styles.input, styles.halfInput]}
                mode="outlined"
              />
              <TextInput
                label="Quantidade"
                value={couponSettings.quantity}
                onChangeText={(text) => setCouponSettings({...couponSettings, quantity: text})}
                style={[styles.input, styles.halfInput]}
                keyboardType="numeric"
                mode="outlined"
              />
            </View>
            
            <View style={styles.row}>
              <TextInput
                label="Tamanho do Código"
                value={couponSettings.length}
                onChangeText={(text) => setCouponSettings({...couponSettings, length: text})}
                style={[styles.input, styles.halfInput]}
                keyboardType="numeric"
                mode="outlined"
              />
              <TextInput
                label="Limite de Uso"
                value={couponSettings.usageLimit}
                onChangeText={(text) => setCouponSettings({...couponSettings, usageLimit: text})}
                style={[styles.input, styles.halfInput]}
                keyboardType="numeric"
                mode="outlined"
              />
            </View>
            
            <TextInput
              label="Data de Expiração"
              value={couponSettings.expiryDate}
              onChangeText={(text) => setCouponSettings({...couponSettings, expiryDate: text})}
              style={styles.input}
              mode="outlined"
              placeholder="AAAA-MM-DD"
            />
            
            <Text style={styles.sectionTitle}>Tipo de Desconto</Text>
            <RadioButton.Group
              onValueChange={(value) => setCouponSettings({...couponSettings, discountType: value})}
              value={couponSettings.discountType}
            >
              <View style={styles.radioRow}>
                <RadioButton value="percentage" />
                <Text>Porcentagem</Text>
              </View>
              <View style={styles.radioRow}>
                <RadioButton value="fixed" />
                <Text>Valor Fixo</Text>
              </View>
            </RadioButton.Group>
            
            <View style={styles.row}>
              <TextInput
                label="Valor do Desconto"
                value={couponSettings.discountValue}
                onChangeText={(text) => setCouponSettings({...couponSettings, discountValue: text})}
                style={[styles.input, styles.halfInput]}
                keyboardType="numeric"
                mode="outlined"
              />
              <TextInput
                label="Valor Mínimo do Pedido"
                value={couponSettings.minimumOrderValue}
                onChangeText={(text) => setCouponSettings({...couponSettings, minimumOrderValue: text})}
                style={[styles.input, styles.halfInput]}
                keyboardType="numeric"
                mode="outlined"
              />
            </View>
            
            <Button
              mode="contained"
              onPress={generateCoupons}
              style={styles.couponButton}
            >
              Gerar Cupons
            </Button>
            
            {generatedCoupons.length > 0 && (
              <View style={styles.generatedCouponsContainer}>
                <Text style={styles.sectionTitle}>Cupons Gerados</Text>
                <ScrollView style={styles.couponsScrollView}>
                  {generatedCoupons.map((coupon, index) => (
                    <View key={index} style={styles.generatedCoupon}>
                      <Text style={styles.couponCode}>{coupon.code}</Text>
                      <Text style={styles.couponDetails}>
                        {coupon.type === 'percentage' ? `${coupon.discount}%` : `R$ ${coupon.discount.toFixed(2)}`}
                        {coupon.minimumOrderValue > 0 ? ` (min: R$ ${coupon.minimumOrderValue.toFixed(2)})` : ''}
                      </Text>
                    </View>
                  ))}
                </ScrollView>
                <Button
                  mode="contained"
                  onPress={saveGeneratedCoupons}
                  style={styles.couponButton}
                >
                  Salvar Cupons ({generatedCoupons.length})
                </Button>
              </View>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setCouponDialogVisible(false)}>Cancelar</Button>
          </Dialog.Actions>
        </Dialog>
        
        {/* Metrics Dialog */}
        <Dialog visible={metricsDialogVisible} onDismiss={() => setMetricsDialogVisible(false)}>
          <Dialog.Title>Métricas de Efetividade</Dialog.Title>
          {metricsPromotion && (
            <Dialog.Content>
              <View style={styles.metricCard}>
                <Title style={styles.metricCardTitle}>{metricsPromotion.name}</Title>
                <Text style={styles.metricCode}>Código: {metricsPromotion.code}</Text>
                
                <Divider style={styles.divider} />
                
                <View style={styles.metricRow}>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricValue}>{metricsPromotion.views}</Text>
                    <Text style={styles.metricLabel}>Visualizações</Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricValue}>{metricsPromotion.redemptions}</Text>
                    <Text style={styles.metricLabel}>Resgates</Text>
                  </View>
                </View>
                
                <View style={styles.metricRow}>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricValue}>{calculateConversionRate(metricsPromotion).toFixed(1)}%</Text>
                    <Text style={styles.metricLabel}>Taxa de Conversão</Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricValue}>{formatCurrency(metricsPromotion.revenue)}</Text>
                    <Text style={styles.metricLabel}>Receita Gerada</Text>
                  </View>
                </View>
                
                <View style={styles.metricRow}>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricValue}>{formatCurrency(calculateAverageRevenue(metricsPromotion))}</Text>
                    <Text style={styles.metricLabel}>Ticket Médio</Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricValue}>
                      {metricsPromotion.usageLimit > 0 ? 
                        `${Math.floor((metricsPromotion.redemptions / metricsPromotion.usageLimit) * 100)}%` : 
                        'Ilimitado'}
                    </Text>
                    <Text style={styles.metricLabel}>Uso do Limite</Text>
                  </View>
                </View>
                
                <Text style={styles.metricsTitle}>Desempenho</Text>
                <ProgressBar
                  progress={metricsPromotion.views ? metricsPromotion.redemptions / metricsPromotion.views : 0}
                  color={theme.colors.primary}
                  style={styles.progressBar}
                />
                <View style={styles.progressLabels}>
                  <Text style={styles.progressLabel}>Baixo</Text>
                  <Text style={styles.progressLabel}>Médio</Text>
                  <Text style={styles.progressLabel}>Alto</Text>
                </View>
                
                <View style={styles.metricsActions}>
                  <Button
                    mode="contained"
                    icon="bell"
                    onPress={() => {
                      setMetricsDialogVisible(false);
                      createNotificationForPromotion(metricsPromotion);
                    }}
                    style={styles.metricsButton}
                  >
                    Enviar Notificação
                  </Button>
                </View>
              </View>
            </Dialog.Content>
          )}
          <Dialog.Actions>
            <Button onPress={() => setMetricsDialogVisible(false)}>Fechar</Button>
          </Dialog.Actions>
        </Dialog>
        
        {/* Notification Dialog */}
        <Dialog visible={notificationDialogVisible} onDismiss={() => setNotificationDialogVisible(false)}>
          <Dialog.Title>Enviar Notificação</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Título da Notificação"
              value={notificationSettings.title}
              onChangeText={(text) => setNotificationSettings({...notificationSettings, title: text})}
              style={styles.input}
              mode="outlined"
            />
            
            <TextInput
              label="Mensagem"
              value={notificationSettings.message}
              onChangeText={(text) => setNotificationSettings({...notificationSettings, message: text})}
              style={styles.input}
              mode="outlined"
              multiline
              numberOfLines={3}
            />
            
            <TextInput
              label="Data de Envio"
              value={notificationSettings.scheduledDate}
              onChangeText={(text) => setNotificationSettings({...notificationSettings, scheduledDate: text})}
              style={styles.input}
              mode="outlined"
              placeholder="AAAA-MM-DD"
            />
            
            <Text style={styles.sectionTitle}>Segmentos de Cliente</Text>
            <View style={styles.chipContainer}>
              <Chip
                selected={notificationSettings.customerSegments.includes('Todos')}
                onPress={() => {
                  const newSegments = notificationSettings.customerSegments.includes('Todos')
                    ? notificationSettings.customerSegments.filter(s => s !== 'Todos')
                    : [...notificationSettings.customerSegments, 'Todos'];
                  setNotificationSettings({...notificationSettings, customerSegments: newSegments});
                }}
                style={styles.filterChip}
              >
                Todos
              </Chip>
              <Chip
                selected={notificationSettings.customerSegments.includes('Aniversariantes')}
                onPress={() => {
                  const newSegments = notificationSettings.customerSegments.includes('Aniversariantes')
                    ? notificationSettings.customerSegments.filter(s => s !== 'Aniversariantes')
                    : [...notificationSettings.customerSegments, 'Aniversariantes'];
                  setNotificationSettings({...notificationSettings, customerSegments: newSegments});
                }}
                style={styles.filterChip}
              >
                Aniversariantes
              </Chip>
              <Chip
                selected={notificationSettings.customerSegments.includes('Corporativo')}
                onPress={() => {
                  const newSegments = notificationSettings.customerSegments.includes('Corporativo')
                    ? notificationSettings.customerSegments.filter(s => s !== 'Corporativo')
                    : [...notificationSettings.customerSegments, 'Corporativo'];
                  setNotificationSettings({...notificationSettings, customerSegments: newSegments});
                }}
                style={styles.filterChip}
              >
                Corporativo
              </Chip>
              <Chip
                selected={notificationSettings.customerSegments.includes('Frequentes')}
                onPress={() => {
                  const newSegments = notificationSettings.customerSegments.includes('Frequentes')
                    ? notificationSettings.customerSegments.filter(s => s !== 'Frequentes')
                    : [...notificationSettings.customerSegments, 'Frequentes'];
                  setNotificationSettings({...notificationSettings, customerSegments: newSegments});
                }}
                style={styles.filterChip}
              >
                Frequentes
              </Chip>
            </View>
            
            {notifications.length > 0 && (
              <View style={styles.notificationHistory}>
                <Text style={styles.sectionTitle}>Histórico de Notificações</Text>
                <View style={styles.notificationHistoryItem}>
                  <Text style={styles.notificationHistoryHeader}>Título</Text>
                  <Text style={styles.notificationHistoryHeader}>Data</Text>
                  <Text style={styles.notificationHistoryHeader}>Destinatários</Text>
                </View>
                <Divider style={styles.divider} />
                {notifications.slice(0, 3).map((notification, index) => (
                  <View key={index} style={styles.notificationHistoryItem}>
                    <Text numberOfLines={1} style={styles.notificationHistoryCell}>{notification.title}</Text>
                    <Text style={styles.notificationHistoryCell}>{formatDate(notification.sentDate)}</Text>
                    <Text style={styles.notificationHistoryCell}>{notification.recipients}</Text>
                  </View>
                ))}
              </View>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setNotificationDialogVisible(false)}>Cancelar</Button>
            <Button onPress={sendNotification} mode="contained">Enviar</Button>
          </Dialog.Actions>
        </Dialog>
        
        {/* Seasonal Campaign Dialog */}
        <Dialog visible={seasonalCampaignDialogVisible} onDismiss={() => setSeasonalCampaignDialogVisible(false)}>
          <Dialog.Title>Criar Campanha Sazonal</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Nome da Campanha"
              value={seasonalCampaign.name}
              onChangeText={(text) => setSeasonalCampaign({...seasonalCampaign, name: text})}
              style={styles.input}
              mode="outlined"
            />
            
            <Text style={styles.sectionTitle}>Temporada</Text>
            <RadioButton.Group
              onValueChange={(value) => setSeasonalCampaign({...seasonalCampaign, season: value})}
              value={seasonalCampaign.season}
            >
              <ScrollView style={styles.seasonalScrollView}>
                {availableSeasons.map((season, index) => (
                  <View key={index} style={styles.radioRow}>
                    <RadioButton value={season.value} />
                    <Text>{season.label}</Text>
                  </View>
                ))}
              </ScrollView>
            </RadioButton.Group>
            
            <View style={styles.row}>
              <TextInput
                label="Data Início"
                value={seasonalCampaign.startDate}
                onChangeText={(text) => setSeasonalCampaign({...seasonalCampaign, startDate: text})}
                style={[styles.input, styles.halfInput]}
                mode="outlined"
                placeholder="AAAA-MM-DD"
              />
              <TextInput
                label="Data Fim"
                value={seasonalCampaign.endDate}
                onChangeText={(text) => setSeasonalCampaign({...seasonalCampaign, endDate: text})}
                style={[styles.input, styles.halfInput]}
                mode="outlined"
                placeholder="AAAA-MM-DD"
              />
            </View>
            
            <Text style={styles.sectionTitle}>Promoções na Campanha</Text>
            {promotions.filter(p => p.isSeasonalCampaign).length === 0 ? (
              <Text style={styles.emptyText}>Nenhuma promoção sazonal disponível</Text>
            ) : (
              <View style={styles.campaignPromotions}>
                {promotions.filter(p => p.isSeasonalCampaign).map((promotion, index) => (
                  <Chip
                    key={index}
                    selected={seasonalCampaign.promotions.includes(promotion.id)}
                    onPress={() => {
                      const newPromotions = seasonalCampaign.promotions.includes(promotion.id)
                        ? seasonalCampaign.promotions.filter(id => id !== promotion.id)
                        : [...seasonalCampaign.promotions, promotion.id];
                      setSeasonalCampaign({...seasonalCampaign, promotions: newPromotions});
                    }}
                    style={styles.promotionChip}
                  >
                    {promotion.name}
                  </Chip>
                ))}
              </View>
            )}
            
            <Button
              mode="outlined"
              icon="plus"
              onPress={() => {
                setSeasonalCampaignDialogVisible(false);
                setDialogVisible(true);
                setNewPromotion({...newPromotion, isSeasonalCampaign: true});
              }}
              style={styles.couponButton}
            >
              Criar Nova Promoção Sazonal
            </Button>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setSeasonalCampaignDialogVisible(false)}>Cancelar</Button>
            <Button 
              mode="contained"
              disabled={!seasonalCampaign.name || !seasonalCampaign.startDate || !seasonalCampaign.endDate || seasonalCampaign.promotions.length === 0}
              onPress={() => {
                // Here would go logic to save the campaign
                setSeasonalCampaignDialogVisible(false);
              }}
            >
              Salvar Campanha
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      <View style={styles.fabContainer}>
        <FAB
          style={styles.fab}
          icon="plus"
          label="Nova Promoção"
          onPress={() => setDialogVisible(true)}
        />
        <FAB
          style={[styles.fab, styles.secondaryFab]}
          icon="ticket-percent"
          label="Gerar Cupons"
          onPress={() => setCouponDialogVisible(true)}
        />
        <FAB
          style={[styles.fab, styles.tertiaryFab]}
          icon="calendar"
          label="Campanha Sazonal"
          onPress={() => setSeasonalCampaignDialogVisible(true)}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  filterContainer: {
    padding: 10,
  },
  filterButtonsContainer: {
    padding: 10,
    paddingTop: 0,
  },
  searchBar: {
    marginBottom: 8,
  },
  segmentedButtons: {
    marginBottom: 8,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  filterChip: {
    marginRight: 8,
    marginBottom: 8,
  },
  summaryCard: {
    margin: 10,
  },
  cardTitle: {
    fontSize: 18,
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  summaryLabel: {
    fontSize: 12,
  },
  metricsToggleButton: {
    marginTop: 8,
  },
  metricsContainer: {
    marginTop: 8,
  },
  metricsTitle: {
    fontSize: 16,
    marginVertical: 8,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  metricItem: {
    alignItems: 'center',
    flex: 1,
  },
  metricValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  metricLabel: {
    fontSize: 12,
  },
  card: {
    margin: 10,
  },
  emptyText: {
    textAlign: 'center',
    marginVertical: 20,
    opacity: 0.6,
  },
  promotionCard: {
    margin: 10,
  },
  expiringCard: {
    backgroundColor: '#FFF8E1',
  },
  promotionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  promotionTitle: {
    fontSize: 16,
  },
  promotionCode: {
    fontSize: 12,
    color: '#666',
  },
  divider: {
    marginVertical: 10,
  },
  promotionDescription: {
    marginBottom: 10,
  },
  promotionDetails: {
    marginBottom: 10,
  },
  detailRow: {
    flexDirection: 'row',
    marginBottom: 5,
  },
  detailLabel: {
    fontWeight: 'bold',
    marginRight: 5,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  fabContainer: {
    position: 'absolute',
    right: 16,
    bottom: 16,
  },
  fab: {
    marginBottom: 16,
  },
  secondaryFab: {
    backgroundColor: theme.colors.secondary,
  },
  tertiaryFab: {
    backgroundColor: '#8e44ad',
  },
  input: {
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfInput: {
    width: '48%',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontWeight: 'bold',
    marginTop: 12,
    marginBottom: 8,
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  couponButton: {
    marginTop: 16,
  },
  generatedCouponsContainer: {
    marginTop: 16,
    backgroundColor: '#f5f5f5',
    padding: 12,
    borderRadius: 8,
  },
  couponsScrollView: {
    maxHeight: 150,
  },
  generatedCoupon: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  couponCode: {
    fontWeight: 'bold',
  },
  couponDetails: {
    color: '#666',
  },
  metricCard: {
    padding: 16,
  },
  metricCardTitle: {
    fontSize: 18,
    marginBottom: 4,
  },
  metricCode: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  progressBar: {
    marginVertical: 8,
    height: 8,
    borderRadius: 4,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  progressLabel: {
    fontSize: 12,
    color: '#666',
  },
  metricsActions: {
    marginTop: 16,
  },
  metricsButton: {
    marginBottom: 8,
  },
  notificationHistory: {
    marginTop: 16,
    backgroundColor: '#f5f5f5',
    padding: 12,
    borderRadius: 8,
  },
  notificationHistoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  notificationHistoryHeader: {
    fontWeight: 'bold',
    fontSize: 12,
    flex: 1,
  },
  notificationHistoryCell: {
    fontSize: 12,
    flex: 1,
  },
  seasonalScrollView: {
    maxHeight: 150,
  },
  campaignPromotions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  promotionChip: {
    margin: 4,
  },
});

export default PromotionsScreen;