const path = require('path');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const CssMinimizerPlugin = require('css-minimizer-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');
const { WebpackManifestPlugin } = require('webpack-manifest-plugin');
const CopyPlugin = require('copy-webpack-plugin');

const isProduction = process.env.NODE_ENV === 'production';

module.exports = {
  mode: isProduction ? 'production' : 'development',
  entry: {
    main: './src/input.css',
    app: './src/app.js',

    images: './src/js/image-loader.js',
  }, output: {
    path: path.resolve(__dirname, 'dist'),
    filename: isProduction ? 'js/[name].[contenthash].js' : 'js/[name].js',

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

      generate: (seed, files) => {
        const manifest = files.reduce((manifest, file) => {

          manifest[file.name] = file.path;


          if (file.name.startsWith('images/')) {
            const originalPath = file.name.replace('images/', '/images/');
            manifest[originalPath] = file.path;

            manifest[originalPath.substring(1)] = file.path;
          }

          return manifest;
        }, seed);


        if (!isProduction) {
          console.log('🔍 Manifest keys generated:', Object.keys(manifest).filter(k => k.includes('images')));
        }

        return manifest;
      },
    }), new CopyPlugin({
      patterns: [

        { from: 'public/robots.txt', to: 'robots.txt' },
        { from: 'public/sitemap.xml', to: 'sitemap.xml' },
        { from: 'public/images/browserconfig.xml', to: 'browserconfig.xml' },
        { from: 'public/images/site.webmanifest', to: 'site.webmanifest' },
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
