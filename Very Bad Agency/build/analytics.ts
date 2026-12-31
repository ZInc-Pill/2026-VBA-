import { loadEnv, type Plugin } from 'vite';
// @ts-ignore Plain JavaScript module shared with the Node test runner.
import { createAnalyticsHandler, ownsAnalyticsRoute } from '../server/analytics/report.mjs';

// Local development/preview only. No hosted Analytics endpoint is created by a build.
export function analyticsPlugin(): Plugin {
  const middleware = (server: any) => {
    const { config } = server;
    const handler = createAnalyticsHandler({
      env: { ...loadEnv(config.mode, config.root, ''), ...process.env },
      origins: ['http://127.0.0.1:5173', 'http://localhost:5173'],
    });
    server.middlewares.use(async (req: any, res: any, next: any) => {
      const url = new URL(req.url || '/', 'http://127.0.0.1:5173');
      if (!ownsAnalyticsRoute(url.pathname)) return next();
      const headers = new Headers();
      for (const name of ['origin', 'authorization']) if (req.headers[name]) headers.set(name, req.headers[name]);
      try {
        const result = await handler(new Request(url, { method: req.method, headers }));
        res.statusCode = result.status;
        result.headers.forEach((value: string, key: string) => res.setHeader(key, value));
        res.end(await result.text());
      } catch (error) { next(error); }
    });
  };
  return { name: 'vba-local-analytics', configureServer: middleware, configurePreviewServer: middleware };
}
