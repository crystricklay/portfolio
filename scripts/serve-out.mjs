// Serves the static export in `out/` under the GitHub Pages base path, like production.
import http from 'node:http';
import handler from 'serve-handler';

const BASE = '/portfolio';
const port = Number(process.env.PORT ?? 4173);

http
  .createServer((req, res) => {
    const url = req.url ?? '/';
    if (url === BASE) {
      res.writeHead(301, { Location: `${BASE}/` }).end();
      return;
    }
    if (!url.startsWith(`${BASE}/`)) {
      res.writeHead(404).end('Not found (site is served under /portfolio/)');
      return;
    }
    req.url = url.slice(BASE.length);
    return handler(req, res, { public: 'out', trailingSlash: true });
  })
  .listen(port, () => console.log(`Serving out/ at http://localhost:${port}${BASE}/`));
