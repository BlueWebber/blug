// Load .env before any module reads process.env at import time (e.g. PORT).
import "dotenv/config";
import app from "./app.ts";
import config from "./express.config.ts";
import { prisma } from "./db.ts";

const server = app.listen(config.port, () => {
  console.log(`App listening on port ${config.port}`);
});

let shuttingDown = false;

async function shutdown(signal: NodeJS.Signals): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received, draining`);

  server.close((err?: Error) => {
    void (async () => {
      try {
        await prisma.$disconnect();
      } finally {
        process.exit(err ? 1 : 0);
      }
    })();
  });

  server.closeIdleConnections();

  setTimeout(() => {
    server.closeAllConnections();
    process.exit(1);
  }, 10_000).unref();
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
