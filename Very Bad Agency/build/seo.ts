import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Plugin, ResolvedConfig } from 'vite';
import { pages, renderSeoHead } from '../src/seo/metadata';

// Only a Netlify production build is indexable. Local and preview builds fail closed.
export function seoPlugin(): Plugin {
  const indexable = process.env.CONTEXT === 'production';
  let config: ResolvedConfig;
  const withSeo = (html: string, pathname: string, allowIndexing: boolean) => html
    .replace(/data-seo-indexable="[^"]*"/, `data-seo-indexable="${allowIndexing}"`)
    .replace(/<!-- seo:start -->[\s\S]*?<!-- seo:end -->/,
      `<!-- seo:start -->\n      ${renderSeoHead(pathname, allowIndexing)}\n      <!-- seo:end -->`);

  return {
    name: 'vba-route-seo',
    configResolved(resolved) { config = resolved; },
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
