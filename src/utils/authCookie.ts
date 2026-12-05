import type { CookieOptions, Response } from "express";
import ms from "ms";
import config from "../express.config.ts";

export const authCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  maxAge: ms(config.authDuration),
  path: "/",
};

export const setAuthCookie = (res: Response, token: string) =>
  res.cookie(config.authCookieName, token, authCookieOptions);

// Same flags, so the browser matches and drops the cookie. Express drops
// maxAge and sets an expiry in the past.
export const clearAuthCookie = (res: Response) =>
  res.clearCookie(config.authCookieName, authCookieOptions);
