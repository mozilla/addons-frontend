import fs from 'fs';

// Writes the client entrypoint files and .woff2 fonts to the JSON file the
// server renders its <script>, <link> and font preload tags from. See
// `createAssetsLoader()` in src/amo/server/base.js.
export default class WebpackAssetsPlugin {
  constructor({ saveAs } = {}) {
    if (!saveAs) {
      throw new Error('The saveAs parameter cannot be empty');
    }
    this.saveAs = saveAs;
  }

  apply(compiler) {
    compiler.hooks.done.tap('WebpackAssetsPlugin', ({ compilation }) => {
      const manifest = { javascript: {}, styles: {}, assets: {} };
      const publicPath = compilation.getPath(
        compilation.outputOptions.publicPath,
      );

      try {
        compilation.entrypoints.forEach((entrypoint) => {
          entrypoint.getFiles().forEach((name) => {
            if (compilation.getAsset(name)?.info.hotModuleReplacement) {
              return;
            }

            if (name.endsWith('.js')) {
              manifest.javascript[name] = `${publicPath}${name}`;
            } else if (name.endsWith('.css')) {
              manifest.styles[name] = `${publicPath}${name}`;
            }
          });
        });

        compilation.getAssets().forEach(({ name, info }) => {
          if (name.endsWith('.woff2')) {
            manifest.assets[`./${info.sourceFilename}`] =
              `${publicPath}${name}`;
          }
        });

        // The dev server re-reads this file on every request, so never let it
        // see a partial write.
        const tempFile = `${this.saveAs}.tmp`;
        fs.writeFileSync(tempFile, JSON.stringify(manifest));
        fs.renameSync(tempFile, this.saveAs);
      } catch (error) {
        compilation.errors.push(error);
      }
    });
  }
}
