// CRACO configuration for advanced webpack optimizations
const path = require('path');

module.exports = {
  webpack: {
    configure: (webpackConfig, { env, paths }) => {
      // Only apply optimizations in production
      if (env === 'production') {
        // Enhanced chunk splitting
        webpackConfig.optimization.splitChunks = {
          chunks: 'all',
          cacheGroups: {
            // React vendor chunk
            react: {
              test: /[\\/]node_modules[\\/](react|react-dom)[\\/]/,
              name: 'react-vendor',
              chunks: 'all',
              priority: 20,
              enforce: true
            },
            // Router chunk
            router: {
              test: /[\\/]node_modules[\\/](react-router|react-router-dom)[\\/]/,
              name: 'router-vendor',
              chunks: 'all',
              priority: 19,
              enforce: true
            },
            // UI libraries chunk
            ui: {
              test: /[\\/]node_modules[\\/](@headlessui|@heroicons|lucide-react)[\\/]/,
              name: 'ui-vendor',
              chunks: 'all',
              priority: 15,
              enforce: true
            },
            // API libraries chunk
            api: {
              test: /[\\/]node_modules[\\/](axios|@supabase)[\\/]/,
              name: 'api-vendor',
              chunks: 'all',
              priority: 15,
              enforce: true
            },
            // Form libraries chunk
            forms: {
              test: /[\\/]node_modules[\\/](react-hook-form|react-dropzone)[\\/]/,
              name: 'forms-vendor',
              chunks: 'all',
              priority: 15,
              enforce: true
            },
            // Utility libraries chunk
            utils: {
              test: /[\\/]node_modules[\\/](date-fns|clsx)[\\/]/,
              name: 'utils-vendor',
              chunks: 'all',
              priority: 10,
              enforce: true
            },
            // Default vendor chunk
            vendor: {
              test: /[\\/]node_modules[\\/]/,
              name: 'vendor',
              chunks: 'all',
              priority: 5,
              minChunks: 2,
              reuseExistingChunk: true
            },
            // Common chunk for shared code
            common: {
              name: 'common',
              chunks: 'all',
              priority: 1,
              minChunks: 2,
              reuseExistingChunk: true,
              enforce: true
            }
          }
        };

        // Runtime chunk optimization
        webpackConfig.optimization.runtimeChunk = {
          name: 'runtime'
        };

        // Module concatenation for better tree shaking
        webpackConfig.optimization.concatenateModules = true;

        // Minimize CSS
        webpackConfig.optimization.minimizer = webpackConfig.optimization.minimizer || [];
      }

      // Add bundle analyzer in development
      if (env === 'development' && process.env.ANALYZE) {
        const BundleAnalyzerPlugin = require('webpack-bundle-analyzer').BundleAnalyzerPlugin;
        webpackConfig.plugins.push(
          new BundleAnalyzerPlugin({
            analyzerMode: 'server',
            openAnalyzer: true,
            analyzerPort: 8888
          })
        );
      }

      return webpackConfig;
    }
  },
  
  // Babel configuration for better tree shaking
  babel: {
    plugins: [
      // Transform imports for better tree shaking
      [
        'babel-plugin-import',
        {
          libraryName: '@heroicons/react',
          libraryDirectory: '',
          camel2DashComponentName: false
        },
        'heroicons'
      ]
    ]
  },

  // Development server optimizations
  devServer: {
    compress: true,
    hot: true,
    // Enable gzip compression
    headers: {
      'Cache-Control': 'public, max-age=31536000'
    }
  },

  // ESLint configuration
  eslint: {
    enable: true,
    mode: 'extends'
  }
};