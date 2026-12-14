/**
 * @jest-environment node
 */
import fs from 'fs';
import path from 'path';

import tmp from 'tmp';

import WebpackAssetsPlugin from 'amo/server/WebpackAssetsPlugin';

describe(__filename, () => {
  let tempDir;
  let saveAs;

  const createFakeCompilation = ({ assets = [], entrypoints = {} } = {}) => ({
    errors: [],
    outputOptions: { publicPath: 'https://example.com/static/' },
    getPath: (publicPath) => publicPath,
    getAssets: () => assets,
    getAsset: (name) => assets.find((asset) => asset.name === name),
    entrypoints: new Map(
      Object.entries(entrypoints).map(([name, files]) => [
        name,
        { getFiles: () => files },
      ]),
    ),
  });

  const runPlugin = (compilation) => {
    const plugin = new WebpackAssetsPlugin({ saveAs });
    plugin.apply({
      hooks: { done: { tap: (name, callback) => callback({ compilation }) } },
    });
    return compilation;
  };

  const readManifest = () => JSON.parse(fs.readFileSync(saveAs));

  beforeEach(() => {
    tempDir = tmp.dirSync({ unsafeCleanup: true });
    saveAs = path.join(tempDir.name, 'webpack-assets.json');
  });

  afterEach(() => {
    tempDir.removeCallback();
  });

  it('requires a saveAs parameter', () => {
    expect(() => new WebpackAssetsPlugin()).toThrow(
      'The saveAs parameter cannot be empty',
    );
  });

  it('writes the entrypoint JS and CSS files', () => {
    const compilation = runPlugin(
      createFakeCompilation({
        entrypoints: { amo: ['amo-abc.css', 'amo-abc.js', 'amo-abc.txt'] },
      }),
    );

    expect(compilation.errors).toEqual([]);
    expect(readManifest()).toEqual({
      javascript: { 'amo-abc.js': 'https://example.com/static/amo-abc.js' },
      styles: { 'amo-abc.css': 'https://example.com/static/amo-abc.css' },
      assets: {},
    });
  });

  it('only includes initial files, not lazy-loaded chunks', () => {
    runPlugin(
      createFakeCompilation({
        assets: [
          { name: 'amo-abc.js', info: {} },
          { name: 'amo-i18n-de-abc.js', info: {} },
        ],
        entrypoints: { amo: ['amo-abc.js'] },
      }),
    );

    expect(Object.keys(readManifest().javascript)).toEqual(['amo-abc.js']);
  });

  it('excludes hot module replacement files', () => {
    runPlugin(
      createFakeCompilation({
        assets: [
          { name: 'amo-abc.js', info: {} },
          {
            name: 'amo.abc.hot-update.js',
            info: { hotModuleReplacement: true },
          },
        ],
        entrypoints: { amo: ['amo-abc.js', 'amo.abc.hot-update.js'] },
      }),
    );

    expect(Object.keys(readManifest().javascript)).toEqual(['amo-abc.js']);
  });

  it('writes .woff2 fonts keyed by source filename', () => {
    runPlugin(
      createFakeCompilation({
        assets: [
          {
            name: 'Inter-subset.abc.woff2',
            info: { sourceFilename: 'src/fonts/woff2/Inter-subset.woff2' },
          },
          { name: 'abc.svg', info: { sourceFilename: 'src/img/icon.svg' } },
        ],
      }),
    );

    expect(readManifest().assets).toEqual({
      './src/fonts/woff2/Inter-subset.woff2':
        'https://example.com/static/Inter-subset.abc.woff2',
    });
  });

  it('reports a compilation error when the file cannot be written', () => {
    saveAs = path.join(tempDir.name, 'does-not-exist', 'webpack-assets.json');

    const compilation = runPlugin(createFakeCompilation());

    expect(compilation.errors).toHaveLength(1);
    expect(compilation.errors[0].code).toEqual('ENOENT');
  });
});
