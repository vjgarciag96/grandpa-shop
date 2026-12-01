import react from '@vitejs/plugin-react';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import tokens from '../design/tokens.json' with { type: 'json' };
import type { BuildRecord } from './src/build';
import { tokenStyleSheet } from './src/tokenStyleSheet.ts';

export default defineConfig(({ command, mode }) => {
  // Read from the environment only, never from a .env file. One record feeds both the bundle and version.json, so
  // their build times always match. The dev server writes no version.json, so it always runs a development build.
  const commit =
    command === 'serve' ? undefined : loadEnv(mode, false, 'GRANDPA_SHOP_').GRANDPA_SHOP_COMMIT;
  const build = buildRecord(commit);
  return {
    plugins: [react(), versionFile(build), tokenStyle()],
    define: { __GRANDPA_SHOP_BUILD__: JSON.stringify(build) },
    server: {
      host: '127.0.0.1',
      port: 43123,
      strictPort: true,
      // The design tokens live beside web/, in design/.
      fs: { allow: ['..'] },
      proxy: { '/api': 'http://127.0.0.1:43124' },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['src/test/setup.ts'],
      // West of UTC, so a date formatted in the viewer's zone lands on the wrong day and a test sees it. One locale, so
      // a test can read a date in the viewer's locale literally on any machine.
      env: { TZ: 'America/Los_Angeles', LC_ALL: 'en_US.UTF-8' },
    },
  };
});

/** The commit the bundle is built from, or null for a development build, and when it was built. */
function buildRecord(commit: string | undefined): BuildRecord {
  if (commit && !/^[0-9a-f]{7,40}$/i.test(commit)) {
    throw new Error(`GRANDPA_SHOP_COMMIT must be 7 to 40 hex characters, not "${commit}"`);
  }
  return { commit: commit || null, builtAt: new Date().toISOString() };
}

/** Writes the build record to dist/version.json, which the running app reads to see whether a newer build is served. */
function versionFile(record: BuildRecord): Plugin {
  return {
    name: 'version-file',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(record) });
    },
  };
}

/** Writes every design token into the page head, so the first paint already has its colours in light and dark. */
function tokenStyle(): Plugin {
  return {
    name: 'token-style',
    // Before Vite adds the built script and stylesheet, and after the charset, which must stay in the first 1024 bytes.
    transformIndexHtml: {
      order: 'pre',
      handler: () => [{ tag: 'style', children: tokenStyleSheet(tokens), injectTo: 'head' }],
    },
  };
}
