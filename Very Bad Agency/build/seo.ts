import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { loadEnv, type Plugin, type ResolvedConfig } from 'vite';
import { pages, renderSeoHead } from '../src/seo/metadata';
import { createExistingSeoHandler, ownsExistingSeoRoute } from '../src/seo/server';

// Only a Netlify production build is indexable. Local and preview builds fail closed.
export function seoPlugin(): Plugin {
  const indexable = process.env.CONTEXT === 'production';
  let config: ResolvedConfig;
  const withSeo = (html: string, pathname: string, allowIndexing: boolean) => html
    .replace(/data-seo-indexable="[^"]*"/, `data-seo-indexable="${allowIndexing}"`)
    .replace(/<!-- seo:start -->[\s\S]*?<!-- seo:end -->/,
      `<!-- seo:start -->\n      ${renderSeoHead(pathname, allowIndexing)}\n      <!-- seo:end -->`);
  const existingMiddleware = (server: any, development: boolean) => {
    const env = { ...loadEnv(config.mode, config.root, ''), ...process.env };
    const handler = createExistingSeoHandler({ env, local: true,
      readShell: async () => {
        const html = await readFile(path.resolve(config.root, development ? 'index.html' : `${config.build.outDir}/index.html`), 'utf8');
        return development ? server.transformIndexHtml('/', html) : html;
      }, log: event => console.error(JSON.stringify(event)),
    });
    server.middlewares.use(async (request: any, response: any, next: any) => {
      const url = new URL(request.url || '/', 'http://127.0.0.1:5173');
      if (!ownsExistingSeoRoute(url.pathname)) return next();
      try {
        const result = await handler(new Request(url, { method: request.method }));
        response.statusCode = result.status;
        result.headers.forEach((value, key) => response.setHeader(key, value));
        response.end(Buffer.from(await result.arrayBuffer()));
      } catch (error) { next(error); }
    });
  };

  return {
    name: 'vba-route-seo',
    configResolved(resolved) { config = resolved; },
    configureServer(server) { existingMiddleware(server, true); },
    transformIndexHtml: {
      order: 'post',
      handler(html, context) {
        if (context.filename?.replace(/\\/g, '/').endsWith('/admin/index.html')) return html;
        return withSeo(html, context.server ? context.path : '/', !context.server && indexable);
      },
    },
    async closeBundle() {
      if (config.command !== 'build') return;
      const output = path.resolve(config.root, config.build.outDir);
      const html = await readFile(path.join(output, 'index.html'), 'utf8');
      // Identical app/body/assets; only the document head differs between routes.
      for (const pathname of Object.keys(pages).filter(value => value !== '/')) {
        await writeFile(path.join(output, `${pathname.slice(1)}.html`), withSeo(html, pathname, indexable));
      }
      await writeFile(path.join(output, '404.html'), withSeo(html, '/404', false));
      if (!indexable) {
        await writeFile(path.join(output, '_headers'), '/*\n  X-Robots-Tag: noindex, nofollow\n');
      }
    },
    configurePreviewServer(server) {
      existingMiddleware(server, false);
      // Vite's preview does not read Netlify headers or redirects.
      server.middlewares.use(async (request, response, next) => {
        response.setHeader('X-Robots-Tag', 'noindex, nofollow');
        const pathname = new URL(request.url || '/', 'http://localhost').pathname.replace(/\/+$/, '') || '/';
        if (pathname === '/admin' || pathname === '/admin/index.html') {
          response.setHeader('Cache-Control', 'no-store');
          request.url = '/admin/index.html';
          next();
          return;
        }
        if (pathname !== '/' && Object.hasOwn(pages, pathname)) {
          request.url = `/${pathname.slice(1)}.html`;
        } else if (!Object.hasOwn(pages, pathname) && !path.extname(pathname)) {
          try {
            const html = await readFile(path.resolve(config.root, config.build.outDir, '404.html'), 'utf8');
            response.statusCode = 404;
            response.setHeader('Content-Type', 'text/html; charset=utf-8');
            response.end(html);
            return;
          } catch (error) { next(error); return; }
        }
        next();
      });
    },
  };
}
