/* eslint-disable import/no-extraneous-dependencies */
// `webpack-cli` can't transpile a `*.babel.js` config with the installed
// `@babel/register`, so Babel is registered here before loading the configs.
require('@babel/register');

const clientConfig = require('./webpack.prod.config.babel').default;
const serverConfig = require('./webpack.server.config.babel').default;

module.exports = [clientConfig, serverConfig];
