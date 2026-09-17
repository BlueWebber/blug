import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { verifyToken } from "../utils/jwt.ts";
import { join as pathJoin } from "path";
import config from "../express.config.ts";

export enum OnDenied {
  Redirect,
  Json,
  Page,
}

const errorDir = pathJoin(__dirname, "routes", "errorHandler");

export const authJwt =
  (
    onDenied: OnDenied,
    opts: jwt.VerifyOptions = {},
    redirectUrl?: string,
    extras: Record<string, unknown> = {},
  ) =>
  (req: Request, res: Response, next: NextFunction) => {
    const token = req.cookies[config.authCookieName];
    if (!token) {
      if (onDenied === OnDenied.Json) {
        return res.status(401).json({ message: "Not Authenticated" });
      } else if (onDenied === OnDenied.Page) {
        return res.status(401).render(pathJoin(errorDir, "html", "index.pug"), {
          title: "401",
          err: { code: "401", desc: "Not Authenticated to view this page!" },
        });
      } else if (redirectUrl) {
        return res.redirect(redirectUrl);
      }
    }

    const payload = verifyToken(token, opts);

    if (
      !payload ||
      !Object.keys(extras).every((key) => extras[key] === payload[key])
    ) {
      res.cookie(config.authCookieName, "");

      if (onDenied === OnDenied.Json) {
        return res.status(403).json({ message: "Not Authorized" });
      } else if (onDenied === OnDenied.Page) {
        return res.status(403).render(pathJoin(errorDir, "html", "index.pug"), {
          title: "403",
          err: { code: "403", desc: "Not Authorized to view this page!" },
        });
      } else if (redirectUrl) {
        return res.redirect(redirectUrl);
      }
    }

    res.locals.jwtPayload = payload;
    next();
  };

export const getJwt = (req: Request, res: Response, next: NextFunction) => {
  const token = req.cookies[config.authCookieName];
  if (!token) {
    return next();
  }

  const payload = verifyToken(token);

  if (!payload) {
    return next();
  }

  res.locals.jwtPayload = payload;

  next();
};
