import react from '@vitejs/plugin-react';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => {
  // Read from the environment only, never from a .env file. One record feeds both the bundle and version.json, so
  // their build times always match.
  const build = buildRecord(loadEnv(mode, false, 'GRANDPA_SHOP_').GRANDPA_SHOP_COMMIT);
  return {
    plugins: [react(), versionFile(build)],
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
      // West of UTC, so a date formatted in the viewer's zone lands on the wrong day and a test sees it.
      env: { TZ: 'America/Los_Angeles' },
    },
  };
});

/** The commit the bundle is built from, or null for a development build, and when it was built. */
function buildRecord(commit: string | undefined): { commit: string | null; builtAt: string } {
  if (commit && !/^[0-9a-f]{7,40}$/i.test(commit)) {
    throw new Error(`GRANDPA_SHOP_COMMIT must be 7 to 40 hex characters, not "${commit}"`);
  }
  return { commit: commit || null, builtAt: new Date().toISOString() };
}

/** Writes the build record to dist/version.json, which the running app reads to see whether a newer build is served. */
function versionFile(record: { commit: string | null; builtAt: string }): Plugin {
  return {
    name: 'version-file',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(record) });
    },
  };
}
