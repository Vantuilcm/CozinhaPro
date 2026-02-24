// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(),
  getItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  getAllKeys: jest.fn(),
  multiGet: jest.fn(),
  multiSet: jest.fn(),
  multiRemove: jest.fn(),
}));

// Mock NetInfo
jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: jest.fn(() => jest.fn()),
  fetch: jest.fn(() => Promise.resolve({ isConnected: true })),
}));

// Mock Expo Components
jest.mock('expo-file-system', () => ({
  documentDirectory: 'file:///document/directory/',
  cacheDirectory: 'file:///cache/directory/',
  downloadAsync: jest.fn(() => Promise.resolve({ uri: 'downloaded-file-uri' })),
  getInfoAsync: jest.fn(() => Promise.resolve({ exists: true, isDirectory: false })),
  readAsStringAsync: jest.fn(() => Promise.resolve('{"test": "data"}')),
  writeAsStringAsync: jest.fn(() => Promise.resolve()),
  makeDirectoryAsync: jest.fn(() => Promise.resolve()),
  deleteAsync: jest.fn(() => Promise.resolve()),
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(() => Promise.resolve(true)),
  shareAsync: jest.fn(() => Promise.resolve()),
}));

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(() => Promise.resolve({ 
    type: 'success', 
    uri: 'file:///picked/document.json',
    name: 'document.json',
    size: 1024
  })),
}));

jest.mock('expo-notifications', () => ({
  scheduleNotificationAsync: jest.fn(() => Promise.resolve('notification-id')),
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  setNotificationHandler: jest.fn(),
  requestPermissionsAsync: jest.fn(() => Promise.resolve({ granted: true })),
}));

jest.mock('expo-barcode-scanner', () => ({
  BarCodeScanner: {
    Constants: {
      Type: {
        QR: 'qr',
      },
      BarCodeType: {
        qr: 'QR',
        code128: 'CODE128',
        code39: 'CODE39',
        ean13: 'EAN13',
      },
    },
  },
  requestPermissionsAsync: jest.fn(() => Promise.resolve({ granted: true })),
}));

// Mock React Navigation
jest.mock('@react-navigation/native', () => {
  const actualNav = jest.requireActual('@react-navigation/native');
  return {
    ...actualNav,
    useNavigation: () => ({
      navigate: jest.fn(),
      goBack: jest.fn(),
      setOptions: jest.fn(),
      addListener: jest.fn(() => jest.fn()),
    }),
    useRoute: () => ({
      params: {},
    }),
    useIsFocused: () => true,
  };
});

// Mock theme
jest.mock('../src/theme', () => ({
  colors: {
    primary: '#0066CC',
    secondary: '#5A189A',
    background: '#F5F5F5',
    card: '#FFFFFF',
    text: '#333333',
    border: '#E5E5E5',
    notification: '#FF3B30',
    success: '#34C759',
    error: '#FF3B30',
    warning: '#FF9500',
    info: '#007AFF',
    placeholder: '#A0A0A0',
  },
  spacing: {
    s: 8,
    m: 16,
    l: 24,
    xl: 32,
  },
  textVariants: {
    header: {
      fontWeight: 'bold',
      fontSize: 24,
    },
    body: {
      fontSize: 16,
    },
    small: {
      fontSize: 12,
    },
  },
}));

// Mock React Native components
jest.mock('react-native/Libraries/Animated/NativeAnimatedHelper');

// Mock React Native Paper components
jest.mock('react-native-paper', () => {
  const React = require('react');
  const mockComponent = (name) => {
    return React.forwardRef((props, ref) => {
      return React.createElement(name, { ...props, ref });
    });
  };

  return {
    Button: mockComponent('Button'),
    Card: {
      ...mockComponent('Card'),
      Title: mockComponent('Card.Title'),
      Content: mockComponent('Card.Content'),
      Actions: mockComponent('Card.Actions'),
      Cover: mockComponent('Card.Cover'),
    },
    Appbar: {
      ...mockComponent('Appbar'),
      Header: mockComponent('Appbar.Header'),
      Content: mockComponent('Appbar.Content'),
      Action: mockComponent('Appbar.Action'),
      BackAction: mockComponent('Appbar.BackAction'),
    },
    TextInput: mockComponent('TextInput'),
    FAB: mockComponent('FAB'),
    IconButton: mockComponent('IconButton'),
    ActivityIndicator: mockComponent('ActivityIndicator'),
    SegmentedButtons: mockComponent('SegmentedButtons'),
    Title: mockComponent('Title'),
    Paragraph: mockComponent('Paragraph'),
    Text: mockComponent('Text'),
    Chip: mockComponent('Chip'),
    Searchbar: mockComponent('Searchbar'),
    Dialog: {
      ...mockComponent('Dialog'),
      Title: mockComponent('Dialog.Title'),
      Content: mockComponent('Dialog.Content'),
      Actions: mockComponent('Dialog.Actions'),
    },
    Portal: mockComponent('Portal'),
    Divider: mockComponent('Divider'),
    DataTable: {
      ...mockComponent('DataTable'),
      Header: mockComponent('DataTable.Header'),
      Title: mockComponent('DataTable.Title'),
      Row: mockComponent('DataTable.Row'),
      Cell: mockComponent('DataTable.Cell'),
      Pagination: mockComponent('DataTable.Pagination'),
    },
  };
});

// Mock Expo Vector Icons
jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  const icons = {
    MaterialIcons: 'MaterialIcons',
    AntDesign: 'AntDesign',
    Feather: 'Feather',
    FontAwesome: 'FontAwesome',
    MaterialCommunityIcons: 'MaterialCommunityIcons',
    Ionicons: 'Ionicons',
  };
  
  const IconComponents = {};
  
  // Create component for each icon provider
  Object.keys(icons).forEach(iconProvider => {
    IconComponents[iconProvider] = ({ name, ...props }) => 
      React.createElement('Icon', { name, testID: `${iconProvider}:${name}`, ...props });
  });
  
  return IconComponents;
}); 