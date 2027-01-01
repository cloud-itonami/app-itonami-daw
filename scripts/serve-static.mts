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

function readArgValues(argv: readonly string[], flag: string): string[] {
  const values: string[] = [];
  for (let i = 0; i < argv.length - 1; i++) {
    if (argv[i] === flag) values.push(argv[i + 1]);
  }
  return values;
}

export interface StaticMount {
  readonly prefix: string;
  readonly rootDir: string;
}

function parseMounts(argv: readonly string[]): StaticMount[] {
  const mounts: StaticMount[] = [];
  for (const raw of readArgValues(argv, "--mount")) {
    const colon = raw.indexOf(":");
    if (colon <= 0 || colon === raw.length - 1) {
      throw new Error(`Invalid --mount "${raw}"; expected <prefix>:<dir>`);
    }
    let prefix = raw.slice(0, colon).trim();
    if (!prefix.startsWith("/")) prefix = `/${prefix}`;
    prefix = prefix.replace(/\/+$/, "");
    if (!prefix || prefix === "/") {
      throw new Error(`Invalid --mount prefix "${raw}"; use --root for /`);
    }
    const dir = raw.slice(colon + 1).trim();
    mounts.push({ prefix, rootDir: resolve(dir) });
  }
  return mounts;
}

export function createStaticServer(
  rootDir: string,
  host: string,
  port: number,
  mounts: readonly StaticMount[] = [],
): Server {
  if (!isLoopbackHost(host)) {
    throw new Error(`Refusing non-loopback bind host "${host}"; only 127.0.0.1/localhost permitted`);
  }
  if (port === RESERVED_YATAVERSE_PORT) {
    throw new Error(`Refusing reserved Yataverse OSDK port ${RESERVED_YATAVERSE_PORT}`);
  }
  const absRoot = resolve(rootDir);
  const sortedMounts = mounts
    .map((m) => ({
      prefix: m.prefix.startsWith("/") ? m.prefix.replace(/\/+$/, "") : `/${m.prefix.replace(/\/+$/, "")}`,
      rootDir: resolve(m.rootDir),
    }))
    .sort((a, b) => b.prefix.length - a.prefix.length);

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

    let activeRoot = absRoot;
    let relPath = decodedPath === "/" ? "index.html" : decodedPath.replace(/^\/+/, "");

    for (const mount of sortedMounts) {
      if (decodedPath === mount.prefix) {
        res.writeHead(302, { location: `${mount.prefix}/`, "cache-control": "no-store" });
        res.end();
        return;
      }
      if (decodedPath.startsWith(`${mount.prefix}/`)) {
        activeRoot = mount.rootDir;
        const sub = decodedPath.slice(mount.prefix.length + 1);
        relPath = !sub ? "index.html" : sub;
        break;
      }
    }

    const candidate = resolve(activeRoot, relPath);
    if (candidate !== activeRoot && !candidate.startsWith(activeRoot + sep)) {
      res.writeHead(403, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
      res.end("Forbidden");
      return;
    }

    let target = candidate;
    if (existsSync(target) && statSync(target).isDirectory()) {
      target = resolve(target, "index.html");
    }

    if (!existsSync(target) || !statSync(target).isFile()) {
      const notFound = resolve(activeRoot, "404.html");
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
  const mounts = parseMounts(argv);
  const server = createStaticServer(rootDir, host, port, mounts);
  server.listen(port, host, () => {
    console.log(
      JSON.stringify({
        ok: true,
        event: "listening",
        url: `http://${host}:${port}`,
        root: resolve(rootDir),
        mounts,
      }),
    );
  });
}

const isMain = process.argv[1] !== undefined && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (isMain) {
  main(process.argv.slice(2));
}
