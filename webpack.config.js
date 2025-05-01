const path = require('path');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const CssMinimizerPlugin = require('css-minimizer-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');
const { WebpackManifestPlugin } = require('webpack-manifest-plugin');
const CopyPlugin = require('copy-webpack-plugin');
const ImageMinimizerPlugin = require('image-minimizer-webpack-plugin');

const isProduction = process.env.NODE_ENV === 'production';

module.exports = {
  mode: isProduction ? 'production' : 'development',
  // Entry point for CSS processing
  entry: {
    main: './src/input.css', // We will create this file next
    // Add JS entry points here
    contactForm: './src/js/contact-form.js',
    navbar: './public/js/navbar.js', // Added navbar entry
    footer: './public/js/footer.js', // Added footer entry
  },
  output: {
    path: path.resolve(__dirname, 'dist'),
    // Use contenthash for long-term caching
    filename: isProduction ? 'js/[name].[contenthash].js' : 'js/[name].js',
    // Output path for asset modules (images)
    assetModuleFilename: 'images/[name].[contenthash][ext][query]',
    clean: true, // Clean the output directory before each build
  },
  module: {
    rules: [
      {
        // Process CSS files using MiniCssExtractPlugin, css-loader, and postcss-loader
        test: /\.css$/i,
        use: [
          MiniCssExtractPlugin.loader,
          'css-loader',
          'postcss-loader', // Processes CSS with PostCSS (Tailwind, Autoprefixer)
        ],
      },
      {
        // Handle image assets
        test: /\.(png|svg|jpg|jpeg|gif|webp)$/i,
        type: 'asset/resource', // Copies files to output dir and exports the URL
      },
      // Add rules for JS (e.g., Babel) here if needed later
    ],
  },
  plugins: [
    // Extracts CSS into separate files
    new MiniCssExtractPlugin({
      filename: isProduction ? 'css/[name].[contenthash].css' : 'css/[name].css',
    }),
    // Generates a manifest file mapping original asset names to their output filenames
    new WebpackManifestPlugin({
      fileName: 'manifest.json',
      publicPath: '/', // Ensure this matches how assets are served
      // Remove filter to include all assets
      // Optionally add a generate function if more control is needed, but defaults might be okay now
      // generate: (seed, files, entrypoints) => {
      //   const manifestFiles = files.reduce((manifest, file) => {
      //     manifest[file.name] = file.path;
      //     return manifest;
      //   }, seed);
      //   return manifestFiles;
      // }
    }),
    // Copies images from public/images to dist/images
    new CopyPlugin({
      patterns: [
        {
          from: 'temp/images', // Source directory (preprocessed images)
          to: 'images/[name][ext]', // Destination directory within dist/, keeping original name
          noErrorOnMissing: true, // Don't throw error if public/images doesn't exist
          globOptions: {
            ignore: ['**/.*'], // Ignore hidden files
          },
        },
      ],
    }),
    // Minimize and generate images AFTER they are copied
    new ImageMinimizerPlugin({
      minimizer: {
        implementation: ImageMinimizerPlugin.sharpMinify,
        options: {


          encodeOptions: {
            jpeg: { quality: 75 },
            png: { quality: 75 },
            // webp: { quality: 75 }, // Might be redundant
          },
        },
      },
      generator: [
        {
          preset: "webp",
          type: "asset",
          implementation: ImageMinimizerPlugin.imageminGenerate, // Use imagemin
          filename: "[path][name].webp",
          options: {
            // Options for imagemin-webp: https://github.com/imagemin/imagemin-webp#api
            plugins: [['imagemin-webp', { quality: 75 }]], // Pass imagemin-webp plugin
          },
        },
      ],
      deleteOriginalAssets: false,
    }),
  ],
  optimization: {
    minimize: isProduction, // Only minimize in production
    minimizer: [
      // Minimize JavaScript
      new TerserPlugin(),
      // Minimize CSS
      new CssMinimizerPlugin(),
    ],
    // Optional: Add splitChunks for code splitting if you have multiple JS entry points later
  },
  // Control source map generation
  devtool: isProduction ? 'source-map' : 'eval-source-map',
};