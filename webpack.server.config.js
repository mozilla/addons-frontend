/* eslint-disable import/no-extraneous-dependencies */
// CommonJS entry point for `webpack-cli`; see webpack.prod.config.js.
require('@babel/register');

module.exports = require('./webpack.server.config.babel').default;
