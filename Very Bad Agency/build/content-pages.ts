import { readFile } from "node:fs/promises";
import path from "node:path";
import { loadEnv, type Plugin, type ResolvedConfig } from "vite";
import {
  createContentHandler,
  ownsContentRoute,
} from "../content-pages/server";

export function contentPagesPlugin(): Plugin {
  let config: ResolvedConfig;
  const middleware = (server: any) => {
    const env = { ...loadEnv(config.mode, config.root, ""), ...process.env };
    const handler = createContentHandler({ env, local: true });
    server.middlewares.use(async (req: any, res: any, next: any) => {
      const url = new URL(req.url || "/", "http://127.0.0.1:5173");
      if (url.pathname === "/content-pages.css" && config.command === "serve") {
        res.setHeader("Content-Type", "text/css");
        res.end(
          await readFile(
            path.resolve(config.root, "content-pages/styles.css"),
            "utf8",
          ),
        );
        return;
      }
      if (!ownsContentRoute(url.pathname)) return next();
      try {
        const result = await handler(new Request(url, { method: req.method }));
        res.statusCode = result.status;
        result.headers.forEach((v, k) => res.setHeader(k, v));
        res.end(Buffer.from(await result.arrayBuffer()));
      } catch (error) {
        next(error);
      }
    });
  };
  return {
    name: "vba-isolated-content-pages",
    configResolved(c) {
      config = c;
    },
    configureServer: middleware,
    configurePreviewServer: middleware,
    async generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "content-pages.css",
        source: await readFile(
          path.resolve(config.root, "content-pages/styles.css"),
          "utf8",
        ),
      });
    },
  };
}
