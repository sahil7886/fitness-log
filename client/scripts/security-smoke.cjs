const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

test('SVGR uses the patched toolchain and preserves CRA SVG component exports', async () => {
  assert.equal(require('@svgr/webpack/package.json').version, '8.1.0');
  const loader = require('@svgr/webpack');
  const resourcePath = path.resolve(__dirname, '../src/images/dumbbell.svg');
  const source = fs.readFileSync(resourcePath, 'utf8');
  const output = await new Promise((resolve, reject) => {
    loader.call({
      resourcePath,
      fs,
      getOptions: () => ({
        prettier: false,
        svgo: false,
        svgoConfig: { plugins: [{ removeViewBox: false }] },
        titleProp: true,
        ref: true,
      }),
      async: () => (error, result) => error ? reject(error) : resolve(result),
    }, `export default "dumbbell.svg";`, source);
  });
  assert.match(output, /ReactComponent/);
  assert.match(output, /forwardRef/);
  assert.match(output, /titleId/);
  assert.match(output, /export default "dumbbell.svg"/);
});
