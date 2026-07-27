import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';

const indexHtml = await readFile('dist/index.html', 'utf8');
const assetNames = await readdir('dist/assets');
const assets = {
  '/': { body: indexHtml, type: 'text/html; charset=utf-8' },
  '/index.html': { body: indexHtml, type: 'text/html; charset=utf-8' }
};

for (const name of assetNames) {
  const path = `/assets/${name}`;
  assets[path] = {
    body: await readFile(`dist/assets/${name}`, 'utf8'),
    type: name.endsWith('.css')
      ? 'text/css; charset=utf-8'
      : 'text/javascript; charset=utf-8'
  };
}

const workerSource = `const assets = ${JSON.stringify(assets)};

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const asset = assets[url.pathname];
    if (asset) {
      return new Response(asset.body, {
        headers: {
          "content-type": asset.type,
          "cache-control": url.pathname.startsWith("/assets/")
            ? "public, max-age=31536000, immutable"
            : "no-cache"
        }
      });
    }

    if (request.method === "GET" && !url.pathname.includes(".")) {
      return new Response(assets["/index.html"].body, {
        headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" }
      });
    }

    return new Response("Not found", { status: 404 });
  }
};
`;

await mkdir('dist/server', { recursive: true });
await writeFile('dist/server/index.js', workerSource, 'utf8');
