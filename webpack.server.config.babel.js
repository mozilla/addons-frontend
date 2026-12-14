/* eslint-disable import/no-extraneous-dependencies */
import fs from 'fs';
import path from 'path';

import config from 'config';
import webpack from 'webpack';

import { getAssetRules } from './webpack-common';

const SRC_DIR = path.join(__dirname, 'src');
const NODE_MODULES_DIR = path.join(__dirname, 'node_modules');
// These are bundled even when they come from node_modules, because Node can't
// require() them; the client bundle handles them for real.
const NON_JS_MODULE = /\.(s?css|svg|jpe?g|png|gif|webm|mp4|otf|woff2?)$/;

// Leave third-party packages to Node's require() at runtime. `src` is checked
// first because it takes precedence in `resolve.modules`.
function externalizeNodeModules({ request }, callback) {
  if (/^[./]/.test(request) || NON_JS_MODULE.test(request)) {
    return callback();
  }

  const segments = request.split('/');
  const packageName = request.startsWith('@')
    ? segments.slice(0, 2).join('/')
    : segments[0];

  if (
    !fs.existsSync(path.join(SRC_DIR, segments[0])) &&
    fs.existsSync(path.join(NODE_MODULES_DIR, packageName))
  ) {
    return callback(null, `commonjs ${request}`);
  }

  return callback();
}

export default {
  name: 'server',
  mode: config.get('isDevelopment') ? 'development' : 'production',
  devtool: 'source-map',
  context: path.resolve(__dirname),
  target: 'node',
  entry: { server: 'amo/server/base' },
  output: {
    path: path.join(__dirname, 'dist', 'server'),
    filename: '[name].js',
    library: { type: 'commonjs2' },
    // Asset URLs rendered on the server must match the client bundle's.
    publicPath: config.get('staticPath'),
  },
  externals: [externalizeNodeModules],
  module: {
    rules: [
      {
        test: /\.jsx?$/,
        exclude: /node_modules/,
        loader: 'babel-loader',
        options: {
          // Overrides the browser targets from .browserslistrc. Keep in sync
          // with `engines.node` in package.json.
          targets: { node: '22' },
        },
      },
      {
        // Styles only matter to the client; this makes their imports no-ops.
        test: /\.(sc|c)ss$/,
        type: 'asset/resource',
        generator: { emit: false },
      },
      ...getAssetRules({ emitFile: false }),
    ],
  },
  node: {
    // Same as the client bundle, so `__filename`-based IDs match on both.
    __filename: true,
  },
  optimization: {
    minimize: false,
    // Keep reading NODE_ENV at runtime rather than baking in `mode`.
    nodeEnv: false,
  },
  plugins: [
    new webpack.ContextReplacementPlugin(/locale$/, /^\.\/.*?\/amo\.js$/),
  ],
  resolve: {
    modules: [SRC_DIR, 'node_modules'],
    extensions: ['.js', '.jsx'],
  },
};
