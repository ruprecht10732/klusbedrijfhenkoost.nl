const path = require('path');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const CssMinimizerPlugin = require('css-minimizer-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');
const { WebpackManifestPlugin } = require('webpack-manifest-plugin');
const CopyPlugin = require('copy-webpack-plugin');
const ImageMinimizerPlugin = require('image-minimizer-webpack-plugin');

const isProduction = process.env.NODE_ENV === 'production';

module.exports = {
  mode: isProduction ? 'production' : 'development',  // Entry point for CSS processing
  entry: {
    main: './src/input.css', // Existing CSS entry point
    app: './src/app.js',   // New single JS entry point
    // Add new image entry point for testing
    images: './src/js/image-loader.js',
  }, output: {
    path: path.resolve(__dirname, 'dist'),
    filename: isProduction ? 'js/[name].[contenthash].js' : 'js/[name].js',
    // Keep consistent hashing for all assets in production
    assetModuleFilename: isProduction ? 'images/[name].[contenthash][ext]' : 'images/[name][ext]',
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
    }, {
      test: /\.(mp4|webm|ogg)$/i,
      type: 'asset/resource',
      generator: {
        filename: isProduction ? 'videos/[name].[contenthash][ext]' : 'videos/[name][ext]'
      }
    },
    ],
  },
  plugins: [
    new MiniCssExtractPlugin({
      filename: isProduction ? 'css/[name].[contenthash].css' : 'css/[name].css',
    }), new WebpackManifestPlugin({
      fileName: 'manifest.json',
      publicPath: '/',
      // Enhanced manifest generation for better debugging
      generate: (seed, files) => {
        const manifest = files.reduce((manifest, file) => {
          // Create multiple key formats for compatibility
          manifest[file.name] = file.path;

          // Add original path format for easier lookup
          if (file.name.startsWith('images/')) {
            const originalPath = file.name.replace('images/', '/images/');
            manifest[originalPath] = file.path;
            // Also add without leading slash
            manifest[originalPath.substring(1)] = file.path;
          }

          return manifest;
        }, seed);

        // Log manifest keys for debugging (only in development)
        if (!isProduction) {
          console.log('🔍 Manifest keys generated:', Object.keys(manifest).filter(k => k.includes('images')));
        }

        return manifest;
      },
    }), new CopyPlugin({
      patterns: [
        // Static files
        { from: 'public/robots.txt', to: 'robots.txt' },
        { from: 'public/sitemap.xml', to: 'sitemap.xml' },
        { from: 'public/images/browserconfig.xml', to: 'browserconfig.xml' },
        { from: 'public/images/site.webmanifest', to: 'site.webmanifest' },
      ],
    }),], optimization: {
      minimize: isProduction,
      minimizer: [new TerserPlugin(),
      new CssMinimizerPlugin(),      ...(isProduction ? [
        new ImageMinimizerPlugin({
          test: /\.(jpe?g|png|gif)$/i,
          minimizer: [
            {
              implementation: ImageMinimizerPlugin.imageminMinimize,
              options: {
                plugins: [
                  ['imagemin-mozjpeg', { quality: 85, progressive: true }],
                  ['imagemin-pngquant', { quality: [0.6, 0.8] }],
                  ['imagemin-gifsicle', { optimizationLevel: 3 }],
                ],
              },
            },
          ],
        }),
      ] : []),
      // Generate WebP versions for production and development  
      new ImageMinimizerPlugin({
        test: /\.(jpe?g|png)$/i,
        generator: [
          {
            type: 'asset',
            implementation: ImageMinimizerPlugin.imageminGenerate,
            options: {
              plugins: [
                ['imagemin-webp', { quality: 75 }],
              ],
            },
          },
        ],
      }),
      ],
    },
  devtool: isProduction ? 'source-map' : 'eval-source-map',
};
