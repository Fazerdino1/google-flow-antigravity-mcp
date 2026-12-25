import http from "node:http";
import { spawn } from "node:child_process";

export type ToolHandler = (args: Record<string, unknown>) => Promise<unknown>;

export interface WebStudioHandle {
  url: string;
  port: number;
  close: () => Promise<void>;
}

const MAX_BODY_BYTES = 25 * 1024 * 1024; // 25 MB for reference image uploads

function isAllowedHost(hostHeader: string | undefined): boolean {
  if (!hostHeader) return true;
  const host = hostHeader.split(":")[0].toLowerCase();
  return host === "127.0.0.1" || host === "localhost" || host === "[::1]";
}

export async function startWebStudioServer(opts: {
  getHtml: () => string;
  handlers: Map<string, ToolHandler>;
  preferredPort?: number;
}): Promise<WebStudioHandle> {
  const { getHtml, handlers, preferredPort = 48910 } = opts;

  const server = http.createServer(async (req, res) => {
    if (!isAllowedHost(req.headers.host)) {
      res.writeHead(403, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: "Forbidden host" }));
      return;
    }

    const method = req.method || "GET";
    const urlPath = (req.url || "/").split("?")[0];

    if (method === "GET" && (urlPath === "/" || urlPath === "/index.html")) {
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      });
      res.end(getHtml());
      return;
    }

    if (method === "GET" && urlPath === "/health") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: true, tools: handlers.size }));
      return;
    }

    if (method === "POST" && urlPath === "/api/tool") {
      try {
        const chunks: Buffer[] = [];
        let total = 0;
        for await (const chunk of req) {
          const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
          total += buf.length;
          if (total > MAX_BODY_BYTES) {
            res.writeHead(413, { "Content-Type": "application/json; charset=utf-8" });
            res.end(JSON.stringify({ isError: true, errorMessage: "Payload too large" }));
            return;
          }
          chunks.push(buf);
        }
        const raw = Buffer.concat(chunks).toString("utf8");
        const parsed = JSON.parse(raw || "{}") as {
          name?: string;
          arguments?: Record<string, unknown>;
        };
        const toolName = String(parsed.name || "").trim();
        const handler = handlers.get(toolName);
        if (!handler) {
          res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
          res.end(
            JSON.stringify({
              isError: true,
              errorMessage: `Unknown tool: ${toolName}`,
            })
          );
          return;
        }
        const result = await handler(parsed.arguments || {});
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify(result));
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
        res.end(
          JSON.stringify({
            isError: true,
            errorMessage: err instanceof Error ? err.message : String(err),
          })
        );
      }
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "Not found" }));
  });

  const listenOn = (port: number) =>
    new Promise<number>((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, "127.0.0.1", () => {
        server.off("error", reject);
        const addr = server.address();
        resolve(typeof addr === "object" && addr ? addr.port : port);
      });
    });

  let actualPort: number;
  try {
    actualPort = await listenOn(preferredPort);
  } catch {
    actualPort = await listenOn(0);
  }

  return {
    url: `http://127.0.0.1:${actualPort}`,
    port: actualPort,
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
      }),
  };
}

export function openUrlInBrowser(url: string): void {
  try {
    const cmd =
      process.platform === "darwin"
        ? "open"
        : process.platform === "win32"
          ? "cmd"
          : "xdg-open";
    const args =
      process.platform === "win32" ? ["/c", "start", "", url] : [url];
    const child = spawn(cmd, args, {
      detached: true,
      stdio: "ignore",
    });
    child.unref();
  } catch {
    // Headless environment: ignore browser launch errors
  }
}
