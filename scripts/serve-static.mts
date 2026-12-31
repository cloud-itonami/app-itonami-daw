import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const DEFAULT_HOST = "127.0.0.1";
export const DEFAULT_PORT = 9630;
export const RESERVED_YATAVERSE_PORT = 8788;

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".wav": "audio/wav",
  ".webm": "audio/webm",
  ".edn": "application/edn; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

function isLoopbackHost(host: string): boolean {
  const normalized = host.trim().toLowerCase();
  return normalized === "127.0.0.1" || normalized === "localhost";
}

function readArgValue(argv: readonly string[], flag: string): string | undefined {
  const index = argv.indexOf(flag);
  if (index === -1 || index + 1 >= argv.length) return undefined;
  return argv[index + 1];
}

export function createStaticServer(rootDir: string, host: string, port: number): Server {
  if (!isLoopbackHost(host)) {
    throw new Error(`Refusing non-loopback bind host "${host}"; only 127.0.0.1/localhost permitted`);
  }
  if (port === RESERVED_YATAVERSE_PORT) {
    throw new Error(`Refusing reserved Yataverse OSDK port ${RESERVED_YATAVERSE_PORT}`);
  }
  const absRoot = resolve(rootDir);

  return createServer((req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
      res.end("Method Not Allowed");
      return;
    }

    const reqUrl = new URL(req.url ?? "/", `http://${host}:${port}`);
    let decodedPath: string;
    try {
      decodedPath = decodeURIComponent(reqUrl.pathname);
    } catch {
      res.writeHead(400, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
      res.end("Bad Request");
      return;
    }

    const relPath = decodedPath === "/" ? "index.html" : decodedPath.replace(/^\/+/, "");
    const candidate = resolve(absRoot, relPath);
    if (candidate !== absRoot && !candidate.startsWith(absRoot + sep)) {
      res.writeHead(403, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
      res.end("Forbidden");
      return;
    }

    let target = candidate;
    if (existsSync(target) && statSync(target).isDirectory()) {
      target = resolve(target, "index.html");
    }

    if (!existsSync(target) || !statSync(target).isFile()) {
      const notFound = resolve(absRoot, "404.html");
      if (existsSync(notFound) && statSync(notFound).isFile()) {
        const body = readFileSync(notFound);
        res.writeHead(404, {
          "content-type": "text/html; charset=utf-8",
          "content-length": body.length,
          "cache-control": "no-store",
        });
        res.end(req.method === "HEAD" ? undefined : body);
        return;
      }
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
      res.end("Not Found");
      return;
    }

    const ext = extname(target).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? "application/octet-stream";
    const body = readFileSync(target);
    res.writeHead(200, {
      "content-type": contentType,
      "content-length": body.length,
      "cache-control": "no-store",
    });
    res.end(req.method === "HEAD" ? undefined : body);
  });
}

function main(argv: readonly string[]): void {
  const host = readArgValue(argv, "--host") ?? DEFAULT_HOST;
  const portRaw = readArgValue(argv, "--port");
  const port = portRaw ? Number(portRaw) : DEFAULT_PORT;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid port: ${String(portRaw)}`);
  }
  const rootDir = readArgValue(argv, "--root") ?? "public";
  const server = createStaticServer(rootDir, host, port);
  server.listen(port, host, () => {
    console.log(JSON.stringify({ ok: true, event: "listening", url: `http://${host}:${port}`, root: resolve(rootDir) }));
  });
}

const isMain = process.argv[1] !== undefined && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (isMain) {
  main(process.argv.slice(2));
}
