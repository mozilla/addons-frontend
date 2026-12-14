/* eslint-disable import/no-extraneous-dependencies */
// CommonJS entry point that lets `webpack-cli` load the ESM production configs
// (the client bundle and the server bundle).
//
// `webpack-cli` cannot transpile a `*.babel.js` config with the installed
// `@babel/register`, so we register Babel ourselves here (requiring it installs
// the require hook) and hand webpack-cli the plain config objects.
require('@babel/register');

const clientConfig = require('./webpack.prod.config.babel').default;
const serverConfig = require('./webpack.server.config.babel').default;

module.exports = [clientConfig, serverConfig];
