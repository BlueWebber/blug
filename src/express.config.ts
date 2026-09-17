import { join as pathJoin } from "path";
import ms from "ms";
import type { Algorithm } from "jsonwebtoken";
import type { RequestHandler } from "express";
const __dirname = import.meta.dirname;

type Config = {
  port: number;
  locals: {
    compileDebug: boolean;
    cache: boolean;
  };
  views: string;
  viewsEngine: string;
  authCookieName: string;
  authDuration: ms.StringValue;
  jwtAlgorithm: Algorithm;
  uploads: string;
  contentSecuritySrc: Record<string, string | (string | RequestHandler)[]>;
};

const config: Config = {
  port: 3000,
  locals: {
    compileDebug: false,
    cache: true,
  },
  views: pathJoin(__dirname, "routes"),
  viewsEngine: "pug",
  authCookieName: "auth",
  authDuration: "1d",
  jwtAlgorithm: "HS256",
  uploads: pathJoin(__dirname, "..", "..", "uploads"),
  contentSecuritySrc: {
    "default-src": `'self'`,
    "script-src": [
      `'self'`,
      "https://www.google.com/recaptcha/",
      "https://www.gstatic.com/recaptcha/",
      "https://cdn.jsdelivr.net",
      (req, res) => `'nonce-${res.locals.cspNonce}'`,
      `'strict-dynamic'`,
    ],
    "frame-src": `'self' https://www.google.com/recaptcha/`,
    "style-src": `'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net`,
    "connect-src": `'self' https://google.com  https://cdn.jsdelivr.net`,
  },
};

export default config;
