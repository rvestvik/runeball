// Builds the bot CLI (src/bot/cli.ts) for Node with Vite, then runs it.
// Usage: npm run bot -- <learn|check|verify|play> [level|all] [flags]   (see src/bot/cli.ts)
import { build } from 'vite';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const outDir = join(root, 'node_modules/.cache/runeball-bot');

await build({
  root,
  configFile: false,
  logLevel: 'warn',
  build: {
    ssr: 'src/bot/cli.ts',
    outDir,
    emptyOutDir: true,
    minify: false,
    copyPublicDir: false,
    rollupOptions: { output: { entryFileNames: 'cli.mjs' } },
  },
});

const entry = join(outDir, 'cli.mjs');
const { main } = await import(pathToFileURL(entry).href);
process.exitCode = await main(process.argv.slice(2), entry, join(root, 'src/levels/solutions.json'));
