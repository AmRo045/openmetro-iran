// Test the production artifact beneath a repository subpath without any SPA fallback.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
const types = {
  ".html": "text/html; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".css": "text/css",
  ".js": "application/javascript",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".woff2": "font/woff2",
};
createServer(async (req, res) => {
  const path = new URL(req.url, "http://127.0.0.1").pathname;
  if (!path.startsWith("/demo/")) return res.writeHead(404).end();
  const file = path.slice(6) || "index.html";
  try {
    const content = await readFile("dist/" + file);
    res
      .writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream" })
      .end(content);
  } catch {
    res.writeHead(404).end();
  }
}).listen(4175, "127.0.0.1");
