import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { verifyToken } from "../utils/jwt.ts";
import { join as pathJoin } from "path";
import config from "../express.config.ts";
import { clearAuthCookie } from "../utils/authCookie.ts";

export enum OnDenied {
  Redirect,
  Json,
  Page,
}

const errorDir = pathJoin(import.meta.dirname, "..", "routes", "errorHandler");

type Denial = {
  status: 401 | 403;
  message: string;
  desc: string;
};

const notAuthenticated: Denial = {
  status: 401,
  message: "Not Authenticated",
  desc: "Not Authenticated to view this page!",
};

const notAuthorized: Denial = {
  status: 403,
  message: "Not Authorized",
  desc: "Not Authorized to view this page!",
};

// Every path through here ends the response. Anything that doesn't match a
// more specific branch (e.g. Redirect with no redirectUrl) falls back to JSON.
const deny = (
  res: Response,
  onDenied: OnDenied,
  denial: Denial,
  redirectUrl?: string,
) => {
  if (onDenied === OnDenied.Redirect && redirectUrl) {
    return res.redirect(redirectUrl);
  }

  if (onDenied === OnDenied.Page) {
    return res
      .status(denial.status)
      .render(pathJoin(errorDir, "html", "index.pug"), {
        title: String(denial.status),
        err: { code: String(denial.status), desc: denial.desc },
      });
  }

  return res.status(denial.status).json({ message: denial.message });
};

export const authJwt =
  (
    onDenied: OnDenied,
    opts: jwt.VerifyOptions = {},
    redirectUrl?: string,
    extras: Record<string, unknown> = {},
  ) =>
  (req: Request, res: Response, next: NextFunction) => {
    const token = req.cookies?.[config.authCookieName];
    if (!token || typeof token !== "string") {
      return deny(res, onDenied, notAuthenticated, redirectUrl);
    }

    const payload = verifyToken(token, opts);

    if (
      !payload ||
      !Object.keys(extras).every((key) => extras[key] === payload[key])
    ) {
      clearAuthCookie(res);
      return deny(res, onDenied, notAuthorized, redirectUrl);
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
