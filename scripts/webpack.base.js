const path = require('path');
const CopyWebpackPlugin = require('copy-webpack-plugin');

/**
 * Creates a standardized Grafana 11 AMD Webpack 5 configuration for a plugin.
 * Each plugin compiles to a self-contained dist/module.js + dist/plugin.json + dist/img/.
 */
function createGrafanaPluginConfig(pluginDir) {
  const aiEngineDist = path.resolve(pluginDir, '../../packages/ai-engine/dist/index.js');

  return {
    mode: 'production',
    target: 'web',
    context: path.resolve(pluginDir, 'src'),
    entry: {
      module: './module.ts',
    },
    output: {
      path: path.resolve(pluginDir, 'dist'),
      filename: '[name].js',
      libraryTarget: 'amd',
      clean: true,
    },
    externals: [
      'lodash',
      'jquery',
      'moment',
      'slate',
      'emotion',
      '@emotion/react',
      '@emotion/css',
      'prismjs',
      'slate-plain-serializer',
      '@grafana/slate-react',
      'react',
      'react-dom',
      'react-redux',
      'redux',
      'rxjs',
      'react-router',
      'react-router-dom',
      'd3',
      'angular',
      '@grafana/ui',
      '@grafana/runtime',
      '@grafana/data',
      '@grafana/schema',
      'i18next',
      function ({ request }, callback) {
        if (request && /^rxjs(\/.*)?$/.test(request)) {
          return callback(null, request);
        }
        callback();
      },
    ],
    resolve: {
      extensions: ['.ts', '.tsx', '.js', '.jsx'],
      alias: {
        '@tamagotchi/ai-engine': aiEngineDist,
      },
    },
    module: {
      rules: [
        {
          test: /\.tsx?$/,
          exclude: /node_modules/,
          use: [
            {
              loader: 'ts-loader',
              options: {
                transpileOnly: true,
                configFile: path.resolve(pluginDir, 'tsconfig.json'),
              },
            },
          ],
        },
        {
          test: /\.css$/,
          use: ['style-loader', 'css-loader'],
        },
      ],
    },
    plugins: [
      new CopyWebpackPlugin({
        patterns: [
          { from: 'plugin.json', to: '.' },
          { from: 'img', to: 'img', noErrorOnMissing: true },
          { from: '../README.md', to: '.', noErrorOnMissing: true },
        ],
      }),
    ],
    performance: {
      hints: false,
    },
  };
}

module.exports = { createGrafanaPluginConfig };
