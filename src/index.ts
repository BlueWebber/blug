// Load .env before any module reads process.env at import time (e.g. PORT).
import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import generateNonce from "./middleware/nonce.ts";
import config from "./express.config.ts";
import indexRouter from "./indexRouter.ts";
import helmet from "helmet";
import { prisma } from "./db.ts";

const app = express();
app.locals = { ...app.locals, ...config.locals };
app.set("trust proxy", 1);
app.use(generateNonce);
app.use(
  helmet({
    contentSecurityPolicy: {
      // @ts-expect-error can pass request handler
      directives: config.contentSecuritySrc,
    },
  }),
);
app.use(cookieParser());
app.use(express.json());
app.set("views", config.views);
app.set("view engine", config.viewsEngine);

app.use("/", indexRouter);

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
