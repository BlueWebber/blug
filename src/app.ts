import express from "express";
import cookieParser from "cookie-parser";
import generateNonce from "./middleware/nonce.ts";
import config from "./express.config.ts";
import indexRouter from "./indexRouter.ts";
import helmet from "helmet";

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

export default app;
