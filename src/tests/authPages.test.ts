import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import express from "express";
import cookieParser from "cookie-parser";
import "./env.ts";

const { authJwt, OnDenied } = await import("../middleware/auth.ts");
const { default: generateNonce } = await import("../middleware/nonce.ts");
const { default: config } = await import("../express.config.ts");

// OnDenied.Page renders src/routes/errorHandler/html/index.pug. Render it for
// real, so a wrong errorDir shows up as a 500 instead of the error page.
describe("OnDenied.Page renders the error page", () => {
  let server: Server;
  let base: string;
  let handlerReached = false;

  before(async () => {
    const app = express();
    app.locals = { ...app.locals, ...config.locals };
    app.set("views", config.views);
    app.set("view engine", config.viewsEngine);
    app.use(generateNonce);
    app.use(cookieParser());
    app.get("/page", authJwt(OnDenied.Page), (req, res) => {
      handlerReached = true;
      res.send("handler");
    });
    server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  after(() => {
    server.close();
  });

  test("401 page without a token", async () => {
    const res = await fetch(`${base}/page`);
    assert.equal(res.status, 401);
    assert.match(res.headers.get("content-type") ?? "", /text\/html/);
    const body = await res.text();
    assert.match(body, /Error: 401/);
    assert.match(body, /Not Authenticated to view this page!/);
  });

  test("403 page with a bad token", async () => {
    const res = await fetch(`${base}/page`, {
      headers: { cookie: `${config.authCookieName}=not-a-jwt` },
    });
    assert.equal(res.status, 403);
    const body = await res.text();
    assert.match(body, /Error: 403/);
    assert.match(body, /Not Authorized to view this page!/);

    // The bad cookie is cleared with the same flags it was set with.
    const cleared = res.headers.get("set-cookie") ?? "";
    assert.match(cleared, new RegExp(`^${config.authCookieName}=;`));
    assert.match(cleared, /HttpOnly/);
    assert.match(cleared, /Secure/);
    assert.match(cleared, /SameSite=Lax/);
    assert.match(cleared, /Path=\//);
    assert.match(cleared, /Expires=Thu, 01 Jan 1970/);
  });

  test("the handler is never reached", () => {
    assert.equal(handlerReached, false);
  });
});
