const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const webpack = require('webpack');

module.exports = {
  mode: 'development',
  entry: path.resolve(__dirname, '..', 'index.web.js'),
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'bundle.js',
    publicPath: '/',
  },
  module: {
    rules: [
      {
        test: /\.(js|jsx)$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            presets: ['@babel/preset-env', '@babel/preset-react'],
            plugins: ['@babel/plugin-transform-runtime']
          }
        }
      },
      {
        test: /\.(png|jpg|gif|svg)$/,
        use: [
          {
            loader: 'file-loader',
            options: {
              name: '[name].[ext]',
              outputPath: 'assets/images/',
              esModule: false
            }
          }
        ]
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader']
      }
    ]
  },
  resolve: {
    extensions: ['.js', '.jsx', '.json'],
    alias: {
      'react-native$': 'react-native-web',
      '@components': path.resolve(__dirname, '..', 'src', 'components'),
      '@screens': path.resolve(__dirname, '..', 'src', 'screens'),
      '@navigation': path.resolve(__dirname, '..', 'src', 'navigation'),
      '@contexts': path.resolve(__dirname, '..', 'src', 'contexts'),
      '@hooks': path.resolve(__dirname, '..', 'src', 'hooks'),
      '@services': path.resolve(__dirname, '..', 'src', 'services'),
      '@utils': path.resolve(__dirname, '..', 'src', 'utils'),
      '@assets': path.resolve(__dirname, '..', 'assets')
    },
    fallback: {
      'fs': false,
      'path': require.resolve('path-browserify'),
      'crypto': false
    }
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: path.resolve(__dirname, 'index.html'),
      filename: 'index.html',
      inject: true
    }),
    new webpack.DefinePlugin({
      __DEV__: JSON.stringify(true),
      process: { env: {} }
    })
  ],
  devServer: {
    historyApiFallback: true,
    port: 3000,
    hot: true,
    open: true,
    static: {
      directory: path.join(__dirname, 'dist'),
    },
    client: {
      overlay: true,
    }
  }
};