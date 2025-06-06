const path = require('path');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const CssMinimizerPlugin = require('css-minimizer-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');
const { WebpackManifestPlugin } = require('webpack-manifest-plugin');
const CopyPlugin = require('copy-webpack-plugin');

const isProduction = process.env.NODE_ENV === 'production';

module.exports = {
  mode: isProduction ? 'production' : 'development',
  // Entry point for CSS processing
  entry: {
    main: './src/input.css', // Existing CSS entry point
    app: './src/app.js',   // New single JS entry point
  },
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: isProduction ? 'js/[name].[contenthash].js' : 'js/[name].js',
    assetModuleFilename: 'images/[name].[contenthash][ext][query]',
    clean: true,
  }, module: {
    rules: [{
      test: /\.js$/,
      exclude: /node_modules/,
      use: 'babel-loader'
    },
    {
      test: /\.css$/i,
      use: [
        MiniCssExtractPlugin.loader,
        'css-loader',
        'postcss-loader',
      ],
    },
    {
      test: /\.(png|svg|jpg|jpeg|gif|webp)$/i,
      type: 'asset/resource',
    },
    {
      test: /\.(mp4|webm|ogg)$/i,
      type: 'asset/resource',
      generator: {
        filename: 'videos/[name][ext]'
      }
    },
    ],
  },
  plugins: [
    new MiniCssExtractPlugin({
      filename: isProduction ? 'css/[name].[contenthash].css' : 'css/[name].css',
    }),
    new WebpackManifestPlugin({
      fileName: 'manifest.json',
      publicPath: '/',
    }),
    new CopyPlugin({
      patterns: [
        {
          from: path.join(__dirname, 'public', 'processed_images', 'images'),
          to: 'images/[path][name].[contenthash][ext]',
          noErrorOnMissing: true,
          globOptions: {
            ignore: ['**/.*'], // ignore dotfiles
          },
        },
        // The rule for 'public/images/*.mp4' is removed as preprocess-images.js
        // now copies all files from public/images to public/processed_images/images,
        // and the above rule will handle them from there.
      ],
    }),
  ],
  optimization: {
    minimize: isProduction,
    minimizer: [
      new TerserPlugin(),
      new CssMinimizerPlugin(),
    ],
  },
  devtool: isProduction ? 'source-map' : 'eval-source-map',
};
