const { getDefaultConfig } = require('expo/metro-config');
const { mergeConfig } = require('@react-native/metro-config');

const defaultConfig = getDefaultConfig(__dirname);

const config = {
  transformer: {
    // Enable Hermes for better performance
    hermesCommand: 'hermes',
    minifierConfig: {
      // Optimize for production
      mangle: {
        keep_fnames: true,
      },
      output: {
        ascii_only: true,
        quote_keys: true,
        wrap_iife: true,
      },
      sourceMap: {
        includeSources: false,
      },
      toplevel: false,
      compress: {
        reduce_funcs: false,
      },
    },
  },
  resolver: {
    alias: {
      '@': './src',
      '@components': './src/components',
      '@screens': './src/screens',
      '@services': './src/services',
      '@hooks': './src/hooks',
      '@utils': './src/utils',
      '@contexts': './src/contexts',
      '@navigation': './src/navigation',
    },
    // Asset extensions
    assetExts: [
      ...defaultConfig.resolver.assetExts,
      'db',
      'mp3',
      'ttf',
      'obj',
      'png',
      'jpg',
      'jpeg',
      'gif',
      'webp',
      'svg',
    ],
    // Source extensions
    sourceExts: [
      ...defaultConfig.resolver.sourceExts,
      'jsx',
      'js',
      'ts',
      'tsx',
      'json',
    ],
  },
  // Optimize bundle size
  serializer: {
    customSerializer: undefined,
  },
};

module.exports = mergeConfig(defaultConfig, config);