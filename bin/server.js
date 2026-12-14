#!/usr/bin/env node

const path = require('path');

// The server code is prebundled, but node-config still loads config/*.js at
// runtime and those files need transpiling.
require('@babel/register').default({
  only: [path.join(__dirname, '..', 'config')],
});

if (process.env.NODE_ENV === 'development') {
  if (process.env.USE_HTTPS_FOR_DEV) {
    // Skip SSL check to avoid the 'self signed certificate in certificate
    // chain' error.
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
  }
}

process.setSourceMapsEnabled(true);

// Built by webpack.server.config.babel.js (`npm run build`, or
// `npm run webpack-server` in development).
require('../dist/server/server').runServer();
