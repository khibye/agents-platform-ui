import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { sourceManifest } from '../../tests/coverage/build/source-manifest';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const collectCoverage = process.env.TACT_WEB_COVERAGE === '1';

export default defineConfig({
  root: fileURLToPath(new URL('../../', import.meta.url)),
  plugins: [
    ...(collectCoverage ? [sourceManifest(root)] : []),
    react(
      collectCoverage
        ? {
            babel: {
              plugins: [
                [
                  'babel-plugin-istanbul',
                  {
                    cwd: root,
                    include: ['web/src/**/*.{js,jsx,ts,tsx}'],
                    exclude: ['**/*.d.ts'],
                    extension: ['.js', '.jsx', '.ts', '.tsx'],
                    coverageGlobalScope: 'globalThis',
                    coverageGlobalScopeFunc: false,
                  },
                ],
              ],
            },
          }
        : {},
    ),
  ],
  server: { host: 'localhost', port: 5173, strictPort: true },
  preview: { host: 'localhost', port: 5173, strictPort: true },
  build: {
    outDir:
      process.env.TACT_WEB_BUILD_DIR ||
      (collectCoverage ? path.join(root, '.artifacts/frontend-coverage/build') : 'dist'),
    emptyOutDir: collectCoverage && !process.env.TACT_WEB_BUILD_DIR ? true : undefined,
    sourcemap: false,
    cssCodeSplit: false,
    target: ['es2022', 'safari16.4'],
  },
});
