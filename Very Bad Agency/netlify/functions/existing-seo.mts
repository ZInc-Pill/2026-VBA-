import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createExistingSeoHandler } from '../../src/seo/server';

// A request-time head replacement around the unchanged Vite app shell.
// The build configuration includes this one shell in the function bundle.
export default createExistingSeoHandler({
  env: process.env,
  readShell: () => readFile(path.resolve(process.cwd(), 'dist/index.html'), 'utf8'),
  log: event => console.error(JSON.stringify(event)),
});
